const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const { Types } = require("mongoose");
const sharp = require("sharp");
const startPostDatabase = require("./post-db.cjs");
const { session, seed, state, expect, temp } = require("./support.cjs");
const { postModel } = require("../src/app/post/model/post.model.ts");
const { postRouter } = require("../src/app/post/post.route.ts");
const container = require("../src/lib/di/container.ts").default;
const { TOKENS } = require("../src/lib/di/tokens.ts");
const repo = container.resolve(TOKENS.PostRepository);
const root = "/api/post";
const create = "POST " + root;
const list = "GET " + root;
const get = id => list + "/" + id;
const patch = id => "PATCH " + root + "/" + id;
const del = id => "DELETE " + root + "/" + id;
const missing = new Types.ObjectId().toString();

let close, author, reader, png, jpeg;
before(async () => {
  close = await startPostDatabase();
  await postModel.createIndexes();
  const pixel = sharp({ create: { width: 2, height: 2, channels: 3, background: "#5476ee" } });
  png = await pixel.png().toBuffer();
  jpeg = await pixel.jpeg().toBuffer();
});
after(async () => { if (close) await close(); });
beforeEach(async () => {
  await postModel.deleteMany({});
  author = session();
  reader = session(seed({ email: "other@example.test" }));
});
function image(fields = {}, bytes = png, type = "image/png") {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  form.append("image", new Blob([bytes], { type }), "photo.png");
  return form;
}
async function publish(body = { content: "Post" }) {
  const res = await expect(201, create, body, author.headers);
  assert.equal(res.data.success, true);
  return res.data.data;
}
test("DI resolves the singleton repository and exactly five routes", () => {
  assert.equal(repo, container.resolve(TOKENS.PostRepository));
  assert.equal(postRouter.stack.filter(layer => layer.route).length, 5);
});
test("text CRUD, defaults, private fields, soft deletion and subsequent reads", async () => {
  const post = await publish({ content: "  Hello  " });
  assert.equal(post.content, "Hello");
  assert.equal(post.userId, String(author.row._id));
  assert.equal(post.visibility, "public");
  assert.equal(post.allowsComments, true);
  assert.equal(post.commentsCounts + post.reactionsCounts, 0);
  assert.ok(post.createdAt && post.updatedAt);
  assert.ok(!("isDeleted" in post || "__v" in post || "user" in post));
  const read = await expect(200, get(post.id), undefined, reader.headers);
  assert.deepEqual(read.data.data, post);
  const update = await expect(200, patch(post.id), { content: "edited", allowsComments: false }, author.headers);
  assert.equal(update.data.data.content, "edited");
  assert.equal(update.data.data.allowsComments, false);
  await expect(200, del(post.id), undefined, author.headers);
  assert.equal((await postModel.findById(post.id)).isDeleted, true);
  await expect(404, get(post.id), undefined, reader.headers);
  await expect(404, patch(post.id), { content: "again" }, author.headers);
  await expect(404, del(post.id), undefined, author.headers);
  const empty = await expect(200, list, undefined, reader.headers);
  assert.deepEqual(empty.data.data, []);
  assert.deepEqual(empty.data.pagination, { page: 1, limit: 10, total: 0, totalPages: 0 });
});
test("image-only creation returns a signed link and persists a private key", async () => {
  const post = await publish(image());
  const saved = await postModel.findById(post.id);
  assert.ok(!post.content);
  assert.ok(saved.image.startsWith("posts/" + author.row._id + "/"));
  assert.deepEqual(state.uploads[0].bytes, png);
  assert.equal(post.image, "https://storage.invalid/read/" + encodeURIComponent(saved.image));
  await expect(400, patch(post.id), { removeImage: true }, author.headers);
  await expect(200, del(post.id), undefined, author.headers);
  assert.equal((await postModel.findById(post.id)).image, saved.image);
  assert.equal(state.removed.length, 0);
});

for (const route of [create, list, get(missing), patch(missing), del(missing)]) {
  test(route + " requires authentication", async () => {
    const res = await expect(401, route);
    assert.ok(!("stack" in res.data));
  });
}
for (const route of [get, patch, del]) {
  test(route(":id") + " distinguishes invalid IDs from missing documents", async () => {
    const body = route === patch ? { content: "edit" } : undefined;
    await expect(400, route("invalid"), body, author.headers);
    await expect(404, route(missing), body, author.headers);
  });
}
for (const [name, body] of [
  ["empty", {}], ["whitespace", { content: "  " }], ["too long", { content: "X".repeat(201) }],
  ["invalid boolean", { allowsComments: "no" }], ["number", { content: 12 }],
]) {
  test("reject creation with " + name, async () => {
    await expect(400, create, body, author.headers);
    assert.equal(await postModel.countDocuments(), 0);
  });
}
for (const [field, value] of Object.entries({
  userId: missing, commentsCounts: 1, reactionsCounts: 1, isDeleted: true,
  visibility: "friends", image: "arbitrary-key", createdAt: "2020-01-01", updatedAt: "2020-01-01",
})) {
  test("reject client control of " + field + " on create and edit", async () => {
    const body = { content: "test", [field]: value };
    await expect(400, create, body, author.headers);
    const post = await publish();
    await expect(400, patch(post.id), body, author.headers);
  });
}
test("200 characters are allowed and whitespace is normalized", async () => {
  const content = "X".repeat(200);
  const post = await publish({ content: " " + content + " ", visibility: "public", allowsComments: false });
  assert.equal(post.content, content);
  assert.equal(post.allowsComments, false);
});
test("only author can update or delete, including multipart edits", async () => {
  const post = await publish();
  await expect(403, patch(post.id), image(), reader.headers);
  await expect(403, del(post.id), undefined, reader.headers);
  assert.equal(state.uploads.length, 0);
  assert.equal((await postModel.findById(post.id)).isDeleted, false);
});
test("empty or conflicting edits cannot erase the final content", async () => {
  const post = await publish();
  for (const body of [{}, { content: "  " }, { removeImage: false }, image({ removeImage: "true" })]) {
    await expect(400, patch(post.id), body, author.headers);
  }
  assert.equal(state.uploads.length, 0);
  assert.equal((await postModel.findById(post.id)).content, "Post");
});
test("add, replace and remove an image, including multipart booleans", async () => {
  const post = await publish(image({ content: "text", allowsComments: "false" }, jpeg, "image/jpeg"));
  assert.equal(post.allowsComments, false);
  const [original] = state.uploads;
  assert.ok(original.key.endsWith(".jpeg"));
  const edited = await expect(200, patch(post.id), image({ allowsComments: "true", content: " " }), author.headers);
  assert.ok(!edited.data.data.content);
  assert.equal(edited.data.data.allowsComments, true);
  assert.notEqual(edited.data.data.image, post.image);
  assert.deepEqual(state.removed, [original.key]);
  const fresh = await expect(200, get(post.id), undefined, reader.headers);
  const page = await expect(200, list, undefined, reader.headers);
  assert.equal(fresh.data.data.image, edited.data.data.image);
  assert.equal(page.data.data[0].image, edited.data.data.image);
  const cleared = await expect(200, patch(post.id), { removeImage: true, content: "restored" }, author.headers);
  assert.ok(!cleared.data.data.image);
  assert.equal(cleared.data.data.content, "restored");
  assert.deepEqual(state.removed, state.uploads.map(row => row.key));
  assert.equal(require("node:fs").readdirSync(temp).length, 0);
});
test("reject invalid data, incorrect MIME, duplicate images and oversize files", async () => {
  await expect(400, create, image({}, Buffer.from("plain text")), author.headers);
  await expect(400, create, image({}, png, "image/jpeg"), author.headers);
  await expect(400, create, image({}, png.subarray(0, 40)), author.headers);
  const multiple = image();
  multiple.append("image", new Blob([png], { type: "image/png" }), "extra.png");
  await expect(400, create, multiple, author.headers);
  await expect(413, create, image({}, Buffer.alloc(5 * 1024 * 1024 + 1)), author.headers);
  assert.equal(state.uploads.length, 0);
  assert.equal(require("node:fs").readdirSync(temp).length, 0);
});
test("the image size limit includes exactly 5 MiB", async () => {
  const bytes = Buffer.alloc(5 * 1024 * 1024);
  png.copy(bytes);
  await publish(image({}, bytes));
  assert.equal(state.uploads[0].bytes.length, bytes.length);
});
for (const query of ["page=0", "page=1.5", "limit=51", "limit=0", "limit=abc", "page=1&page=2"]) {
  test("reject pagination " + query, async () => {
    await expect(400, list + "?" + query, undefined, reader.headers);
  });
}
test("paginate in stable descending order with a matching active total", async () => {
  const date = new Date("2025-01-01");
  const entries = Array.from({ length: 4 }, (_, i) => ({
    _id: new Types.ObjectId(), content: String(i), userId: author.row._id,
    createdAt: i === 0 ? new Date("2025-02-01") : date, visibility: "public", isDeleted: false,
  }));
  await postModel.collection.insertMany(entries);
  const first = await expect(200, list + "?page=1&limit=2", undefined, reader.headers);
  const next = await expect(200, list + "?page=2&limit=2", undefined, reader.headers);
  assert.deepEqual(first.data.pagination, { page: 1, limit: 2, total: 4, totalPages: 2 });
  assert.deepEqual([...first.data.data, ...next.data.data].map(post => post.content), ["0", "3", "2", "1"]);
  const empty = await expect(200, list + "?page=3&limit=2", undefined, reader.headers);
  assert.deepEqual(empty.data.data, []);
});
test("legacy counters survive reads and edits without exposing restricted rows", async () => {
  const userId = author.row._id;
  const legacy = await postModel.collection.insertOne({
    userId, content: "old", commentsCount: 2, reactionsCount: 3,
  });
  const restricted = await postModel.collection.insertOne({ userId, content: "hidden", visibility: "friends" });
  await postModel.collection.insertOne({ userId, content: "deleted", isDeleted: true });
  const page = await expect(200, list, undefined, reader.headers);
  assert.equal(page.data.pagination.total, 1);
  assert.equal(page.data.data[0].commentsCounts, 2);
  assert.equal(page.data.data[0].reactionsCounts, 3);
  await expect(404, get(restricted.insertedId), undefined, reader.headers);
  await expect(404, patch(restricted.insertedId), { content: "edit" }, author.headers);
  const res = await expect(200, patch(legacy.insertedId), { content: "edited" }, author.headers);
  assert.equal(res.data.data.commentsCounts, 2);
});
test("database validation enforces text or image and nonnegative counters", async () => {
  const userId = author.row._id;
  await assert.rejects(postModel.create({ userId, content: "  " }), { name: "ValidationError" });
  await assert.rejects(postModel.create({ userId, content: "A", reactionsCounts: -1 }), { name: "ValidationError" });
});
test("upload failure leaves database unchanged and omits provider details", async () => {
  state.cloudFailure = true;
  const res = await expect(502, create, image(), author.headers);
  assert.equal(await postModel.countDocuments(), 0);
  assert.ok(!("stack" in res.data));
  assert.doesNotMatch(res.data.message, /test storage failed/);
});
test("signing failure rolls back the pending image", async () => {
  state.signFailure = true;
  await expect(502, create, image(), author.headers);
  assert.deepEqual(state.removed, [state.uploads[0].key]);
  assert.equal(await postModel.countDocuments(), 0);
});
test("database create failure releases uploaded object", async t => {
  t.mock.method(repo, "createDocument", async () => { throw new Error("private database error"); });
  const res = await expect(500, create, image(), author.headers);
  assert.deepEqual(state.removed, [state.uploads[0].key]);
  assert.ok(!("stack" in res.data));
  assert.doesNotMatch(res.data.message, /database/);
});
test("failed edit preserves existing image and releases only the replacement", async t => {
  const post = await publish(image());
  t.mock.method(repo, "updateOwnedPost", async () => { throw new Error("write failed"); });
  await expect(500, patch(post.id), image(), author.headers);
  assert.deepEqual(state.removed, [state.uploads[1].key]);
  assert.equal((await postModel.findById(post.id)).image, state.uploads[0].key);
});
test("cleanup failure after committed replacement keeps new reference", async () => {
  const post = await publish(image());
  state.deleteFailure = true;
  await expect(200, patch(post.id), image(), author.headers);
  assert.equal((await postModel.findById(post.id)).image, state.uploads[1].key);
});
test("stale updates and mismatched authors cannot overwrite a newer edit", async () => {
  const post = await publish();
  const original = await repo.findActivePostById(post.id);
  const update = { $set: { content: "stale" } };
  assert.equal(await repo.updateOwnedPost(original, reader.row._id.toString(), update), null);
  await expect(200, patch(post.id), { content: "new" }, author.headers);
  assert.equal(await repo.updateOwnedPost(original, post.userId, update), null);
  assert.equal((await postModel.findById(post.id)).content, "new");
});


test("deactivated author cannot use a previously issued session", async () => {
  author.row.isDeleted = true;
  await expect(401, list, undefined, author.headers);
  await expect(401, create, { content: "blocked" }, author.headers);
  assert.equal(await postModel.countDocuments(), 0);
});
test("editing text-only post to image-only and back preserves remaining fields", async () => {
  const post = await publish({ content: "before", allowsComments: false });
  const added = await expect(200, patch(post.id), image({ content: "" }), author.headers);
  assert.ok(added.data.data.image && !added.data.data.content);
  const edited = await expect(200, patch(post.id), { content: "new" }, author.headers);
  assert.equal(edited.data.data.image, added.data.data.image);
  assert.equal(edited.data.data.allowsComments, false);
  await expect(200, patch(post.id), { removeImage: true }, author.headers);
  assert.deepEqual(state.removed, [state.uploads[0].key]);
});
test("failed image reads do not reveal object keys", async () => {
  const post = await publish(image());
  state.signFailure = true;
  for (const route of [list, get(post.id)]) {
    const res = await expect(502, route, undefined, reader.headers);
    assert.ok(!JSON.stringify(res.data).includes(state.uploads[0].key));
  }
});
test("a conflicting edit returns 409 and releases the losing upload", async t => {
  const post = await publish(image());
  t.mock.method(repo, "updateOwnedPost", async () => null);
  await expect(409, patch(post.id), image(), author.headers);
  assert.deepEqual(state.removed, [state.uploads[1].key]);
  assert.equal((await postModel.findById(post.id)).image, state.uploads[0].key);
});
test("real S3 signer produces five-minute read URLs without contacting AWS", async () => {
  const { S3CloudProvider } = require("../src/pkg/cloud/s3.cloud.ts");
  const provider = new S3CloudProvider({
    region: "us-east-1", bucketName: "test-social-posts", accessKey: "test", secretKey: "test",
  });
  const url = new URL(await provider.generateReadUrl("posts/test/photo.png"));
  assert.equal(url.pathname, "/posts/test/photo.png");
  assert.equal(url.searchParams.get("X-Amz-Expires"), "300");
  assert.ok(url.searchParams.has("X-Amz-Signature"));
});

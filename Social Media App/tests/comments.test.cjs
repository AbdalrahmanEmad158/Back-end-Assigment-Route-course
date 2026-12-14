const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const { Types } = require("mongoose");
const startPostDatabase = require("./post-db.cjs");
const { session, seed, expect, http } = require("./support.cjs");
const { postModel } = require("../src/app/post/model/post.model.ts");
const { commentModel } = require("../src/app/comment/model/comment.model.ts");
const { commentRouter } = require("../src/app/comment/comment.route.ts");
const container = require("../src/lib/di/container.ts").default;
const { TOKENS } = require("../src/lib/di/tokens.ts");
const posts = container.resolve(TOKENS.PostRepository);
const comments = container.resolve(TOKENS.CommentRepository);
const missing = new Types.ObjectId().toString();
const base = id => "/api/post/" + id + "/comment";
let close, owner, author, other, post, path;

before(async () => {
  close = await startPostDatabase({ replicaSet: true });
  await postModel.createIndexes();
  await commentModel.createIndexes();
});
after(async () => { if (close) await close(); });
beforeEach(async () => {
  await commentModel.deleteMany({});
  await postModel.deleteMany({});
  owner = session();
  author = session(seed({ email: "author@example.test" }));
  other = session(seed({ email: "other@example.test" }));
  post = await postModel.create({ content: "Post", userId: owner.row._id });
  path = base(post.id);
});

async function add(content = "Hello", parentId, user = author) {
  const response = await expect(201, "POST " + path, { content, parentId }, user.headers);
  assert.equal(response.data.success, true);
  return response.data.data;
}

async function checkCount(expected) {
  const saved = await postModel.findById(post.id);
  assert.equal(saved.commentsCounts, expected);
  assert.equal(await commentModel.countDocuments({ postId: post.id, isDeleted: false }), expected);
}

test("DI resolves singleton comments components and six routes", () => {
  for (const key of ["CommentController", "CommentService", "CommentRepository"]) {
    assert.equal(container.resolve(TOKENS[key]), container.resolve(TOKENS[key]));
  }
  assert.equal(commentRouter.stack.filter(layer => layer.route).length, 6);
});

test("text CRUD trims content, hides internal fields and soft-deletes", async () => {
  const row = await add("   Hello   ");
  assert.deepEqual(Object.keys(row).sort(), [
    "content", "createdAt", "id", "parentId", "postId", "reactionsCounts", "updatedAt", "userId",
  ]);
  assert.equal(row.content, "Hello");
  assert.equal(row.parentId, null);
  assert.equal(row.userId, String(author.row._id));
  assert.equal(row.postId, post.id);
  assert.equal(row.reactionsCounts, 0);
  await checkCount(1);
  const target = path + "/" + row.id;
  const read = await expect(200, "GET " + target, undefined, other.headers);
  assert.deepEqual(read.data.data, row);
  const edited = await expect(200, "PATCH " + target, { content: "  edited " }, author.headers);
  assert.equal(edited.data.data.content, "edited");
  assert.equal(edited.data.data.userId, row.userId);
  await checkCount(1);
  const deleted = await expect(200, "DELETE " + target, undefined, author.headers);
  assert.deepEqual(deleted.data.data, { id: row.id });
  assert.equal((await commentModel.findById(row.id)).isDeleted, true);
  await expect(404, "GET " + target, undefined, author.headers);
  await expect(404, "PATCH " + target, { content: "again" }, author.headers);
  await expect(404, "DELETE " + target, undefined, author.headers);
  await checkCount(0);
});

test("a reply belongs to one root, can be edited and can be deleted independently", async () => {
  const root = await add();
  const reply = await add("Reply", root.id, other);
  assert.equal(reply.parentId, root.id);
  const target = path + "/" + reply.id;
  const read = await expect(200, "GET " + target, undefined, owner.headers);
  assert.deepEqual(read.data.data, reply);
  await expect(200, "PATCH " + target, { content: "update" }, other.headers);
  await expect(403, "DELETE " + target, undefined, author.headers);
  await checkCount(2);
  await expect(200, "DELETE " + target, undefined, other.headers);
  await checkCount(1);
  await expect(200, "GET " + path + "/" + root.id, undefined, other.headers);
});

for (const [method, suffix, body] of [
  ["POST", "", { content: "Hello" }], ["GET", ""], ["GET", "/" + missing],
  ["GET", "/" + missing + "/replies"], ["PATCH", "/" + missing, { content: "edit" }],
  ["DELETE", "/" + missing],
]) {
  test(method + " " + suffix + " checks authentication, post IDs and post availability", async () => {
    const route = id => method + " " + base(id) + suffix;
    await expect(401, route(post.id), body);
    await expect(400, route("bad"), body, author.headers);
    await expect(404, route(missing), body, author.headers);
  });
}

test("deleted accounts cannot read or write comments", async () => {
  const deleted = session(seed({ isDeleted: true }));
  await expect(401, "GET " + path, undefined, deleted.headers);
  await expect(401, "POST " + path, { content: "test" }, deleted.headers);
  await checkCount(0);
});

test("author edits, post owner moderates, unrelated accounts cannot change a comment", async () => {
  const row = await add();
  const target = path + "/" + row.id;
  for (const user of [owner, other]) {
    await expect(403, "PATCH " + target, { content: "test" }, user.headers);
  }
  await expect(403, "DELETE " + target, undefined, other.headers);
  await checkCount(1);
  await expect(200, "DELETE " + target, undefined, owner.headers);
  await checkCount(0);
});

for (const body of [
  {}, { content: "" }, { content: "    " }, { content: null }, { content: 42 },
  { content: "x".repeat(201) }, { content: "x", userId: missing }, { content: "x", postId: missing },
  { content: "x", isDeleted: true }, { content: "x", reactionsCounts: 20 },
  { content: "x", createdAt: "2024-01-01" }, { content: "x", extra: "test" },
]) {
  test("reject invalid create and edit " + JSON.stringify(body).slice(0, 50), async () => {
    const row = await add();
    await expect(400, "POST " + path, body, author.headers);
    await expect(400, "PATCH " + path + "/" + row.id, body, author.headers);
    await checkCount(1);
  });
}

test("200 characters accepted, invalid identifiers and reparenting rejected", async () => {
  const row = await add("x".repeat(200));
  assert.equal(row.content.length, 200);
  await expect(400, "GET " + path + "/no-id", undefined, author.headers);
  await expect(400, "DELETE " + path + "/no-id", undefined, author.headers);
  await expect(400, "POST " + path, { content: "x", parentId: "bad" }, author.headers);
  await expect(400, "PATCH " + path + "/" + row.id, { content: "x", parentId: missing }, author.headers);
});

test("comment lookups and reply parents are scoped to the URL post", async () => {
  const row = await add();
  const another = await postModel.create({ content: "Other post", userId: owner.row._id });
  const second = base(another.id);
  const target = second + "/" + row.id;
  await expect(404, "GET " + target, undefined, author.headers);
  await expect(404, "GET " + target + "/replies", undefined, author.headers);
  await expect(404, "POST " + second, { content: "x", parentId: row.id }, author.headers);
  await expect(404, "PATCH " + target, { content: "x" }, author.headers);
  await expect(404, "DELETE " + target, undefined, author.headers);
  await checkCount(1);
});

test("nested replies keep the direct parent and reject missing or deleted parents", async () => {
  const root = await add();
  const reply = await add("child", root.id);
  const deep = await add("deep", reply.id, other);
  const leaf = await add("leaf", deep.id, owner);
  assert.equal(deep.parentId, reply.id);
  assert.equal(leaf.parentId, deep.id);
  await checkCount(4);
  for (const [parent, child] of [[root, reply], [reply, deep], [deep, leaf]]) {
    const list = await expect(200, "GET " + path + "/" + parent.id + "/replies", undefined, owner.headers);
    assert.deepEqual(list.data.data, [child]);
    assert.equal(list.data.pagination.total, 1);
  }
  await expect(404, "POST " + path, { content: "x", parentId: missing }, author.headers);
  await expect(200, "DELETE " + path + "/" + root.id, undefined, owner.headers);
  await expect(404, "POST " + path, { content: "x", parentId: root.id }, author.headers);
  await expect(404, "POST " + path, { content: "x", parentId: leaf.id }, author.headers);
  await expect(404, "GET " + path + "/" + root.id + "/replies", undefined, author.headers);
  await checkCount(0);
});

test("deleting an intermediate reply removes only its branch and preserves sibling pagination", async () => {
  const root = await add();
  const branch = await add("branch", root.id, other);
  const first = await add("first", branch.id);
  const second = await add("second", branch.id);
  const leaf = await add("leaf", first.id);
  const sibling = await add("sibling", root.id);
  const survivor = await add("keep", sibling.id);
  const target = path + "/" + branch.id;
  const page = await expect(200, "GET " + target + "/replies?limit=1&page=2", undefined, owner.headers);
  assert.deepEqual(page.data.data, [second]);
  assert.equal(page.data.pagination.total, 2);
  await expect(403, "DELETE " + target, undefined, author.headers);
  await expect(200, "DELETE " + target, undefined, other.headers);
  for (const item of [branch, first, second, leaf]) {
    assert.equal((await commentModel.findById(item.id)).isDeleted, true);
  }
  const list = await expect(200, "GET " + path + "/" + root.id + "/replies", undefined, owner.headers);
  assert.deepEqual(list.data.data, [sibling]);
  await expect(200, "GET " + path + "/" + survivor.id, undefined, owner.headers);
  await checkCount(3);
  await expect(200, "DELETE " + path + "/" + root.id, undefined, owner.headers);
  await checkCount(0);
});

test("deep chains support normal reads, author-only editing and a full cascade", async () => {
  const root = await add();
  let parent = root;
  for (let depth = 1; depth <= 12; depth++) {
    parent = await add("level " + depth, parent.id, other);
  }
  const target = path + "/" + parent.id;
  await expect(403, "PATCH " + target, { content: "forbidden" }, owner.headers);
  await expect(200, "PATCH " + target, { content: "edited" }, other.headers);
  const read = await expect(200, "GET " + target, undefined, author.headers);
  assert.equal(read.data.data.content, "edited");
  assert.equal(read.data.data.parentId, parent.parentId);
  await checkCount(13);
  await expect(200, "DELETE " + path + "/" + root.id, undefined, author.headers);
  await checkCount(0);
});

test("branch deletion visits siblings beyond the first batch", async () => {
  const root = await add();
  const children = await commentModel.insertMany(Array.from({ length: 501 }, (_, i) => ({
    postId: post._id, parentId: root.id, userId: author.row._id, content: "child " + i,
  })));
  await postModel.updateOne({ _id: post.id }, { $inc: { commentsCounts: children.length } });
  await add("leaf", children.at(-1).id);
  await checkCount(503);
  await expect(200, "DELETE " + path + "/" + root.id, undefined, author.headers);
  await checkCount(0);
});

test("closed comments prevent new comments and replies but preserve reads, edits and deletes", async () => {
  const root = await add();
  const target = path + "/" + root.id;
  await expect(200, "PATCH /api/post/" + post.id, { allowsComments: false }, owner.headers);
  await expect(403, "POST " + path, { content: "x" }, author.headers);
  await expect(403, "POST " + path, { content: "x", parentId: root.id }, other.headers);
  await expect(200, "GET " + path, undefined, other.headers);
  await expect(200, "GET " + target, undefined, other.headers);
  await expect(200, "PATCH " + target, { content: "edited" }, author.headers);
  await expect(200, "DELETE " + target, undefined, author.headers);
  await checkCount(0);
});

for (const restriction of [{ isDeleted: true }, { visibility: "friends" }]) {
  test("unavailable post hides the entire thread " + JSON.stringify(restriction), async () => {
    const root = await add();
    await add("child", root.id);
    await postModel.updateOne({ _id: post.id }, { $set: restriction });
    const target = path + "/" + root.id;
    await expect(404, "POST " + path, { content: "x" }, author.headers);
    await expect(404, "GET " + path, undefined, author.headers);
    await expect(404, "GET " + target, undefined, author.headers);
    await expect(404, "GET " + target + "/replies", undefined, author.headers);
    await expect(404, "PATCH " + target, { content: "x" }, author.headers);
    await expect(404, "DELETE " + target, undefined, owner.headers);
    await checkCount(2);
  });
}

test("root pagination excludes replies and replies use oldest-first ordering", async () => {
  const first = await add("first");
  const second = await add("second");
  const early = await add("early", first.id);
  const late = await add("late", first.id);
  await add("separate", second.id);
  const list = await expect(200, "GET " + path, undefined, other.headers);
  assert.deepEqual(list.data.data.map(row => row.id), [second.id, first.id]);
  assert.deepEqual(list.data.pagination, { page: 1, limit: 10, total: 2, totalPages: 1 });
  const page = await expect(200, "GET " + path + "?page=2&limit=1", undefined, other.headers);
  assert.deepEqual(page.data.data.map(row => row.id), [first.id]);
  assert.equal(page.data.pagination.totalPages, 2);
  const target = "GET " + path + "/" + first.id + "/replies";
  const replies = await expect(200, target, undefined, author.headers);
  assert.deepEqual(replies.data.data.map(row => row.id), [early.id, late.id]);
  const next = await expect(200, target + "?limit=1&page=2", undefined, author.headers);
  assert.equal(next.data.data[0].id, late.id);
  assert.deepEqual(next.data.pagination, { page: 2, limit: 1, total: 2, totalPages: 2 });
  await checkCount(5);
});

test("invalid page, limit, overflow, and unknown parameters are rejected for both lists", async () => {
  const root = await add();
  for (const query of ["page=0", "page=-1", "page=1.5", "limit=0", "limit=51",
    "page=9007199254740991", "unknown=1"]) {
    await expect(400, "GET " + path + "?" + query, undefined, author.headers);
    await expect(400, "GET " + path + "/" + root.id + "/replies?" + query, undefined, author.headers);
  }
});

test("deleting a thread counts only live replies, and leaves unrelated threads unchanged", async () => {
  const root = await add();
  const removed = await add("one", root.id, other);
  const sibling = await add("two", root.id, owner);
  await add("separate");
  await expect(200, "DELETE " + path + "/" + removed.id, undefined, other.headers);
  await checkCount(3);
  await expect(200, "DELETE " + path + "/" + root.id, undefined, author.headers);
  await checkCount(1);
  assert.equal((await commentModel.findById(sibling.id)).isDeleted, true);
  await expect(404, "GET " + path + "/" + sibling.id, undefined, other.headers);
  const list = await expect(200, "GET " + path, undefined, author.headers);
  assert.deepEqual(list.data.data.map(item => item.content), ["separate"]);
});

test("legacy post preserves the original singular counter when incrementing and decrementing", async () => {
  await postModel.collection.updateOne({ _id: post._id }, {
    $unset: { commentsCounts: "", visibility: "", isDeleted: "" }, $set: { commentsCount: 7 },
  });
  const row = await add();
  assert.equal((await postModel.findById(post.id)).commentsCounts, 8);
  await expect(200, "DELETE " + path + "/" + row.id, undefined, author.headers);
  assert.equal((await postModel.findById(post.id)).commentsCounts, 7);
});

test("inconsistent low counter aborts deletion instead of becoming negative", async () => {
  const row = await add();
  await postModel.updateOne({ _id: post.id }, { $set: { commentsCounts: 0 } });
  await expect(409, "DELETE " + path + "/" + row.id, undefined, author.headers);
  assert.equal((await commentModel.findById(row.id)).isDeleted, false);
  assert.equal((await postModel.findById(post.id)).commentsCounts, 0);
});

test("counter failure rolls back creation, parent lock and cascade with no stack leak", async t => {
  const root = await add();
  const child = await add("child", root.id);
  await add("grandchild", child.id);
  const version = (await commentModel.findById(root.id)).__v;
  t.mock.method(posts, "changeCommentCount", async () => { throw new Error("internal details"); });
  const failure = await expect(500, "POST " + path, { content: "x", parentId: root.id }, author.headers);
  assert.doesNotMatch(JSON.stringify(failure.data), /stack|internal details/i);
  assert.equal((await commentModel.findById(root.id)).__v, version);
  await checkCount(3);
  await expect(500, "DELETE " + path + "/" + root.id, undefined, owner.headers);
  await checkCount(3);
});

test("a stale edit cannot overwrite a newer comment", async t => {
  const row = await add();
  const original = comments.updateOwnedComment.bind(comments);
  t.mock.method(comments, "updateOwnedComment", async (...args) => {
    await commentModel.updateOne({ _id: row.id }, { $inc: { __v: 1 }, $set: { content: "new" } });
    return original(...args);
  });
  await expect(409, "PATCH " + path + "/" + row.id, { content: "stale" }, author.headers);
  assert.equal((await commentModel.findById(row.id)).content, "new");
  await checkCount(1);
});

test("simultaneous creates do not lose increments or change post text and edit time", async () => {
  await Promise.all(Array.from({ length: 6 }, (_, i) => add("comment " + i)));
  await checkCount(6);
  const saved = await postModel.findById(post.id);
  assert.equal(saved.content, post.content);
  assert.equal(saved.updatedAt.getTime(), post.updatedAt.getTime());
  assert.equal(saved.__v, post.__v);
  const read = await expect(200, "GET /api/post/" + post.id, undefined, author.headers);
  assert.equal(read.data.data.commentsCounts, 6);
});

test("two simultaneous deletes decrement exactly once", async () => {
  const row = await add();
  await add("keep");
  const route = "DELETE " + path + "/" + row.id;
  const results = await Promise.all([http(route, undefined, author.headers), http(route, undefined, owner.headers)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 404]);
  await checkCount(1);
});

test("concurrent reply and thread delete cannot leave an orphan", async () => {
  const root = await add();
  const child = await add("child", root.id);
  const grandchild = await add("grandchild", child.id);
  const [reply, deletion] = await Promise.all([
    http("POST " + path, { content: "deep", parentId: grandchild.id }, other.headers),
    http("DELETE " + path + "/" + root.id, undefined, author.headers),
  ]);
  assert.ok([201, 404].includes(reply.status));
  assert.equal(deletion.status, 200);
  await checkCount(0);
});

test("closing comments after a create starts rolls back the pending comment", async t => {
  const change = posts.changeCommentCount.bind(posts);
  t.mock.method(posts, "changeCommentCount", async (...args) => {
    await postModel.updateOne({ _id: post.id }, { $set: { allowsComments: false } });
    return change(...args);
  }, { times: 1 });
  await expect(403, "POST " + path, { content: "too late" }, author.headers);
  await checkCount(0);
});

test("an unavailable ancestor blocks direct reads, edits, deletes and further replies", async () => {
  const root = await add();
  const child = await add("child", root.id);
  const reply = await add("grandchild", child.id);
  await commentModel.updateOne({ _id: root.id }, { $set: { isDeleted: true } });
  const target = path + "/" + reply.id;
  await expect(404, "POST " + path, { content: "x", parentId: reply.id }, author.headers);
  await expect(404, "GET " + target + "/replies", undefined, author.headers);
  await expect(404, "GET " + target, undefined, author.headers);
  await expect(404, "PATCH " + target, { content: "x" }, author.headers);
  await expect(404, "DELETE " + target, undefined, author.headers);
  assert.deepEqual((await expect(200, "GET " + path, undefined, owner.headers)).data.data, []);
});

test("model rejects empty content and negative reaction totals even outside HTTP", async () => {
  const refs = { userId: author.row._id, postId: post._id };
  for (const data of [{ content: " " }, { content: "x".repeat(201) }, { content: "ok", reactionsCounts: -1 }]) {
    await assert.rejects(commentModel.create({ ...refs, ...data }), { name: "ValidationError" });
  }
  await checkCount(0);
});

test("an unmatched post counter write aborts the entire comment transaction", async t => {
  t.mock.method(posts, "changeCommentCount", async () => ({ modifiedCount: 0 }));
  await expect(409, "POST " + path, { content: "test" }, author.headers);
  await checkCount(0);
});

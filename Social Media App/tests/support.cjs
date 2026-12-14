const { before, beforeEach, afterEach, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const argon = require("argon2");
require("reflect-metadata");

// This module runs in the isolated Node test worker. Replace external providers
// before importing the DI container, so no project credentials are loaded.
const state = {};
function replaceModule(name, exports) {
  const id = require.resolve("../src/" + name + ".ts");
  require.cache[id] = { id, filename: id, loaded: true, exports };
}
const secret = () => randomBytes(32).toString("hex");
const jwt = {
  userAccessSecret: secret(), userRefreshSecret: secret(),
  adminAccessSecret: secret(), adminRefreshSecret: secret(),
};
process.env.ENCRYPTION_KEY = secret();
replaceModule("lib/confiq/env", { env: {
  jwt, security: { encryption: { encryptionKeyLength: 32, ivLength: 16 } },
} });
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "social-api-"));
process.env.TMPDIR = process.env.TEMP = process.env.TMP = temp;
assert.equal(os.tmpdir(), temp);

// Let the application use its actual Mongoose model, casting, document
// validation and repository methods. Stub only the collection's I/O.
const { userModel } = require("../src/app/user/model/user.model.ts");
const plain = doc => doc.toObject({ virtuals: false });
const copy = row => row ? plain(userModel.hydrate(row)) : null;
function find(filter) {
  return state.users.find(row => Object.entries(filter).every(([k, v]) => String(row[k]) === String(v)));
}
async function update(filter, changes) {
  const row = find(filter);
  if (!row) return null;
  for (const op of Object.keys(changes)) {
    assert.ok(["$set", "$unset", "$setOnInsert", "$addToSet"].includes(op), op);
  }
  Object.assign(row, changes.$set);
  for (const k of Object.keys(changes.$unset ?? {})) delete row[k];
  for (const [k, item] of Object.entries(changes.$addToSet ?? {})) {
    const list = row[k] ??= [];
    for (const val of item.$each ?? [item]) if (!list.includes(val)) list.push(val);
  }
  return copy(row);
}
const collection = userModel.collection;
mock.method(collection, "insertOne", async row => {
  state.users.push(row);
  return { acknowledged: true, insertedId: row._id };
});
mock.method(collection, "findOne", async filter => copy(find(filter)));
mock.method(collection, "findOneAndUpdate", update);
mock.method(collection, "updateOne", async (filter, changes) => {
  const count = Number(Boolean(await update(filter, changes)));
  return { acknowledged: true, matchedCount: count, modifiedCount: count };
});

function cached(key) {
  const item = state.cache.get(key);
  if (item?.until > state.clock) return item;
  state.cache.delete(key);
}
replaceModule("lib/cacheRedis/redisClient", { redisClient: {
  get: async key => cached(key)?.value ?? null,
  set: async (key, value, options) => {
    if (state.writeFailure) throw new Error("simulated cache failure");
    state.cache.set(key, { value, until: state.clock + (options?.EX ?? Infinity) });
    return "OK";
  },
  del: async key => Number(state.cache.delete(key)),
  ttl: async key => cached(key) ? cached(key).until - state.clock : -2,
} });
replaceModule("lib/cache/init", { cacheProvider: {} });
replaceModule("lib/cloud/init", { s3CloudProvide4: {
  async uploadFile(file, folder) {
    if (state.cloudFailure) throw new Error("test storage failed");
    const key = folder + "/" + file.originalname;
    state.uploads.push({ key, bytes: file.buffer });
    return key;
  },
  async deleteFile(key) {
    if (state.cloudFailure || state.deleteFailure) throw new Error("test storage failed");
    state.removed.push(key);
  },
  async generateReadUrl(key) {
    if (state.signFailure) throw new Error("test signing failed");
    return "https://storage.invalid/read/" + encodeURIComponent(key);
  },
  async generatePreSignedUrl(file, folder) {
    if (state.cloudFailure) throw new Error("test storage failed");
    state.signed.push({ file, folder });
    return "https://storage.invalid/test";
  },
} });
mock.method(require("nodemailer"), "createTransport", () => ({
  async sendMail(message) {
    state.mail.push(message);
    if (state.pending) await state.pending;
    state.accepted = true;
  },
}));
const { nodeMailerProvider } = require("../src/pkg/notify/nodeMailer.ts");
replaceModule("lib/notification/init", {
  initnodemailer: new nodeMailerProvider({ fromEmail: "app@example.test" }),
  initMailJet: {},
  initFirebase: { async send(token, title, body) {
    if (state.pushFailure) throw new Error("test push failed");
    state.pushes.push({ token, title, body });
  } },
});
const { OAuth2Client } = require("google-auth-library");
mock.method(OAuth2Client.prototype, "verifyIdToken", async ({ idToken }) => {
  if (idToken !== "test-ticket") throw new Error("provider rejected ticket");
  return { getPayload: () => state.google };
});
const { createApp } = require("../src/app.ts");
const { generateAuthTokens } = require("../src/app/auth/utils/token.ts");
const email = "ada@example.test";
const password = "DemoOnly1!";
const signup = { firstName: "Ada", lastName: "Smith", email, password };
const credentials = { email, password, fcmToken: "device-1" };
const visited = new Set();
let hash, app, server, base;
before(async () => {
  hash = await argon.hash(password);
  app = createApp();
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
});
beforeEach(t => {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, {
    users: [], cache: new Map(), clock: 0, mail: [], uploads: [], signed: [],
    removed: [], pushes: [], google: { email, name: "Ada Smith" }, logs: [],
  });
  for (const method of ["log", "error"]) {
    t.mock.method(console, method, (...args) => state.logs.push(args));
  }
});
afterEach(() => {
  for (const name of fs.readdirSync(temp)) fs.unlinkSync(path.join(temp, name));
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  fs.rmdirSync(temp);
});

function seed(overrides = {}) {
  const row = plain(new userModel({ ...signup, password: hash, isVerified: true, ...overrides }));
  state.users.push(row);
  return row;
}
function session(row = seed()) {
  const pair = generateAuthTokens(userModel.hydrate(row));
  return { row, ...pair, headers: { authorization: "Bearer " + pair.accessToken } };
}
function code() {
  const value = state.mail.at(-1)?.html.match(/\b\d{6}\b/)?.[0];
  assert.ok(value, "no code in captured message");
  return value;
}
async function http(route, body, headers = {}) {
  const [method, url] = route.split(" ");
  const multipart = body instanceof FormData;
  const response = await fetch(base + url, {
    method, headers: multipart ? headers : { "content-type": "application/json", ...headers },
    body: multipart ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  visited.add(route);
  return { status: response.status, headers: response.headers, data };
}
async function expect(expected, route, body, headers) {
  const res = await http(route, body, headers);
  const ok = expected === "4xx" ? res.status >= 400 && res.status < 500 : res.status === expected;
  assert.ok(ok, route + " expected " + expected + ", got " + res.status);
  if (res.status >= 400) assert.ok(!res.data.accessToken && !res.data.refreshToken);
  return res;
}
function routes() {
  const { authRouter } = require("../src/app/auth/auth.route.ts");
  const { userRouter } = require("../src/app/user/user.route.ts");
  const paths = [];
  for (const [prefix, router] of [["", app.router], ["/api/auth", authRouter], ["/api/user", userRouter]]) {
    for (const { route } of router.stack) {
      if (!route) continue;
      for (const method of Object.keys(route.methods)) {
        for (const suffix of [route.path].flat()) paths.push(method.toUpperCase() + " " + prefix + suffix);
      }
    }
  }
  return paths;
}
module.exports = { state, jwt, email, password, signup, credentials, seed, session, code,
  http, expect, routes, visited, temp };

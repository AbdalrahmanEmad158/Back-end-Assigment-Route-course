// Loaded only in the API test process. Replace external I/O before loading the app.
const { before, beforeEach, afterEach, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const argon2 = require("argon2");
require("reflect-metadata");

function substitute(modulePath, exports) {
  const id = require.resolve("../../src/" + modulePath + ".ts");
  require.cache[id] = { id, filename: id, loaded: true, exports };
}

const secret = () => randomBytes(32).toString("hex");
const jwt = {
  userAccessSecret: secret(), userRefreshSecret: secret(),
  adminAccessSecret: secret(), adminRefreshSecret: secret(),
};
process.env.ENCRYPTION_KEY = secret();
substitute("lib/config/env", { env: {
  jwt, security: { encryption: { encryptionKeyLength: 32, ivLength: 16 } },
} });

const state = {};
const visited = new Set();
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "social-http-"));
process.env.TMP = process.env.TEMP = process.env.TMPDIR = temp;
assert.equal(os.tmpdir(), temp);

// Preserve Mongoose casting, validation, hydration and document change tracking.
// Only the collection operations actually used by the app are simulated.
const { userModel } = require("../../src/app/user/model/user.model.ts");
const plain = doc => doc.toObject({ virtuals: false });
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
  for (const key of Object.keys(changes.$unset ?? {})) delete row[key];
  for (const [key, item] of Object.entries(changes.$addToSet ?? {})) {
    const values = row[key] ??= [];
    for (const value of item.$each ?? [item]) if (!values.includes(value)) values.push(value);
  }
  return plain(userModel.hydrate(row));
}
const collection = userModel.collection;
mock.method(collection, "insertOne", async row => {
  state.users.push(row);
  return { acknowledged: true, insertedId: row._id };
});
mock.method(collection, "findOne", async filter => {
  const row = find(filter);
  return row ? plain(userModel.hydrate(row)) : null;
});
mock.method(collection, "findOneAndUpdate", update);
mock.method(collection, "updateOne", async (filter, changes) => {
  const count = Number(Boolean(await update(filter, changes)));
  return { acknowledged: true, matchedCount: count, modifiedCount: count };
});

function cached(key) {
  const item = state.cache.get(key);
  if (item && item.until > state.clock) return item;
  state.cache.delete(key);
}
const redisClient = {
  get: async key => cached(key)?.value ?? null,
  set: async (key, value, options) => {
    if (state.redisWriteFailure) throw new Error("test cache unavailable");
    state.cache.set(key, { value, until: state.clock + (options?.EX ?? Infinity) });
    return "OK";
  },
  del: async key => Number(state.cache.delete(key)),
  ttl: async key => cached(key) ? cached(key).until - state.clock : -2,
};
substitute("lib/cacheRedis/redisClient", { redisClient });
substitute("lib/cache/init", { cacheProvider: {} });
substitute("lib/cloud/init", { s3CloudProvider: {
  async uploadFile(file, folder) {
    if (state.cloudFailure) throw new Error("test cloud failure");
    const key = folder + "/" + file.originalname;
    state.uploads.push({ key, bytes: file.buffer });
    return key;
  },
  async deleteFile(key) {
    if (state.cloudFailure) throw new Error("test cloud failure");
    state.deletions.push(key);
  },
  async generatePreSignedUrl(file, folder) {
    if (state.cloudFailure) throw new Error("test cloud failure");
    state.signed.push({ file, folder });
    return "https://storage.invalid/test";
  },
} });

// Exercise the real mail provider, capturing messages instead of using SMTP.
const transport = { sendMail: async message => {
  state.mail.push(message);
  if (state.pendingMail) await state.pendingMail;
  state.mailCompleted = true;
} };
mock.method(require("nodemailer"), "createTransport", () => transport);
const { NodeMailerProvider } = require("../../src/pkg/notify/nodeMailer.ts");
substitute("lib/notification/init", {
  nodeMailer: new NodeMailerProvider({ fromEmail: "app@example.test" }),
  initMailJet: {},
  initFirebase: { async send(token, title, body) {
    if (state.pushFailure) throw new Error("test notification failure");
    state.pushes.push({ token, title, body });
  } },
});
const { OAuth2Client } = require("google-auth-library");
mock.method(OAuth2Client.prototype, "verifyIdToken", async ({ idToken }) => {
  if (idToken !== "test-ticket") throw new Error("test ticket rejected");
  return { getPayload: () => state.google };
});
mock.method(require("../../src/pkg/logger/logger.ts").logger, "error", () => {});
const { createApp } = require("../../src/app.ts");
const { generateAuthTokens } = require("../../src/app/auth/utils/token.ts");
const email = "ada@example.test";
const password = "DemoOnly1!";
const registration = { firstName: "Ada", lastName: "Smith", email, password };
const credentials = { email, password, fcmToken: "device-one" };
let hash, app, server, base;

before(async () => {
  hash = await argon2.hash(password);
  app = createApp();
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
});
beforeEach(() => {
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, {
    users: [], cache: new Map(), clock: 0, mail: [], uploads: [],
    deletions: [], signed: [], pushes: [], google: { email, name: "Ada Smith" },
  });
});
function clearUploads() {
  for (const name of fs.readdirSync(temp)) fs.unlinkSync(path.join(temp, name));
}
afterEach(clearUploads);
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  clearUploads();
  fs.rmdirSync(temp);
});

function seed(overrides = {}) {
  const doc = new userModel({ ...registration, password: hash, isVerified: true, ...overrides });
  const row = plain(doc);
  state.users.push(row);
  return row;
}
function session(row = seed()) {
  const tokens = generateAuthTokens(userModel.hydrate(row));
  return { row, ...tokens, headers: { authorization: "Bearer " + tokens.accessToken } };
}
function otp() {
  const message = state.mail.at(-1);
  assert.ok(message, "expected a captured email");
  const code = message.html.match(/\b\d{6}\b/)?.[0];
  assert.ok(code, "expected a six-digit code");
  return code;
}
async function request(route, body, headers = {}) {
  const [method, url] = route.split(" ");
  const multipart = body instanceof FormData;
  const res = await fetch(base + url, {
    method, headers: multipart ? headers : { "content-type": "application/json", ...headers },
    body: multipart ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  if (res.status < 400) visited.add(route);
  assert.ok(!("stack" in data), route + " returned an error stack");
  return { status: res.status, data, headers: res.headers };
}
async function expectStatus(status, route, body, headers) {
  const res = await request(route, body, headers);
  assert.equal(res.status, status, route + " expected " + status + ", received " + res.status);
  return res;
}
// Compare against the actual Express route tables, including arrays of aliases.
function checkCoverage() {
  const { authRouter } = require("../../src/app/auth/auth.route.ts");
  const { userRouter } = require("../../src/app/user/user.route.ts");
  const expected = [];
  for (const [prefix, router] of [["", app.router],
    ["/api/auth", authRouter], ["/api/user", userRouter]]) {
    for (const { route } of router.stack) {
      if (!route) continue;
      for (const method of Object.keys(route.methods)) {
        for (const suffix of [route.path].flat()) {
          expected.push(method.toUpperCase() + " " + prefix + suffix);
        }
      }
    }
  }
  assert.deepEqual([...visited].sort(), expected.sort());
}
module.exports = {
  checkCoverage,
  state, jwt, email, password, registration, credentials, seed, session, otp, request, expectStatus,
};

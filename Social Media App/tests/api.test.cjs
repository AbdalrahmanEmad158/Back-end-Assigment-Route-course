const { test } = require("node:test");
const assert = require("node:assert/strict");
const argon = require("argon2");
const { state, jwt, email, password, signup, credentials, seed, session, code, http,
  expect, routes, visited, temp } = require("./support.cjs");
const { decrypt } = require("../src/lib/utils/encryption/decryption.ts");

const health = "GET /health";
const register = "POST /api/auth/register";
const verify = "PATCH /api/auth/verify-account";
const enable = "PATCH /api/auth/enable-To-Step-Vefication";
const login = "POST /api/auth/login";
const second = "POST /api/auth/verify-Code-To-Login";
const send = "POST /api/auth/send-otp";
const resend = "POST /api/auth/send-otp-verify";
const reset = "PATCH /api/auth/reset-password";
const google = "PATCH /api/auth/login-with-google";
const gmail = "POST /api/auth/gmail/login";
const refresh = "POST /api/auth/refresh-token";
const logout = "POST /api/auth/logout";
const all = "POST /api/auth/logout-from-all-device";
const change = "POST /api/auth/change-password";
const upload = "PATCH /api/user/upload-profile-pic";
const sign = "POST /api/user/get-presigned-url";
const remove = "DELETE /api/user/delete-profile-pic";
const save = "POST /api/user/save-token";
const notify = "POST /api/user/send-notification";

const key = { "idempotency-key": "unit-1" };
const newPassword = "Different2!";
const changed = { currentPassword: password, newPassword, reNewPassword: newPassword };
const profile = { fileName: "photo.png", contentType: "image/png" };
const device = { fcmToken: "device-2" };
const push = { title: "Hello", body: "Test message" };
const pending = { isVerified: false };
const enabled = { twoStepVerfication: true };
const wrong = { email, code: "000000" };
const bearer = accessToken => ({ authorization: "Bearer " + accessToken });
const ref = s => ({ reftoken: s.refreshToken });
const pair = s => ({ ...s.headers, ...ref(s) });
const scenario = (route, name, run) => test(route + " | " + name, run);

function checkTokens(res, row) {
  const cookies = res.headers.getSetCookie();
  assert.equal(cookies.length, 2);
  for (const [field, name, secret, seconds] of [
    ["accessToken", "access_token", jwt.userAccessSecret, 3600],
    ["refreshToken", "refresh_token", jwt.userRefreshSecret, 604800],
  ]) {
    const token = res.data[field];
    const payload = require("jsonwebtoken").verify(token, secret);
    assert.equal(payload.sub, String(row._id));
    assert.equal(payload.exp - payload.iat, seconds);
    assert.ok(!("password" in payload));
    assert.ok(cookies.some(c => c.startsWith(name + "=" + token + ";") && c.includes("HttpOnly")));
  }
}
async function issue(route = send) {
  await expect(200, route, { email });
  return { email, code: code() };
}
function noPrivateData(res) {
  const fields = ["password", "phone", "FCMTokens", "changeCredentialTime"];
  const exposed = fields.filter(k => k in (res.data.user ?? {}));
  assert.deepEqual(exposed, [], "response exposes fields: " + exposed.join(", "));
}
function checkCleared(res) {
  const cookies = res.headers.getSetCookie();
  for (const key of ["access_token", "refresh_token"]) {
    assert.ok(cookies.some(c => c.startsWith(key + "=;") && c.includes("1970")));
  }
}

scenario(health, "service readiness response", async () => {
  const res = await expect(200, health);
  assert.equal(res.data.status, "ok");
  assert.match(res.headers.get("x-correlation-id"), /^[a-f0-9-]{36}$/);
});
scenario(health, "preserves correlation ID", async () => {
  const res = await expect(200, health, undefined, { "x-correlation-id": "notice" });
  assert.equal(res.headers.get("x-correlation-id"), "notice");
});
scenario(health, "independent requests receive unique IDs", async () => {
  const ids = await Promise.all([1, 2, 3].map(async () =>
    (await expect(200, health)).headers.get("x-correlation-id")));
  assert.equal(new Set(ids).size, 3);
});
test("Routing | unknown path", async () => { await expect(404, "GET /api/unknown"); });
test("Routing | wrong verb", async () => { await expect(404, "GET /api/auth/login"); });
test("Routing | method and path combinations registered once", () => {
  const list = routes();
  assert.deepEqual(list.filter((v, i) => list.indexOf(v) !== i), []);
});

for (const [label, fields] of [
  ["missing first name", { firstName: undefined }],
  ["short last name", { lastName: "Li" }],
  ["short after trimming", { firstName: " X " }],
  ["over 20 characters", { firstName: "A".repeat(21) }],
  ["over 30 characters", { lastName: "B".repeat(31) }],
  ["empty email", { email: "" }],
  ["invalid email", { email: "invalid@" }],
  ["missing uppercase", { password: "example1!" }],
  ["missing lowercase", { password: "EXAMPLE1!" }],
  ["missing digit", { password: "Password!" }],
  ["missing special character", { password: "Password1" }],
  ["short password", { password: "Aa1!" }],
  ["long password", { password: "Aa1!" + "b".repeat(17) }],
  ["invalid phone", { phone: "123" }],
  ["invalid date", { dop: "not-a-date" }],
  ["invalid gender", { gender: 15 }],
]) {
  scenario(register, "reject " + label, async () => {
    await expect(400, register, { ...signup, ...fields });
    assert.equal(state.users.length + state.mail.length, 0);
  });
}
scenario(register, "store normalized values, hashed password and encrypted phone", async () => {
  const phone = "01012345678";
  await expect(201, register, {
    ...signup, email: email.toUpperCase(), firstName: " Ada ", phone,
    role: 1, isVerified: true, dop: "2001-01-01",
  });
  assert.equal(state.users.length, 1);
  const row = state.users[0];
  assert.equal(row.email, email);
  assert.equal(row.firstName, "Ada");
  assert.equal(row.isVerified, false);
  assert.equal(row.role, 0);
  assert.ok(row.dop instanceof Date);
  assert.ok(await argon.verify(row.password, password));
  assert.equal(decrypt(row.phone), phone);
  assert.equal(state.mail.length, 1);
  assert.equal(state.mail[0].to, email);
  code();
});
scenario(register, "accept exact name and password length boundaries", async () => {
  await expect(201, register, { ...signup, lastName: "B".repeat(20), password: "Example!" + "1".repeat(12) });
});
scenario(register, "duplicate email does not send mail", async () => {
  seed();
  await expect(409, register, { ...signup, email: email.toUpperCase() });
  assert.equal(state.users.length, 1);
  assert.equal(state.mail.length, 0);
});
scenario(register, "keep stored credentials out of success response", async () => {
  noPrivateData(await expect(201, register, signup));
});
scenario(register, "validation errors omit stack traces", async () => {
  const res = await expect(400, register, {});
  assert.ok(!("stack" in res.data), "validation response includes stack");
});

for (const [route, options, other] of [
  [verify, pending, {}], [enable, {}, enabled], [second, enabled, {}],
]) {
  scenario(route, "missing code", async () => { await expect(400, route, { email }); });
  scenario(route, "short code", async () => { await expect(400, route, { email, code: "123" }); });
  scenario(route, "unknown account", async () => { await expect(404, route, wrong); });
  scenario(route, "no active code", async () => { seed(options); await expect(404, route, wrong); });
  scenario(route, "incompatible account state", async () => { seed(other); await expect(400, route, wrong); });
  scenario(route, "reject wrong code and allow correct retry", async () => {
    const row = seed(options);
    if (route === second) await expect(200, login, credentials);
    else await issue(route === verify ? resend : send);
    await expect(400, route, wrong);
    const response = await expect(200, route, { email, code: code() });
    if (route === verify) assert.ok(row.isVerified);
    if (route === enable) assert.ok(row.twoStepVerfication);
    if (route === second) checkTokens(response, row);
    assert.equal(state.cache.size, 0);
  });
  scenario(route, "expires after five simulated minutes", async () => {
    seed(options);
    if (route === second) await expect(200, login, credentials);
    else await issue(route === verify ? resend : send);
    state.clock += 300;
    await expect(404, route, { email, code: code() });
  });
}
scenario(verify, "register to confirmation to first login", async () => {
  await expect(201, register, signup);
  await expectStatusBeforeVerification();
  await expect(200, verify, { email, code: code() });
  checkTokens(await expect(200, login, credentials), state.users[0]);
});
async function expectStatusBeforeVerification() {
  await expect(403, login, credentials);
  assert.equal(state.users[0].isVerified, false);
}
for (const route of [verify, enable]) {
  scenario(route, "success response excludes private user fields", async () => {
    seed(route === verify ? pending : {});
    noPrivateData(await expect(200, route, await issue(route === verify ? resend : send)));
  });
}
scenario(enable, "unverified account stays disabled", async () => {
  const row = seed(pending);
  await expect(403, enable, wrong);
  assert.equal(row.twoStepVerfication, false);
});
for (const route of [send, resend]) {
  scenario(route, "invalid email", async () => { await expect(400, route, { email: "bad" }); });
  scenario(route, "missing address", async () => { await expect(400, route, {}); });
  scenario(route, "unknown account", async () => {
    await expect(404, route, { email });
    assert.equal(state.mail.length, 0);
  });
  scenario(route, "incompatible verification state", async () => {
    seed(route === send ? pending : {});
    await expect(route === send ? 403 : 400, route, { email });
    assert.equal(state.mail.length, 0);
  });
  scenario(route, "one message and a five-minute hash", async () => {
    seed(route === send ? {} : pending);
    const issued = await issue(route);
    assert.equal(state.mail.length, 1);
    assert.equal(state.mail[0].to, email);
    assert.equal(state.cache.size, 1);
    const [item] = state.cache.values();
    assert.equal(item.until, 300);
    assert.ok(await argon.verify(item.value, issued.code));
  });
  scenario(route, "replacement code supersedes previous code", async t => {
    const random = t.mock.method(require("node:crypto"), "randomInt", () => 123456);
    seed(route === send ? {} : pending);
    const first = await issue(route);
    random.mock.mockImplementation(() => 654321);
    const last = await issue(route);
    const target = route === send ? enable : verify;
    await expect(400, target, first);
    await expect(200, target, last);
  });
  scenario(route, "cache unavailable must not report success", async () => {
    seed(route === send ? {} : pending);
    state.writeFailure = true;
    const res = await http(route, { email });
    assert.ok(res.status >= 500, "cache write failed but response was " + res.status);
  });
}
scenario(send, "wait for mail acceptance before responding", async () => {
  seed();
  let release;
  state.pending = new Promise(resolve => { release = resolve; });
  const timer = setTimeout(release, 900);
  try {
    await issue();
    assert.ok(state.accepted, "mail still pending after success");
  } finally {
    release();
    clearTimeout(timer);
  }
});

for (const [name, fields, status, options] of [
  ["no email", { email: undefined }, 400, {}],
  ["no password", { password: undefined }, 400, {}],
  ["no device", { fcmToken: undefined }, 400, {}],
  ["non-string device", { fcmToken: 4 }, 400, {}],
  ["invalid email", { email: "bad" }, 400, {}],
  ["short password", { password: "abc" }, 400, {}],
  ["unknown user", {}, 404, null],
  ["unverified account", {}, 403, pending],
  ["wrong password", { password: newPassword }, 403, {}],
  ["deleted account", {}, "4xx", { isDeleted: true }],
]) {
  scenario(login, "reject " + name, async () => {
    const row = options && seed(options);
    const res = await expect(status, login, { ...credentials, ...fields });
    assert.equal(res.headers.getSetCookie().length, 0);
    if (row) assert.equal(row.FCMTokens.length, 0);
  });
}
scenario(login, "issue matching cookies and save device only once", async () => {
  const row = seed();
  for (let i = 0; i < 2; i++) checkTokens(await expect(200, login, credentials), row);
  assert.deepEqual([...row.FCMTokens], [credentials.fcmToken]);
});
scenario(login, "different devices do not replace each other", async () => {
  const row = seed();
  await expect(200, login, credentials);
  await expect(200, login, { ...credentials, ...device });
  assert.deepEqual([...row.FCMTokens], [credentials.fcmToken, device.fcmToken]);
});
scenario(login, "credentials stay out of application logs", async () => {
  seed();
  const { data } = await expect(200, login, credentials);
  const logs = JSON.stringify(state.logs);
  assert.ok(!logs.includes(data.accessToken) && !logs.includes(data.refreshToken), "session tokens were logged");
});
scenario(login, "temporary lock and expiry", async () => {
  seed();
  for (let i = 0; i < 5; i++) await expect(403, login, { ...credentials, password: newPassword });
  await expect(429, login, credentials);
  state.clock += 180;
  await expect(200, login, credentials);
});
scenario(login, "success resets failed-attempt state", async () => {
  seed();
  await expect(403, login, { ...credentials, password: newPassword });
  await expect(200, login, credentials);
  assert.equal(state.cache.size, 0);
});
scenario(login, "defer session until second step", async () => {
  seed(enabled);
  const res = await expect(200, login, credentials);
  assert.ok(!res.data.accessToken && !res.data.refreshToken);
  assert.equal(res.headers.getSetCookie().length, 0);
  assert.equal(state.mail[0].to, email);
});
scenario(second, "consume code only once", async () => {
  const row = seed(enabled);
  await expect(200, login, credentials);
  const valid = { email, code: code() };
  checkTokens(await expect(200, second, valid), row);
  await expect(404, second, valid);
});
scenario(second, "device is remembered on completed two-step login", async () => {
  const row = seed(enabled);
  await expect(200, login, credentials);
  await expect(200, second, { email, code: code() });
  assert.ok(row.FCMTokens.includes(credentials.fcmToken), "device not saved");
});

const ticket = { idToken: "test-ticket" };
for (const route of [google, gmail]) {
  scenario(route, "create Google account, then reuse it", async () => {
    const res = await expect(200, route, ticket);
    const row = state.users[0];
    assert.equal(row.email, email);
    assert.equal(row.provider, 1);
    assert.equal(row.isVerified, true);
    checkTokens(res, row);
    checkTokens(await expect(200, route, ticket), row);
    assert.equal(state.users.length, 1);
  });
  scenario(route, "missing ticket", async () => { await expect(400, route, {}); });
  scenario(route, "empty ticket", async () => { await expect(400, route, { idToken: "" }); });
  scenario(route, "provider rejects ticket", async () => {
    await expect(403, route, { idToken: "test-rejected" });
    assert.equal(state.users.length, 0);
  });
  scenario(route, "provider supplies no email", async () => {
    state.google = {};
    await expect("4xx", route, ticket);
    assert.equal(state.users.length, 0);
  });
  scenario(route, "short provider name is handled without 500", async () => {
    state.google = { email, name: "Li Wu" };
    const res = await http(route, ticket);
    assert.ok(res.status < 500, "short name returned " + res.status);
  });
  scenario(route, "missing provider name uses fallback", async () => {
    state.google = { email };
    await expect(200, route, ticket);
    assert.ok(state.users[0].firstName && state.users[0].lastName);
  });
  scenario(route, "deleted account", async () => {
    seed({ isDeleted: true });
    await expect(404, route, ticket);
  });
}
scenario(login, "Google-only account receives a client error", async () => {
  await expect(200, google, ticket);
  await expect("4xx", login, credentials);
});
scenario(reset, "requires idempotency key", async () => {
  await expect(400, reset, { ...wrong, newPassword });
});
scenario(reset, "invalid password", async () => {
  await expect(400, reset, { ...wrong, newPassword: "weak" }, key);
});
scenario(reset, "unknown account", async () => {
  await expect(404, reset, { ...wrong, newPassword }, key);
});
scenario(reset, "unverified account", async () => {
  seed(pending);
  await expect(403, reset, { ...wrong, newPassword }, key);
});
scenario(reset, "expired code", async () => {
  const row = seed();
  const data = await issue();
  state.clock += 301;
  await expect(404, reset, { ...data, newPassword }, key);
  assert.ok(!row.changeCredentialTime);
});
scenario(reset, "retry after failure with same key", async () => {
  const row = seed();
  const old = row.password;
  const valid = await issue();
  await expect(400, reset, { ...wrong, newPassword }, key);
  assert.equal(row.password, old);
  await expect(200, reset, { ...valid, newPassword }, key);
});
scenario(reset, "reject reuse of old password", async () => {
  seed();
  await expect(400, reset, { ...await issue(), newPassword: password }, key);
});
scenario(reset, "hash replacement, idempotency and single use of code", async () => {
  const row = seed();
  const data = { ...await issue(), newPassword };
  const first = await expect(200, reset, data, key);
  assert.equal(first.headers.get("x-cache"), "MISS");
  assert.ok(await argon.verify(row.password, newPassword));
  assert.ok(row.changeCredentialTime instanceof Date);
  const duplicate = await expect(409, reset, data, key);
  assert.equal(duplicate.headers.get("x-cache"), "HIT");
  await expect(404, reset, data, { "idempotency-key": "next" });
  await expect(403, login, credentials);
  await expect(200, login, { ...credentials, password: newPassword });
});
for (const route of [logout, all, change, upload, sign, remove]) {
  scenario(route, "requires signed-in account", async () => { await expect(401, route); });
}
for (const [name, fields] of [
  ["wrong current password", { currentPassword: "Incorrect3!" }],
  ["confirmation mismatch", { reNewPassword: password }],
  ["missing confirmation", { reNewPassword: undefined }],
  ["invalid new password", { newPassword: "weak", reNewPassword: "weak" }],
  ["reuse (same policy as reset)", { newPassword: password, reNewPassword: password }],
]) {
  scenario(change, "reject " + name, async () => {
    const s = session();
    const old = s.row.password;
    await expect("4xx", change, { ...changed, ...fields }, s.headers);
    assert.equal(s.row.password, old);
    assert.ok(!s.row.changeCredentialTime);
  });
}
scenario(change, "replace password and login again", async t => {
  clock(t);
  const s = session();
  await expect(200, change, changed, s.headers);
  assert.ok(await argon.verify(s.row.password, newPassword));
  await expect(403, login, credentials);
  t.mock.timers.tick(2000);
  const res = await expect(200, login, { ...credentials, password: newPassword });
  await expect(200, sign, profile, bearer(res.data.accessToken));
});
function clock(t) {
  t.mock.timers.enable({ apis: ["Date"], now: 1800000000500 });
}
scenario(refresh, "missing refresh token", async () => { await expect(401, refresh); });
for (const [name, props] of [["deleted", { isDeleted: true }], ["unverified", pending]]) {
  scenario(refresh, "reject " + name + " account", async () => {
    await expect(404, refresh, undefined, ref(session(seed(props))));
  });
}
scenario(refresh, "rotate via header and reject consumed token", async () => {
  const s = session();
  const res = await expect(200, refresh, undefined, ref(s));
  checkTokens(res, s.row);
  assert.notEqual(res.data.accessToken, s.accessToken);
  assert.notEqual(res.data.refreshToken, s.refreshToken);
  await expect(401, refresh, undefined, ref(s));
});
scenario(refresh, "renew rotated cookie a second time", async () => {
  const s = session();
  const res = await expect(200, refresh, undefined, { cookie: "refresh_token=" + s.refreshToken });
  const next = await expect(200, refresh, undefined, ref(res.data));
  checkTokens(next, s.row);
});
scenario(refresh, "expires after seven days", async t => {
  clock(t);
  const s = session();
  t.mock.timers.tick(7 * 86400000);
  await expect("4xx", refresh, undefined, ref(s));
});
scenario(refresh, "renew after one-hour access expiry", async t => {
  clock(t);
  const s = session();
  t.mock.timers.tick(3601000);
  await expect("4xx", sign, profile, s.headers);
  const res = await expect(200, refresh, undefined, ref(s));
  await expect(200, sign, profile, bearer(res.data.accessToken));
});
scenario(logout, "missing refresh", async () => {
  const s = session();
  await expect(401, logout, undefined, s.headers);
  await expect(200, sign, profile, s.headers);
});
scenario(logout, "clears both cookies", async () => {
  const s = session();
  checkCleared(await expect(200, logout, undefined, {
    cookie: "access_token=" + s.accessToken + "; refresh_token=" + s.refreshToken,
  }));
});
scenario(logout, "retire old access", async () => {
  const s = session();
  await expect(200, logout, undefined, pair(s));
  await expect("4xx", sign, profile, s.headers);
});
scenario(logout, "retire old refresh", async () => {
  const s = session();
  await expect(200, logout, undefined, pair(s));
  await expect("4xx", refresh, undefined, ref(s));
});
scenario(logout, "another device stays signed in", async () => {
  const s = session();
  const other = session(s.row);
  await expect(200, logout, undefined, pair(s));
  await expect(200, sign, profile, other.headers);
});
for (const route of [logout, refresh]) {
  scenario(route, "revocation storage error must not report success", async () => {
    const s = session();
    state.writeFailure = true;
    const res = await http(route, undefined, pair(s));
    assert.ok(res.status >= 500, "cache write failed but response was " + res.status);
  });
}
scenario(all, "both access sessions end and cookies clear", async t => {
  clock(t);
  const s = session();
  const other = session(s.row);
  t.mock.timers.tick(1500);
  checkCleared(await expect(200, all, undefined, s.headers));
  await expect(401, sign, profile, s.headers);
  await expect(401, sign, profile, other.headers);
});
for (const route of [all, reset, change]) {
  scenario(route, "end previous refresh session along with access", async t => {
    clock(t);
    const s = session();
    t.mock.timers.tick(2000);
    if (route === reset) await expect(200, reset, { ...await issue(), newPassword }, key);
    else await expect(200, route, route === change ? changed : undefined, s.headers);
    await expect(401, sign, profile, s.headers);
    await expect("4xx", refresh, undefined, ref(s));
  });
}
scenario(all, "immediate new login issues usable credentials", async t => {
  clock(t);
  const s = session();
  await expect(200, all, undefined, s.headers);
  t.mock.timers.tick(100);
  const fresh = await expect(200, login, credentials);
  await expect(200, sign, profile, bearer(fresh.data.accessToken));
});


function picture() {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==", "base64");
  const form = new FormData();
  form.set("pp", new Blob([png], { type: "image/png" }), "photo.png");
  return { form, png };
}
scenario(upload, "missing photo is a client error", async () => {
  await expect("4xx", upload, {}, session().headers);
  assert.equal(state.uploads.length, 0);
});
scenario(upload, "multipart bytes and saved key match", async () => {
  const s = session();
  const { form, png } = picture();
  await expect(200, upload, form, s.headers);
  assert.equal(state.uploads.length, 1);
  assert.deepEqual(state.uploads[0].bytes, png);
  assert.equal(s.row.profilePicPath, "users/" + s.row._id + "/photo.png");
});
scenario(upload, "cloud failure keeps previous photo", async () => {
  const s = session(seed({ profilePicPath: "previous" }));
  state.cloudFailure = true;
  await expect(500, upload, picture().form, s.headers);
  assert.equal(s.row.profilePicPath, "previous");
});
scenario(upload, "temporary photo released after upload", async () => {
  await expect(200, upload, picture().form, session().headers);
  assert.equal(require("node:fs").readdirSync(temp).length, 0);
});
scenario(upload, "storage error details stay private", async () => {
  state.cloudFailure = true;
  const res = await expect(500, upload, picture().form, session().headers);
  assert.ok(!("stack" in res.data), "storage failure includes stack");
});
scenario(sign, "file metadata and account folder forwarded", async () => {
  const s = session();
  const res = await expect(200, sign, profile, s.headers);
  assert.equal(res.data.data, "https://storage.invalid/test");
  assert.deepEqual(state.signed, [{
    file: { originalname: profile.fileName, mimetype: profile.contentType },
    folder: "users/" + s.row._id,
  }]);
});
for (const field of ["fileName", "contentType"]) {
  scenario(sign, "missing " + field + " rejected before signing", async () => {
    const res = await http(sign, { ...profile, [field]: undefined }, session().headers);
    assert.equal(state.signed.length, 0, "incomplete metadata reached storage, HTTP " + res.status);
    assert.equal(res.status, 400);
  });
}
scenario(sign, "provider failure returns no link", async () => {
  state.cloudFailure = true;
  const res = await expect(500, sign, profile, session().headers);
  assert.ok(!res.data.data);
});
scenario(sign, "account no longer exists", async () => {
  const s = session();
  state.users.length = 0;
  await expect(404, sign, profile, s.headers);
});
scenario(sign, "session stops after account deactivation", async () => {
  const s = session();
  s.row.isDeleted = true;
  await expect("4xx", sign, profile, s.headers);
});
scenario(sign, "cookie authentication", async () => {
  const s = session();
  await expect(200, sign, profile, { cookie: "access_token=" + s.accessToken });
});
scenario(remove, "no current picture", async () => {
  await expect(404, remove, undefined, session().headers);
  assert.equal(state.removed.length, 0);
});
scenario(remove, "unlink uploaded photo only once", async () => {
  const s = session();
  await expect(200, upload, picture().form, s.headers);
  const previous = s.row.profilePicPath;
  await expect(200, remove, undefined, s.headers);
  assert.ok(!s.row.profilePicPath);
  await expect(404, remove, undefined, s.headers);
  assert.deepEqual(state.removed, [previous]);
});
scenario(remove, "storage failure leaves photo linked", async () => {
  state.cloudFailure = true;
  const s = session(seed({ profilePicPath: "old.png" }));
  await expect(500, remove, undefined, s.headers);
  assert.equal(s.row.profilePicPath, "old.png");
});
scenario(save, "authenticated user can store a device", async () => {
  const s = session();
  await expect(200, save, device, s.headers);
  assert.ok(s.row.FCMTokens.includes(device.fcmToken));
});
scenario(save, "session cookie associates token with user", async () => {
  const s = session();
  await expect(200, save, device, { cookie: "access_token=" + s.accessToken });
  assert.equal(s.row.FCMTokens.length, 1);
});
scenario(save, "missing authentication", async () => {
  await expect(401, save, device);
});
scenario(save, "missing device token", async () => {
  await expect(400, save, {}, session().headers);
});
scenario(save, "invalid token type", async () => {
  await expect(400, save, { fcmToken: 123 }, session().headers);
});
function message(row) {
  return { ...push, userId: String(row._id) };
}
function recipient() {
  return seed({ email: "recipient@example.test", FCMTokens: ["recipient-device"] });
}
scenario(notify, "deliver to selected account", async () => {
  const s = session();
  await expect(200, notify, message(recipient()), s.headers);
  assert.deepEqual(state.pushes, [{ token: "recipient-device", ...push }]);
});
scenario(notify, "requires sender identity", async () => {
  await expect("4xx", notify, message(recipient()));
  assert.equal(state.pushes.length, 0);
});
for (const field of ["title", "body", "userId"]) {
  scenario(notify, "missing " + field, async () => {
    const s = session();
    await expect(400, notify, { ...message(recipient()), [field]: undefined }, s.headers);
    assert.equal(state.pushes.length, 0);
  });
}
scenario(notify, "invalid recipient ID", async () => {
  await expect("4xx", notify, { ...push, userId: "invalid-id" }, session().headers);
});
scenario(notify, "unknown recipient", async () => {
  const id = new (require("mongoose").Types.ObjectId)();
  await expect("4xx", notify, { ...push, userId: String(id) }, session().headers);
});
scenario(notify, "recipient without devices", async () => {
  const s = session();
  await expect(400, notify, message(s.row), s.headers);
  assert.equal(state.pushes.length, 0);
});
scenario(notify, "messaging provider unavailable", async () => {
  state.pushFailure = true;
  await expect(500, notify, message(recipient()), session().headers);
});
test("Routing | every registered endpoint was exercised", {
  skip: process.execArgv.some(arg => /--test-(name|skip)-pattern/.test(arg)),
}, () => {
  const missing = [...new Set(routes())].filter(route => !visited.has(route));
  assert.deepEqual(missing, []);
});


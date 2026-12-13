const { test } = require("node:test");
const assert = require("node:assert/strict");
const argon2 = require("argon2");
const { state, jwt, email, password, registration, credentials, seed, session, otp, request, expectStatus } =
  require("./support/api.cjs");
const { decrypt } = require("../src/lib/utils/encryption/decryption.ts");

const health = "GET /health";
const register = "POST /api/auth/register";
const verify = "PATCH /api/auth/verify-account";
const enable = "PATCH /api/auth/enable-two-step-verification";
const legacyEnable = "PATCH /api/auth/enable-To-Step-Vefication";
const login = "POST /api/auth/login";
const confirmLogin = "POST /api/auth/verify-code-to-login";
const send = "POST /api/auth/send-otp";
const resend = "POST /api/auth/send-otp-verify";
const reset = "PATCH /api/auth/reset-password";
const google = "PATCH /api/auth/login-with-google";
const gmail = "POST /api/auth/gmail/login";
const refresh = "POST /api/auth/refresh-token";
const logout = "POST /api/auth/logout";
const logoutAll = "POST /api/auth/logout-from-all-device";
const change = "POST /api/auth/change-password";
const upload = "PATCH /api/user/upload-profile-pic";
const presign = "POST /api/user/get-presigned-url";
const remove = "DELETE /api/user/delete-profile-pic";
const save = "POST /api/user/save-token";
const notify = "POST /api/user/send-notification";

const key = { "idempotency-key": "request-one" };
const newPassword = "NextPass2!";
const changeBody = { currentPassword: password, newPassword, reNewPassword: newPassword };
const device = { fcmToken: "device-two" };
const profile = { fileName: "profile.png", contentType: "image/png" };
const notification = { title: "Hello", body: "Test message" };
const onlyEmail = { email };
const unknownCode = { email, code: "000000" };
const bearer = accessToken => ({ authorization: "Bearer " + accessToken });
const refreshHeader = refreshToken => ({ reftoken: refreshToken });
const both = s => ({ ...s.headers, ...refreshHeader(s.refreshToken) });
const twoStep = { twoStepVerfication: true };
const unverified = { isVerified: false };
function checkTokens(res, row) {
  const { verify } = require("jsonwebtoken");
  const cookies = res.headers.getSetCookie();
  assert.equal(cookies.length, 2);
  for (const [field, name, secret, seconds] of [
    ["accessToken", "access_token", jwt.userAccessSecret, 3600],
    ["refreshToken", "refresh_token", jwt.userRefreshSecret, 604800],
  ]) {
    const token = res.data[field];
    const payload = verify(token, secret);
    assert.equal(payload.sub, String(row._id));
    assert.equal(payload.exp - payload.iat, seconds);
    assert.ok(cookies.some(c => c.startsWith(name + "=" + token + ";") && c.includes("HttpOnly")));
  }
  assert.ok(!("user" in res.data));
}
function checkDenied(res) {
  assert.ok(res.status >= 400 && res.status < 500, "expected 4xx, received " + res.status);
  assert.ok(!res.data.accessToken && !res.data.refreshToken);
  assert.equal(res.headers.getSetCookie().length, 0);
}
function checkCleared(res) {
  const cookies = res.headers.getSetCookie();
  for (const name of ["access_token", "refresh_token"]) {
    assert.ok(cookies.some(cookie => cookie.startsWith(name + "=;") && cookie.includes("1970")));
  }
}
async function issue(route = send) {
  await expectStatus(200, route, onlyEmail);
  return { email, code: otp() };
}

test(health + " reports OK and generates a correlation ID", async () => {
  const res = await expectStatus(200, health);
  assert.equal(res.data.status, "ok");
  assert.match(res.headers.get("x-correlation-id"), /^[a-f0-9-]{36}$/);
});
test(health + " preserves client correlation ID", async () => {
  const res = await expectStatus(200, health, undefined, { "x-correlation-id": "test-one" });
  assert.equal(res.headers.get("x-correlation-id"), "test-one");
});
test("routing: missing route returns JSON 404", async () => {
  await expectStatus(404, "GET /api/unknown");
});
test("routing: wrong login verb cannot start a session", async () => {
  await expectStatus(404, "GET /api/auth/login");
});

for (const [name, fields] of [
  ["missing first name", { firstName: undefined }],
  ["short surname after trimming", { lastName: " Li " }],
  ["overlong name", { firstName: "A".repeat(21) }],
  ["invalid email", { email: "ada@" }],
  ["missing uppercase", { password: "testcase1!" }],
  ["missing digit", { password: "TestCase!" }],
  ["missing special character", { password: "TestCase1" }],
  ["too short", { password: "Ab1!" }],
  ["too long", { password: "Ab1!" + "x".repeat(17) }],
  ["invalid phone", { phone: "1234" }],
  ["invalid date", { dop: "not-a-date" }],
  ["unknown gender", { gender: 7 }],
]) {
  test(register + " rejects " + name, async () => {
    await expectStatus(400, register, { ...registration, ...fields });
    assert.equal(state.users.length + state.mail.length, 0);
  });
}
test(register + " normalizes, hashes, encrypts and mails the new account", async () => {
  const phone = "01012345678";
  const res = await expectStatus(201, register, {
    ...registration, email: " ADA@example.test ", firstName: " Ada ", phone,
    dop: "2000-02-14", role: 1, isVerified: true,
  });
  assert.ok(!("user" in res.data));
  assert.equal(state.users.length, 1);
  const row = state.users[0];
  assert.equal(row.email, email);
  assert.equal(row.firstName, "Ada");
  assert.ok(row.dop instanceof Date);
  assert.equal(row.role, 0);
  assert.equal(row.isVerified, false);
  assert.equal(decrypt(row.phone), phone);
  assert.ok(await argon2.verify(row.password, password));
  assert.equal(state.mail.length, 1);
  assert.equal(state.mail[0].to, email);
  assert.match(otp(), /^\d{6}$/);
});
test(register + " duplicate email does not create or notify a second account", async () => {
  seed();
  await expectStatus(409, register, { ...registration, email: email.toUpperCase() });
  assert.equal(state.users.length, 1);
  assert.equal(state.mail.length, 0);
});
test(verify + " registration to verification to first login", async () => {
  await expectStatus(201, register, registration);
  await expectStatus(403, login, credentials);
  const res = await expectStatus(200, verify, { email, code: otp() });
  assert.ok(!("user" in res.data));
  assert.equal(state.users[0].isVerified, true);
  checkTokens(await expectStatus(200, login, credentials), state.users[0]);
});
for (const [route, options, name] of [
  [verify, unverified, "already verified"],
  [enable, {}, "already enabled"],
  [legacyEnable, {}, "already enabled"],
  [confirmLogin, twoStep, "two-step login disabled"],
]) {
  test(route + " rejects a non-numeric code", async () => {
    await expectStatus(400, route, { email, code: "abcdef" });
  });
  test(route + " rejects unknown account", async () => {
    await expectStatus(404, route, unknownCode);
  });
  test(route + " missing or expired code", async () => {
    seed(options);
    await expectStatus(404, route, unknownCode);
  });
  test(route + " rejects " + name, async () => {
    seed(route === verify || route === confirmLogin ? {} : twoStep);
    await expectStatus(400, route, unknownCode);
  });
}
test(verify + " wrong code leaves the original code usable", async () => {
  const row = seed(unverified);
  const valid = await issue(resend);
  await expectStatus(400, verify, unknownCode);
  assert.equal(row.isVerified, false);
  await expectStatus(200, verify, valid);
  assert.equal(row.isVerified, true);
});
test(verify + " rejects a code after five simulated minutes", async () => {
  const row = seed(unverified);
  const valid = await issue(resend);
  state.clock += 300;
  await expectStatus(404, verify, valid);
  assert.equal(row.isVerified, false);
});
for (const route of [send, resend]) {
  test(route + " malformed email", async () => {
    await expectStatus(400, route, { email: "bad" });
  });
  test(route + " unknown email sends nothing", async () => {
    await expectStatus(404, route, onlyEmail);
    assert.equal(state.mail.length, 0);
  });
  test(route + " incorrect account status sends nothing", async () => {
    seed(route === send ? unverified : {});
    await expectStatus(route === send ? 403 : 400, route, onlyEmail);
    assert.equal(state.mail.length, 0);
  });
  test(route + " sends once and stores a five-minute hash", async () => {
    seed(route === send ? {} : unverified);
    const { code } = await issue(route);
    assert.equal(state.mail.length, 1);
    assert.equal(state.mail[0].to, email);
    const items = [...state.cache.values()];
    assert.equal(items.length, 1);
    assert.equal(items[0].until, 300);
    assert.ok(await argon2.verify(items[0].value, code));
  });
}
test(resend + " replacement code supersedes previous email", async t => {
  const random = t.mock.method(require("node:crypto"), "randomInt", () => 125678);
  seed(unverified);
  const first = await issue(resend);
  random.mock.mockImplementation(() => 245678);
  const replacement = await issue(resend);
  await expectStatus(400, verify, first);
  await expectStatus(200, verify, replacement);
});
for (const route of [enable, legacyEnable]) {
  test(route + " enables two-step verification and consumes code", async () => {
    const row = seed();
    const response = await expectStatus(200, route, await issue());
    assert.equal(row.twoStepVerfication, true);
    assert.ok(!("user" in response.data));
    assert.equal(state.cache.size, 0);
  });
  test(route + " unverified user stays disabled", async () => {
    const row = seed(unverified);
    await expectStatus(403, route, unknownCode);
    assert.equal(row.twoStepVerfication, false);
  });
}


for (const [name, data, expected, options] of [
  ["missing email", { email: undefined }, 400, {}],
  ["invalid password format", { password: "short" }, 400, {}],
  ["missing device token", { fcmToken: undefined }, 400, {}],
  ["blank device token", { fcmToken: "  " }, 400, {}],
  ["unknown address", {}, 404, null],
  ["unverified account", {}, 403, unverified],
  ["incorrect password", { password: newPassword }, 403, {}],
]) {
  test(login + " rejects " + name, async () => {
    const row = options && seed(options);
    checkDenied(await expectStatus(expected, login, { ...credentials, ...data }));
    if (row) assert.equal(row.FCMTokens.length, 0);
  });
}
test(login + " returns a matching session and saves one device", async () => {
  const row = seed();
  checkTokens(await expectStatus(200, login, credentials), row);
  checkTokens(await expectStatus(200, login, credentials), row);
  assert.deepEqual([...row.FCMTokens], [credentials.fcmToken]);
});
test(login + " respects a temporary lock until its simulated expiry", async () => {
  seed();
  const wrong = { ...credentials, password: newPassword };
  for (let i = 0; i < 5; i++) await expectStatus(403, login, wrong);
  checkDenied(await expectStatus(429, login, credentials));
  state.clock += 180;
  await expectStatus(200, login, credentials);
});
test(login + " success clears a previous failed attempt", async () => {
  seed();
  await expectStatus(403, login, { ...credentials, password: newPassword });
  await expectStatus(200, login, credentials);
  assert.equal(state.cache.size, 0);
});
test(login + " deleted account cannot open a session", async () => {
  seed({ isDeleted: true });
  checkDenied(await request(login, credentials));
});
test(login + " second step defers cookies and device registration", async () => {
  const row = seed(twoStep);
  const res = await expectStatus(200, login, credentials);
  assert.ok(!res.data.accessToken && !res.data.refreshToken);
  assert.equal(res.headers.getSetCookie().length, 0);
  assert.equal(row.FCMTokens.length, 0);
  assert.equal(state.mail[0].to, email);
});
async function twoStepLogin() {
  const row = seed(twoStep);
  await expectStatus(200, login, credentials);
  const code = { email, code: otp() };
  const response = await expectStatus(200, confirmLogin, code);
  return { row, code, response };
}
test(confirmLogin + " finishes login and consumes code exactly once", async () => {
  const { row, code, response } = await twoStepLogin();
  checkTokens(response, row);
  checkDenied(await expectStatus(404, confirmLogin, code));
});
test(confirmLogin + " remembers the device after successful second step", async () => {
  const { row } = await twoStepLogin();
  assert.ok(row.FCMTokens.includes(credentials.fcmToken), "login device was not saved");
});
test(confirmLogin + " wrong code leaves session pending", async () => {
  seed(twoStep);
  await expectStatus(200, login, credentials);
  checkDenied(await expectStatus(400, confirmLogin, unknownCode));
  await expectStatus(200, confirmLogin, { email, code: otp() });
});

for (const route of [google, gmail]) {
  const ticket = { idToken: "test-ticket" };
  test(route + " creates and reuses a Google account", async () => {
    const first = await expectStatus(200, route, ticket);
    const row = state.users[0];
    assert.equal(row.isVerified, true);
    assert.equal(row.provider, 1);
    assert.equal(row.email, email);
    checkTokens(first, row);
    await expectStatus(200, route, ticket);
    assert.equal(state.users.length, 1);
  });
  test(route + " empty ticket", async () => {
    await expectStatus(400, route, { idToken: "  " });
  });
  test(route + " provider rejection", async () => {
    checkDenied(await expectStatus(403, route, { idToken: "rejected-by-stub" }));
    assert.equal(state.users.length, 0);
  });
  test(route + " provider missing email", async () => {
    state.google = {};
    checkDenied(await expectStatus(403, route, ticket));
  });
  test(route + " refuses deleted account", async () => {
    seed({ isDeleted: true });
    checkDenied(await expectStatus(404, route, ticket));
  });
}
test(google + " valid short provider name is handled without a server error", async () => {
  state.google = { email, name: "Li Wu" };
  const res = await request(google, { idToken: "test-ticket" });
  assert.ok(res.status < 500, "short name caused HTTP " + res.status);
});
test(login + " Google-only user gets a client error on password login", async () => {
  await expectStatus(200, google, { idToken: "test-ticket" });
  checkDenied(await request(login, credentials));
});

test(reset + " missing idempotency key", async () => {
  await expectStatus(400, reset, { ...unknownCode, newPassword });
});
test(reset + " invalid new password", async () => {
  await expectStatus(400, reset, { ...unknownCode, newPassword: "abc" }, key);
});
test(reset + " unknown email", async () => {
  await expectStatus(404, reset, { ...unknownCode, newPassword }, key);
});
test(reset + " unverified user", async () => {
  seed(unverified);
  await expectStatus(403, reset, { ...unknownCode, newPassword }, key);
});
test(reset + " invalid OTP does not change password or consume retry key", async () => {
  const row = seed();
  const original = row.password;
  const valid = await issue();
  await expectStatus(400, reset, { ...unknownCode, newPassword }, key);
  assert.equal(row.password, original);
  await expectStatus(200, reset, { ...valid, newPassword }, key);
});
test(reset + " current password cannot be reused", async () => {
  seed();
  await expectStatus(400, reset, { ...await issue(), newPassword: password }, key);
});
test(reset + " stores hash, consumes code and marks duplicate key", async () => {
  const row = seed();
  const body = { ...await issue(), newPassword };
  const first = await expectStatus(200, reset, body, key);
  assert.equal(first.headers.get("x-cache"), "MISS");
  assert.ok(await argon2.verify(row.password, newPassword));
  assert.ok(row.changeCredentialTime instanceof Date);
  const second = await expectStatus(409, reset, body, key);
  assert.equal(second.headers.get("x-cache"), "HIT");
  await expectStatus(404, reset, body, { "idempotency-key": "next" });
  await expectStatus(403, login, credentials);
  await expectStatus(200, login, { ...credentials, password: newPassword });
});

for (const route of [logout, logoutAll, change, upload, presign, remove, save, notify]) {
  test(route + " requires authentication", async () => {
    checkDenied(await expectStatus(401, route));
  });
}
test(change + " wrong current password leaves original hash intact", async () => {
  const s = session();
  const hash = s.row.password;
  await expectStatus(400, change, { ...changeBody, currentPassword: "WrongPass3!" }, s.headers);
  assert.equal(s.row.password, hash);
});
test(change + " confirmation mismatch", async () => {
  const s = session();
  await expectStatus(400, change, { ...changeBody, reNewPassword: password }, s.headers);
  assert.ok(!s.row.changeCredentialTime);
});
test(change + " saves new hash and rejects the previous password", async () => {
  const s = session();
  await expectStatus(200, change, changeBody, s.headers);
  assert.ok(await argon2.verify(s.row.password, newPassword));
  await expectStatus(403, login, credentials);
  await expectStatus(200, login, { ...credentials, password: newPassword });
});
test(change + " applies the same no-reuse rule as reset", async () => {
  const s = session();
  checkDenied(await request(change, {
    currentPassword: password, newPassword: password, reNewPassword: password,
  }, s.headers));
});

test(refresh + " requires token", async () => {
  checkDenied(await expectStatus(401, refresh));
});
for (const [kind, opts] of [["deleted", { isDeleted: true }], ["unverified", unverified]]) {
  test(refresh + " refuses " + kind + " account", async () => {
    const s = session(seed(opts));
    checkDenied(await expectStatus(404, refresh, undefined, refreshHeader(s.refreshToken)));
  });
}
test(refresh + " rotates via header and retires original token", async () => {
  const s = session();
  const headers = refreshHeader(s.refreshToken);
  const res = await expectStatus(200, refresh, undefined, headers);
  checkTokens(res, s.row);
  assert.notEqual(res.data.refreshToken, s.refreshToken);
  assert.notEqual(res.data.accessToken, s.accessToken);
  checkDenied(await expectStatus(401, refresh, undefined, headers));
});
test(refresh + " accepts a session cookie", async () => {
  const s = session();
  const res = await expectStatus(200, refresh, undefined, { cookie: "refresh_token=" + s.refreshToken });
  checkTokens(res, s.row);
});
test(logout + " missing refresh leaves current session active", async () => {
  const s = session();
  await expectStatus(401, logout, undefined, s.headers);
  await expectStatus(200, save, device, s.headers);
});
test(logout + " clears cookies and retires both session tokens", async () => {
  const s = session();
  const res = await expectStatus(200, logout, undefined, {
    cookie: "access_token=" + s.accessToken + "; refresh_token=" + s.refreshToken,
  });
  checkCleared(res);
  checkDenied(await expectStatus(401, save, device, s.headers));
  checkDenied(await expectStatus(401, refresh, undefined, refreshHeader(s.refreshToken)));
});
test(logout + " preserves another device session", async () => {
  const s = session();
  const other = session(s.row);
  await expectStatus(200, logout, undefined, both(s));
  await expectStatus(200, save, device, other.headers);
});
test(logoutAll + " clears cookies and blocks existing access on both devices", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1800000000500 });
  const s = session();
  const other = session(s.row);
  t.mock.timers.tick(1500);
  checkCleared(await expectStatus(200, logoutAll, undefined, s.headers));
  checkDenied(await expectStatus(401, save, device, s.headers));
  checkDenied(await expectStatus(401, save, device, other.headers));
});

// A frozen clock keeps lifecycle checks independent of machine speed and second boundaries.
for (const route of [logoutAll, change, reset]) {
  test(route + " previous refresh session ends with credentials", async t => {
    t.mock.timers.enable({ apis: ["Date"], now: 1800000000500 });
    const s = session();
    t.mock.timers.tick(2000);
    if (route === reset) await expectStatus(200, reset, { ...await issue(), newPassword }, key);
    else await expectStatus(200, route, route === change ? changeBody : undefined, s.headers);
    checkDenied(await expectStatus(401, save, device, s.headers));
    checkDenied(await request(refresh, undefined, refreshHeader(s.refreshToken)));
  });
}
test(logoutAll + " fresh login in the same second produces usable access", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1800000000500 });
  const s = session();
  await expectStatus(200, logoutAll, undefined, s.headers);
  t.mock.timers.tick(100);
  const fresh = await expectStatus(200, login, credentials);
  await expectStatus(200, save, device, bearer(fresh.data.accessToken));
});


function fileBody() {
  const form = new FormData();
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==", "base64");
  form.set("pp", new Blob([png], { type: "image/png" }), "photo.png");
  return { form, png };
}
test(upload + " file required", async () => {
  const s = session();
  await expectStatus(400, upload, {}, s.headers);
  assert.equal(state.uploads.length, 0);
});
test(upload + " multipart bytes reach storage and profile is linked", async () => {
  const s = session();
  const { form, png } = fileBody();
  await expectStatus(200, upload, form, s.headers);
  assert.equal(state.uploads.length, 1);
  assert.deepEqual(state.uploads[0].bytes, png);
  assert.equal(s.row.profilePicPath, "users/" + s.row._id + "/photo.png");
});
test(upload + " storage error preserves previous profile", async () => {
  const s = session(seed({ profilePicPath: "previous" }));
  state.cloudFailure = true;
  const res = await expectStatus(500, upload, fileBody().form, s.headers);
  assert.equal(s.row.profilePicPath, "previous");
  assert.doesNotMatch(res.data.message, /test cloud failure/);
});
test(upload + " completed upload releases local temporary file", async () => {
  const s = session();
  await expectStatus(200, upload, fileBody().form, s.headers);
  assert.equal(require("node:fs").readdirSync(require("node:os").tmpdir()).length, 0);
});
test(presign + " forwards file metadata in the current account folder", async () => {
  const s = session();
  const res = await expectStatus(200, presign, profile, s.headers);
  assert.equal(res.data.data, "https://storage.invalid/test");
  assert.deepEqual(state.signed, [{
    file: { originalname: "profile.png", mimetype: "image/png" },
    folder: "users/" + s.row._id,
  }]);
});
for (const field of ["contentType", "fileName"]) {
  test(presign + " rejects blank " + field, async () => {
    await expectStatus(400, presign, { ...profile, [field]: "  " }, session().headers);
    assert.equal(state.signed.length, 0);
  });
}
test(presign + " provider failure does not return a link", async () => {
  state.cloudFailure = true;
  const res = await expectStatus(500, presign, profile, session().headers);
  assert.ok(!res.data.data);
});
test(remove + " missing picture", async () => {
  await expectStatus(404, remove, undefined, session().headers);
  assert.equal(state.deletions.length, 0);
});
test(remove + " deleting uploaded photo unlinks it only once", async () => {
  const s = session();
  await expectStatus(200, upload, fileBody().form, s.headers);
  const file = s.row.profilePicPath;
  await expectStatus(200, remove, undefined, s.headers);
  assert.ok(!s.row.profilePicPath);
  await expectStatus(404, remove, undefined, s.headers);
  assert.deepEqual(state.deletions, [file]);
});
test(remove + " storage failure leaves photo linked", async () => {
  const s = session(seed({ profilePicPath: "old.png" }));
  state.cloudFailure = true;
  await expectStatus(500, remove, undefined, s.headers);
  assert.equal(s.row.profilePicPath, "old.png");
});
for (const [label, value] of [["empty", ""], ["whitespace", "   "], ["missing", undefined], ["number", 42]]) {
  test(save + " rejects " + label + " device token", async () => {
    const s = session();
    await expectStatus(400, save, { fcmToken: value }, s.headers);
    assert.equal(s.row.FCMTokens.length, 0);
  });
}
test(save + " deduplicates repeated token but keeps a second device", async () => {
  const s = session();
  await expectStatus(200, save, device, s.headers);
  await expectStatus(200, save, device, s.headers);
  await expectStatus(200, save, { fcmToken: "another" }, s.headers);
  assert.deepEqual([...s.row.FCMTokens], ["device-two", "another"]);
});
test(save + " resolves user from session cookie", async () => {
  const s = session();
  await expectStatus(200, save, device, { cookie: "access_token=" + s.accessToken });
  assert.equal(s.row.FCMTokens[0], device.fcmToken);
});
test(save + " missing user after session creation", async () => {
  const s = session();
  state.users.length = 0;
  await expectStatus(404, save, device, s.headers);
});
test(save + " deleted account no longer updates its profile", async () => {
  const s = session();
  s.row.isDeleted = true;
  checkDenied(await request(save, device, s.headers));
});
for (const [field, value] of [["userId", "bad"], ["title", "  "], ["body", ""]]) {
  test(notify + " rejects invalid " + field, async () => {
    const s = session();
    await expectStatus(400, notify, {
      ...notification, userId: String(s.row._id), [field]: value,
    }, s.headers);
    assert.equal(state.pushes.length, 0);
  });
}
test(notify + " routes to selected recipient", async () => {
  const s = session();
  const recipient = seed({ email: "recipient@example.test", FCMTokens: ["recipient-device"] });
  await expectStatus(200, notify, { ...notification, userId: String(recipient._id) }, s.headers);
  assert.deepEqual(state.pushes, [{ token: "recipient-device", ...notification }]);
});
test(notify + " missing recipient returns a client error", async () => {
  const s = session();
  const id = new (require("mongoose").Types.ObjectId)();
  const res = await request(notify, { ...notification, userId: String(id) }, s.headers);
  assert.equal(state.pushes.length, 0);
  checkDenied(res);
});
test(notify + " no registered device", async () => {
  const s = session();
  await expectStatus(400, notify, { ...notification, userId: String(s.row._id) }, s.headers);
  assert.equal(state.pushes.length, 0);
});
test(notify + " provider failure reports failure without provider details", async () => {
  const s = session(seed({ FCMTokens: ["device-one"] }));
  state.pushFailure = true;
  const res = await expectStatus(500, notify, { ...notification, userId: String(s.row._id) }, s.headers);
  assert.doesNotMatch(res.data.message, /test notification failure/);
});
test(send + " unavailable cache cannot produce a successful OTP response", async () => {
  seed();
  state.redisWriteFailure = true;
  const res = await request(send, onlyEmail);
  assert.ok(res.status >= 500, "OTP storage failed but response was " + res.status);
  assert.equal(state.mail.length, 0);
});
test(logout + " reports failure if revocation cannot be stored", async () => {
  const s = session();
  state.redisWriteFailure = true;
  const res = await request(logout, undefined, both(s));
  assert.ok(res.status >= 500, "revocation failed but response was " + res.status);
});
test(send + " response waits for mail transport acceptance", async () => {
  seed();
  let release;
  state.pendingMail = new Promise(resolve => { release = resolve; });
  // Avoid hanging if the application starts awaiting the send operation.
  const timer = setTimeout(release, 750);
  try {
    await expectStatus(200, send, onlyEmail);
    assert.equal(state.mail.length, 1);
    assert.ok(state.mailCompleted, "success returned before mail transport completed");
  } finally {
    clearTimeout(timer);
    release();
  }
});


test(refresh + " a rotated token can renew the session again", async () => {
  const s = session();
  const one = await expectStatus(200, refresh, undefined, refreshHeader(s.refreshToken));
  const two = await expectStatus(200, refresh, undefined, refreshHeader(one.data.refreshToken));
  checkTokens(two, s.row);
  await expectStatus(200, save, device, bearer(two.data.accessToken));
});
test(refresh + " expires after seven days", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1800000000500 });
  const s = session();
  t.mock.timers.tick(7 * 86400000);
  checkDenied(await request(refresh, undefined, refreshHeader(s.refreshToken)));
});
test(refresh + " renews an expired one-hour access session", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1800000000500 });
  const s = session();
  t.mock.timers.tick(3601000);
  checkDenied(await request(save, device, s.headers));
  const renewed = await expectStatus(200, refresh, undefined, refreshHeader(s.refreshToken));
  await expectStatus(200, save, device, bearer(renewed.data.accessToken));
});
test(refresh + " client gets an error when rotation cannot be recorded", async () => {
  const s = session();
  state.redisWriteFailure = true;
  const res = await request(refresh, undefined, refreshHeader(s.refreshToken));
  assert.ok(res.status >= 500, "rotation failed but response was " + res.status);
});
test(gmail + " valid short provider name is handled without a server error", async () => {
  state.google = { email, name: "Li Wu" };
  const res = await request(gmail, { idToken: "test-ticket" });
  assert.ok(res.status < 500, "short name caused HTTP " + res.status);
});
test(change + " later login produces a usable session", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1800000000500 });
  const s = session();
  await expectStatus(200, change, changeBody, s.headers);
  t.mock.timers.tick(1500);
  const fresh = await expectStatus(200, login, { ...credentials, password: newPassword });
  await expectStatus(200, save, device, bearer(fresh.data.accessToken));
});
test("routing: every registered HTTP method and path had a successful response", {
  skip: process.execArgv.some(arg => arg.startsWith("--test-name-pattern") || arg.startsWith("--test-skip-pattern")),
}, require("./support/api.cjs").checkCoverage);


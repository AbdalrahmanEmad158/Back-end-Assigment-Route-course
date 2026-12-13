const { test } = require("node:test");
const assert = require("node:assert/strict");
require("reflect-metadata");

// Use isolated settings for token helpers. No external services are started.
for (const name of [
  "MONGODB_URL", "ATLAS_USER", "ATLAS_PASSWORD", "ATLAS_DB_URL", "MAIL_USER", "MAIL_PASSWORD",
  "JWT_USER_ACCESS_SECRET", "JWT_ADMIN_ACCESS_SECRET", "JWT_USER_REFRESH_SECRET", "JWT_ADMIN_REFRESH_SECRET",
  "GOOGLE_WEB_OAUTH_CLIENT_ID", "MAILJET_API_KEY", "MAILJET_SECRET_KEY", "MAILJET_FROM_EMAIL",
  "MAILJET_FROM_NAME", "ENCRYPTION_KEY",
  ...["", "3", "4", "5"].flatMap(suffix =>
    ["S3_REGION", "S3_BUCKET_NAME", "S3_ACCESS_KEY", "S3_SECRET_KEY"].map(key => key + suffix)),
]) process.env[name] = "test-only-" + name;
process.env.REDIS_CLOUDE_UPSTACH_URL = "";

const { AuthController } = require("../src/app/auth/controller/auth.controller.ts");
const { userModel } = require("../src/app/user/model/user.model.ts");
const { registerSchema, verifyAccountSchema } = require("../src/app/auth/validation/auth.validation.ts");
const { globalErrorHandler } = require("../src/lib/error/error.handler.ts");
const { requireUser } = require("../src/lib/auth/requireUser.ts");
const { generateAuthTokens, verifyToken } = require("../src/app/auth/utils/token.ts");
const { logger } = require("../src/pkg/logger/logger.ts");

const signup = { firstName: "Ada", lastName: "Smith", email: "Ada@example.com", password: "Example1!" };
const user = new userModel({ ...signup, phone: "private", FCMTokens: ["secret"] });
const otp = { email: signup.email, code: "123456" };

function response() {
  return {
    status(code) { this.code = code; return this; },
    json(data) { this.data = data; },
  };
}

for (const [method, body, status] of [
  ["register", signup, 201], ["verifyAccount", otp, 200], ["enableTwoStepVerification", otp, 200],
]) {
  test(method + " omits the service result", async () => {
    let dto;
    const controller = new AuthController({ [method]: async input => { dto = input; return user; } });
    const res = response();
    await controller[method]({ body }, res, assert.ifError);
    assert.equal(dto.email, "ada@example.com");
    assert.equal(res.code, status);
    assert.ok(res.data.message);
    assert.ok(Object.keys(res.data).every(key => ["success", "message"].includes(key)));
  });
}

test("user JSON only includes public profile fields", () => {
  const profile = JSON.parse(JSON.stringify(user));
  assert.deepEqual(Object.keys(profile).sort(), ["firstName", "fullName", "id", "lastName"]);
  assert.equal(user.password, signup.password);
});

test("Zod and Mongoose agree on trimmed name length limits", async () => {
  for (const field of ["firstName", "lastName"]) {
    for (const [length, valid] of [[2, false], [3, true], [20, true], [21, false]]) {
      const data = { ...signup, [field]: " " + "a".repeat(length) + " " };
      assert.equal(registerSchema.safeParse(data).success, valid);
      const validation = new userModel(data).validate();
      if (valid) await validation;
      else await assert.rejects(validation, error => Boolean(error.errors[field]));
    }
  }
  assert.equal(verifyAccountSchema.safeParse({ ...otp, code: "abcdef" }).success, false);
});

test("authenticated requests use a real user document", () => {
  assert.equal(requireUser({ user }), user);
  assert.throws(() => requireUser({}), { statusCode: 401 });
});

test("signed tokens preserve user identity and omit credentials", () => {
  const { accessToken, refreshToken } = generateAuthTokens(user);
  for (const [token, secret] of [
    [accessToken, process.env.JWT_USER_ACCESS_SECRET],
    [refreshToken, process.env.JWT_USER_REFRESH_SECRET],
  ]) {
    const data = verifyToken(token, secret);
    assert.equal(data.sub, user._id.toString());
    assert.equal(data.id, data.sub);
    assert.equal("password" in require("jsonwebtoken").decode(token), false);
  }
});

test("unexpected errors keep internal details out of responses and logs", t => {
  const log = t.mock.method(logger, "error", () => {});
  const res = response();
  globalErrorHandler(new Error("private-value"), {}, res, assert.fail);
  assert.equal(res.code, 500);
  assert.equal(res.data.success, false);
  assert.equal("stack" in res.data, false);
  assert.doesNotMatch(JSON.stringify([res.data, log.mock.calls[0].arguments]), /private-value/);
});

test("logout and token checks use the same Redis keys", async t => {
  const { redisClient } = require("../src/lib/cacheRedis/redisClient.ts");
  const { AuthService } = require("../src/app/auth/service/auth.service.ts");
  const { decodeToken } = require("../src/app/auth/utils/token.ts");
  const { TokenType } = require("../src/lib/enums/tokenType.enum.ts");
  const cache = new Map();
  t.mock.method(redisClient, "set", async (key, value) => { cache.set(key, value); return "OK"; });
  t.mock.method(redisClient, "get", async key => cache.get(key) ?? null);
  const { accessToken, refreshToken } = generateAuthTokens(user);
  const access = await decodeToken(accessToken, TokenType.ACCESS_TOKEN);
  const refresh = await decodeToken(refreshToken, TokenType.REFRESH_TOKEN);
  await new AuthService({}, {}, {}).logout({
    accessTokenData: access.data, refreshTokenData: refresh.data,
  });
  await assert.rejects(decodeToken(accessToken, TokenType.ACCESS_TOKEN), { statusCode: 401 });
  await assert.rejects(decodeToken(refreshToken, TokenType.REFRESH_TOKEN), { statusCode: 401 });
});

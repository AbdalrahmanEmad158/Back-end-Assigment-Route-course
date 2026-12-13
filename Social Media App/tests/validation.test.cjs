const { test } = require("node:test");
const assert = require("node:assert/strict");
const { z } = require("zod");
const { validate, default: validateBody } = require("../src/lib/validation/validation.ts");
const { registerSchema, loginSchema } = require("../src/app/auth/validation/auth.validation.ts");

const schemas = {
  body: z.object({ name: z.string().trim() }),
  params: z.object({ id: z.coerce.number().int() }),
  query: z.object({ page: z.coerce.number().int().default(1) }),
};

test("validate returns only selected sections and applies defaults and transformations", () => {
  const req = { body: { name: " Ada ", extra: true }, params: { id: "3" }, query: {} };
  assert.deepEqual(validate(schemas, req), {
    body: { name: "Ada" }, params: { id: 3 }, query: { page: 1 },
  });
  assert.deepEqual(validate({ params: schemas.params }, req), { params: { id: 3 } });
  assert.deepEqual(validate({ query: schemas.query }, req), { query: { page: 1 } });
});

test("middleware keeps the Express 5 query getter intact", () => {
  const req = {
    body: { name: " Ada " },
    params: { id: "3" },
    get query() { return { page: "2" }; },
  };
  const res = { locals: {} };
  const calls = [];
  validate(schemas)(req, res, error => calls.push(error));
  assert.deepEqual(calls, [undefined]);
  assert.deepEqual(req.body, { name: "Ada" });
  assert.deepEqual(req.params, { id: 3 });
  assert.deepEqual(req.query, { page: "2" });
  assert.deepEqual(res.locals.query, { page: 2 });
});

test("middleware reports all invalid sections together with status 400", () => {
  const req = { body: {}, params: { id: "bad" }, query: { page: "bad" } };
  const calls = [];
  validate(schemas)(req, { locals: {} }, error => calls.push(error));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].statusCode, 400);
  for (const field of ["body.name", "params.id", "query.page"]) {
    assert.ok(calls[0].message.includes(field));
  }
});

test("auth DTOs contain parsed values and exclude unrecognized fields", () => {
  const input = {
    firstName: " Ada ", lastName: "Smith", email: "ADA@example.com",
    password: "Example1!", dop: "2000-01-01", role: "admin",
  };
  const { body } = validate({ body: registerSchema }, { body: input });
  assert.equal(body.email, "ada@example.com");
  assert.equal(body.firstName, "Ada");
  assert.ok(body.dop instanceof Date);
  assert.equal("role" in body, false);
  assert.throws(() => validate({ body: loginSchema }, { body: input }), { statusCode: 400 });
  assert.deepEqual(validateBody(schemas.body, { name: " Ada " }), { name: "Ada" });
});

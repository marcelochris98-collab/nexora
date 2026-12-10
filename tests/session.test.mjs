import assert from "node:assert/strict";
import test from "node:test";
import { loginSchema } from "../src/modules/identity/schemas/registration.ts";

test("normalizes login email and leaves the password untouched", () => {
  assert.deepEqual(
    loginSchema.parse({ email: " Test@Example.test ", password: " password " }),
    { email: "test@example.test", password: " password " },
  );
});

test("rejects absent credentials and strips a redirect supplied by the caller", () => {
  assert.equal(
    loginSchema.safeParse({ email: "invalid", password: "" }).success,
    false,
  );
  assert.equal(
    "next" in
      loginSchema.parse({
        email: "test@example.test",
        password: "valid",
        next: "https://example.test",
      }),
    false,
  );
});

import assert from "node:assert/strict";
import test from "node:test";
import { completeRecoverySchema } from "../src/modules/identity/schemas/registration.ts";

const input = {
  tokenHash: "a".repeat(64),
  password: "test-password-42",
  confirmPassword: "test-password-42",
};

test("requires a recovery token and two matching new passwords", () => {
  assert.equal(completeRecoverySchema.safeParse(input).success, true);
  for (const change of [
    { tokenHash: "" },
    { tokenHash: "a/b" },
    { tokenHash: "a".repeat(129) },
    { confirmPassword: "different" },
  ]) {
    assert.equal(
      completeRecoverySchema.safeParse({ ...input, ...change }).success,
      false,
    );
  }
});

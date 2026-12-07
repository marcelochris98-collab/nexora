import assert from "node:assert/strict";
import test from "node:test";
import {
  registrationSchema,
  verificationSchema,
} from "../src/modules/identity/schemas/registration.ts";

const validRegistration = {
  firstName: "  Test  ",
  lastName: "Démo",
  email: "Nexora.Test@Example.test",
  password: "local-password-42",
  confirmPassword: "local-password-42",
  roles: ["CANDIDATE", "PROVIDER", "CLIENT"],
  acceptTerms: true,
};

test("normalizes registration details and accepts combinations of public roles", () => {
  const result = registrationSchema.parse(validRegistration);
  assert.equal(result.firstName, "Test");
  assert.equal(result.email, "nexora.test@example.test");
  assert.deepEqual(result.roles, validRegistration.roles);
});

test("rejects invalid credentials and missing consent", () => {
  for (const changes of [
    { firstName: " " },
    { lastName: "a".repeat(101) },
    { email: "not-an-email" },
    { password: "short", confirmPassword: "short" },
    { password: "é".repeat(37), confirmPassword: "é".repeat(37) },
    { confirmPassword: "different-password" },
    { acceptTerms: false },
  ]) {
    assert.equal(
      registrationSchema.safeParse({ ...validRegistration, ...changes })
        .success,
      false,
    );
  }
});

test("rejects empty, duplicate and non-public roles", () => {
  for (const roles of [
    [],
    ["CANDIDATE", "CANDIDATE"],
    ["ADMIN"],
    ["PROVIDER", "MODERATOR"],
    ["RECRUITER"],
  ]) {
    assert.equal(
      registrationSchema.safeParse({ ...validRegistration, roles }).success,
      false,
    );
  }
});

test("accepts a six-digit verification code and preserves leading zeroes", () => {
  const email = "nexora.test@example.test";
  assert.equal(
    verificationSchema.parse({ email, code: " 012345 " }).code,
    "012345",
  );
  for (const code of ["12345", "1234567", "abcdef"]) {
    assert.equal(verificationSchema.safeParse({ email, code }).success, false);
  }
});

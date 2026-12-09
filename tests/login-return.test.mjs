import assert from "node:assert/strict";
import { test } from "node:test";
import { loginReturnPath } from "../src/modules/identity/schemas/login-return.ts";

test("a login can return to the Jobs pages and retain catalogue filters", () => {
  assert.equal(
    loginReturnPath("/jobs?q=dev&ville=Douala"),
    "/jobs?q=dev&ville=Douala",
  );
  assert.equal(loginReturnPath("/favoris"), "/favoris");
  assert.equal(
    loginReturnPath("/entreprises/entreprise-fictive?page=2"),
    "/entreprises/entreprise-fictive?page=2",
  );
});

test("a login return rejects external or unrelated destinations", () => {
  for (const input of [
    "https://example.test/jobs",
    "//example.test",
    "/\\example.test/jobs",
    "/admin",
    "/jobs/../parametres",
    "/jobs/offre/postuler",
    ["/jobs", "/favoris"],
  ])
    assert.equal(loginReturnPath(input), undefined);
});

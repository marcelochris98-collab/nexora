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

test("a client can return to the Services request workflow after signing in", () => {
  const detail = "/espace/mes-demandes/59000000-0000-0000-0000-000000000021";
  for (const input of [
    "/services/nouvelle-demande",
    "/espace/mes-demandes?statut=en-attente",
    detail,
    `${detail}/modifier`,
  ]) {
    assert.equal(loginReturnPath(input), input);
  }
  assert.equal(loginReturnPath(`${detail}/autre-action`), undefined);
  assert.equal(loginReturnPath("/admin/services/demandes"), undefined);
});

test("a provider returns to the public mission after signing in", () => {
  const detail = "/services/missions/5a000000-0000-0000-0000-000000000021";
  assert.equal(
    loginReturnPath(`${detail}?proposition=1`),
    `${detail}?proposition=1`,
  );
  assert.equal(loginReturnPath(`${detail}/hors-catalogue`), undefined);
  assert.equal(loginReturnPath("//example.test/services/missions"), undefined);
});

test("a provider can return to the proposal and assignment pages", () => {
  const id = "5a000000-0000-0000-0000-000000000021";
  for (const path of [
    `/services/missions/${id}/proposition`,
    "/espace/mes-propositions?statut=en-attente",
    `/espace/mes-propositions/${id}`,
    "/espace/mes-missions",
  ]) {
    assert.equal(loginReturnPath(path), path);
  }
  assert.equal(loginReturnPath("/espace/mes-propositions/autrui"), undefined);
});

test("the Career profile keeps its skill search through login", () => {
  const profile = "/espace/carriere/profil?competence=agile";
  assert.equal(loginReturnPath(profile), profile);
  assert.equal(loginReturnPath("/espace/carriere/profil/autrui"), undefined);
  assert.equal(
    loginReturnPath("//exemple.test/espace/carriere/profil"),
    undefined,
  );
});

test("the Career passport can be reached after login", () => {
  assert.equal(
    loginReturnPath("/espace/carriere/passeport"),
    "/espace/carriere/passeport",
  );
  assert.equal(loginReturnPath("/espace/carriere/passeport/autrui"), undefined);
});

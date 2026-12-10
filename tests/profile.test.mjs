import assert from "node:assert/strict";
import test from "node:test";
import {
  avatarExtension,
  personalProfileSchema,
  professionalProfileSchema,
} from "../src/modules/identity/schemas/profile.ts";

test("accepts PostgreSQL identifiers used by the local reference seed", () => {
  assert.equal(
    personalProfileSchema.safeParse({
      firstName: "Test",
      lastName: "Nexora",
      phone: "+237 600000000",
      locationId: "10000000-0000-0000-0000-000000000021",
    }).success,
    true,
  );

  const profile = {
    headline: "Démo",
    bio: "",
    availability: "Disponible",
    portfolioUrl: "https://example.test/portfolio",
    visibility: "PRIVATE",
    skillIds: ["10000000-0000-0000-0000-000000000031"],
  };
  assert.equal(professionalProfileSchema.safeParse(profile).success, true);
  assert.equal(
    professionalProfileSchema.safeParse({
      ...profile,
      portfolioUrl: "javascript:alert(1)",
    }).success,
    false,
  );
});

test("requires an avatar file signature matching its MIME type", () => {
  const pngHeader = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  assert.equal(avatarExtension("image/png", pngHeader), "png");
  assert.equal(avatarExtension("image/jpeg", pngHeader), null);
  assert.equal(avatarExtension("image/svg+xml", pngHeader), null);
});

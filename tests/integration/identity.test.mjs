import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import {
  confirmationSubject,
  latestMail,
  localPublishableKey,
  localSupabaseUrl,
} from "../helpers/local-auth.mjs";

function createLocalClient() {
  return createClient(localSupabaseUrl, localPublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function registration(roles) {
  return {
    email: `integration-${randomUUID()}@example.test`,
    password: "Mot-de-passe-fictif-42",
    options: {
      data: {
        registration: {
          first_name: "Compte",
          last_name: "Fictif",
          roles,
          terms_accepted: true,
          terms_version: "local-test-v1",
        },
      },
    },
  };
}

test("registration verifies email, grants only requested roles and isolates the private account", async () => {
  const supabase = createLocalClient();
  const input = registration(["CANDIDATE", "PROVIDER"]);
  const registrationResult = await supabase.auth.signUp(input);
  assert.equal(registrationResult.error, null);
  assert.equal(registrationResult.data.session, null);

  let mail = null;
  for (let attempt = 0; attempt < 20 && !mail; attempt += 1) {
    mail = await latestMail(input.email, confirmationSubject);
    if (!mail) await delay(150);
  }
  assert(mail, "Mailpit must receive a verification code");
  const token = mail.html.match(/<strong>\s*(\d{6})\s*<\/strong>/)?.[1];
  assert(token, "The confirmation email has a six-digit code");
  const verified = await supabase.auth.verifyOtp({
    email: input.email,
    token,
    type: "email",
  });
  assert.equal(verified.error, null);
  assert(verified.data.user?.email_confirmed_at);

  try {
    const id = verified.data.user.id;
    const profile = await supabase
      .from("profiles")
      .select("id")
      .eq("id", id)
      .single();
    assert.deepEqual(profile.data, { id });
    const roles = await supabase
      .from("user_roles")
      .select("roles(code)")
      .eq("user_id", id);
    assert.deepEqual(roles.data.map(({ roles }) => roles.code).sort(), [
      "CANDIDATE",
      "PROVIDER",
    ]);
    const consent = await supabase
      .from("user_consents")
      .select("policy_version")
      .eq("user_id", id)
      .single();
    assert.equal(consent.data?.policy_version, "local-test-v1");

    const adminRole = await supabase
      .from("roles")
      .select("id")
      .eq("code", "ADMIN")
      .single();
    const prohibited = await supabase
      .from("user_roles")
      .insert({ user_id: id, role_id: adminRole.data.id });
    assert.equal(prohibited.error?.code, "42501");
    const anonymous = await createLocalClient()
      .from("profiles")
      .select("id")
      .eq("id", id);
    assert(anonymous.error || anonymous.data.length === 0);
  } finally {
    await supabase.auth.signOut({ scope: "local" });
  }
});

test("Auth rejects metadata attempting to assign a privileged role during signup", async () => {
  const invalid = await createLocalClient().auth.signUp(
    registration(["ADMIN"]),
  );
  assert(invalid.error);
  assert.equal(invalid.data.user, null);
});

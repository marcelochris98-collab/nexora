import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { getSupabasePublicEnv } from "../src/lib/supabase/env.ts";

const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const originalPublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

beforeEach(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
});

afterEach(() => {
  if (originalUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
  }

  if (originalPublishableKey === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalPublishableKey;
  }
});

test("returns the validated public Supabase configuration", () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";

  assert.deepEqual(getSupabasePublicEnv(), {
    url: "http://127.0.0.1:54321",
    publishableKey: "test-publishable-key",
  });
});

test("rejects a missing Supabase URL", () => {
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";

  assert.throws(getSupabasePublicEnv, {
    message: /invalid Supabase public environment variables: url/,
  });
});

test("rejects a malformed Supabase URL", () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "not-a-url";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";

  assert.throws(getSupabasePublicEnv, {
    message: /invalid Supabase public environment variables: url/,
  });
});

test("rejects a missing publishable key", () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";

  assert.throws(getSupabasePublicEnv, {
    message: /invalid Supabase public environment variables: publishableKey/,
  });
});

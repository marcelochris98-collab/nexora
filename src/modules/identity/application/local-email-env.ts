import "server-only";

import { getSupabasePublicEnv } from "@/lib/supabase/env";

export function getLocalEmailEnv() {
  try {
    const env = getSupabasePublicEnv();
    const { hostname, protocol } = new URL(env.url);
    if (
      protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(hostname)
    ) {
      return env;
    }
  } catch {
    return null;
  }
  return null;
}

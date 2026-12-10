import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const getConfirmedPublicAccount = cache(async () => {
  await connection();
  try {
    const supabase = await createSupabaseServerClient({ readOnly: true });
    const { data } = await supabase.auth.getUser();
    return data.user?.email_confirmed_at ? { supabase, user: data.user } : null;
  } catch {
    return null;
  }
});

export async function hasConfirmedPublicAccount() {
  return Boolean(await getConfirmedPublicAccount());
}

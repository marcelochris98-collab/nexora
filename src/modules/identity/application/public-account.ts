import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const hasConfirmedPublicAccount = cache(async () => {
  await connection();
  try {
    const supabase = await createSupabaseServerClient({ readOnly: true });
    const { data } = await supabase.auth.getUser();
    return Boolean(data.user?.email_confirmed_at);
  } catch {
    return false;
  }
});

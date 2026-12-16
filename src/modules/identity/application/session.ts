import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { loginHref } from "../schemas/login-return";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireSession({
  readOnly = false,
  returnTo,
}: { readOnly?: boolean; returnTo?: string } = {}) {
  await connection();
  const supabase = await createSupabaseServerClient({ readOnly });
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user?.email_confirmed_at)
    redirect(returnTo ? loginHref(returnTo) : "/connexion");

  return { supabase, user: data.user };
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  loginHref,
  loginReturnPath,
} from "@/modules/identity/schemas/login-return";

export async function setJobBookmark(
  jobId: string,
  save: boolean,
  returnTo: string,
): Promise<string> {
  if (!z.guid().safeParse(jobId).success || typeof save !== "boolean") {
    return "Cette offre est introuvable.";
  }
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email_confirmed_at)
    redirect(loginHref(loginReturnPath(returnTo) ?? "/jobs"));
  const table = supabase.from("job_bookmarks");
  const result = save
    ? await table.upsert(
        { user_id: data.user.id, job_id: jobId },
        { onConflict: "user_id,job_id", ignoreDuplicates: true },
      )
    : await table.delete().eq("user_id", data.user.id).eq("job_id", jobId);
  if (result.error) {
    return save && result.error.code === "42501"
      ? "Cette offre ne peut plus être enregistrée."
      : "Impossible de modifier ce favori. Réessayez.";
  }
  revalidatePath(loginReturnPath(returnTo)?.split("?")[0] ?? "/jobs");
  revalidatePath("/favoris");
  return "";
}

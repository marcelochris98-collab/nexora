"use server";

import { z } from "zod";
import { requireSession } from "@/modules/identity/application/session";
import { publicJobSlug } from "../catalog";

type State = { message?: string; success?: boolean };
const report = z.object({
  reason: z.string().trim().min(1).max(100),
  description: z.string().trim().max(2000),
});

export async function reportJob(
  slug: string,
  _previous: State,
  form: FormData,
): Promise<State> {
  const { supabase } = await requireSession();
  const input = report.safeParse({
    reason: form.get("reason"),
    description: form.get("description") ?? "",
  });
  if (!input.success || !publicJobSlug.safeParse(slug).success)
    return { message: "Vérifiez le motif et la longueur du signalement." };

  const { error } = await supabase.rpc("report_public_job", {
    job_slug: slug,
    report_reason: input.data.reason,
    ...(input.data.description
      ? { report_description: input.data.description }
      : {}),
  });
  if (error?.code === "23505")
    return { message: "Un signalement est déjà en cours pour cette offre." };
  if (error?.code === "P0002")
    return { message: "Cette offre est devenue indisponible." };
  if (error)
    return { message: "Le signalement n’a pas pu être envoyé. Réessayez." };
  return {
    success: true,
    message: "Signalement transmis à l’équipe de modération.",
  };
}

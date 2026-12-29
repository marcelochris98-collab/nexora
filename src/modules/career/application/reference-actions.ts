"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireMfaAdministrator } from "@/modules/identity/application/admin-access";
import { requireSession } from "@/modules/identity/application/session";
import { careerPassportPath } from "../domain/passport";
import { referenceContentSchema } from "../schemas/reference";

const adminMissionsPath = "/admin/services/missions";

export async function createReference(
  assignmentId: string,
  _state: unknown,
  form: FormData,
) {
  const content = referenceContentSchema.safeParse(form.get("content"));
  if (!content.success) return { error: content.error.issues[0].message };
  if (!z.guid().safeParse(assignmentId).success)
    return { error: "Mission indisponible." };

  const { supabase } = await requireSession({ returnTo: careerPassportPath });
  const result = await supabase.rpc("create_professional_reference", {
    p_assignment_id: assignmentId,
    p_content: content.data,
  });
  if (result.error)
    return { error: "La référence n’a pas pu être enregistrée." };
  redirect(`${careerPassportPath}?reference=1`);
}

export async function setReferenceVisibility(
  id: string,
  _state: unknown,
  form: FormData,
) {
  const visibility = form.get("visibility");
  if (!z.guid().safeParse(id).success)
    return { error: "Référence indisponible." };
  if (visibility !== "PRIVATE" && visibility !== "PUBLIC")
    return { error: "Visibilité invalide." };

  const { supabase } = await requireSession({ returnTo: careerPassportPath });
  const result = await supabase.rpc("set_reference_visibility", {
    p_reference_id: id,
    p_visibility: visibility,
  });
  if (result.error)
    return { error: "La visibilité n’a pas pu être mise à jour." };
  revalidatePath(careerPassportPath);
  return { message: "Visibilité mise à jour." };
}

export async function decideReference(
  id: string,
  action: "CONFIRM" | "REVOKE",
  missionId: string,
) {
  if (
    !z.guid().safeParse(id).success ||
    !z.guid().safeParse(missionId).success ||
    !["CONFIRM", "REVOKE"].includes(action)
  ) {
    return { error: "Référence indisponible." };
  }
  const { supabase } = await requireMfaAdministrator();
  const result = await supabase.rpc("decide_professional_reference", {
    p_reference_id: id,
    p_action: action,
  });
  if (result.error)
    return { error: "La décision n’a pas pu être enregistrée." };
  revalidatePath(`${adminMissionsPath}/${missionId}`);
  revalidatePath(adminMissionsPath);
  revalidatePath(careerPassportPath);
  return {
    message:
      action === "CONFIRM" ? "Référence confirmée." : "Référence révoquée.",
  };
}

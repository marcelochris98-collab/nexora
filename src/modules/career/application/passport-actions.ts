"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/modules/identity/application/session";
import { careerPassportPath } from "../domain/passport";

export async function setPassportVisibility(_state: unknown, form: FormData) {
  const visibility = form.get("visibility");
  if (visibility !== "PUBLIC" && visibility !== "PRIVATE")
    return { error: "Visibilité invalide." };
  const { supabase } = await requireSession({
    returnTo: careerPassportPath,
  });
  const result = await supabase.rpc("set_own_passport_visibility", {
    p_visibility: visibility,
  });
  if (result.error)
    return { error: "La visibilité n’a pas pu être mise à jour." };
  revalidatePath(careerPassportPath);
  revalidatePath("/profil");
  return {
    message:
      visibility === "PUBLIC"
        ? "Ton passeport professionnel est désormais public."
        : "Ton passeport professionnel est de nouveau privé.",
  };
}

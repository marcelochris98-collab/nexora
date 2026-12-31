"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "./session";
import {
  avatarExtension,
  maxAvatarBytes,
  personalProfileSchema,
  professionalProfileSchema,
} from "../schemas/profile";

export async function updatePersonalProfile(_state: unknown, data: FormData) {
  const { supabase, user } = await requireSession();
  const parsed = personalProfileSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success)
    return {
      error:
        "Vérifie le prénom, le nom, le numéro et la localité sélectionnée.",
    };

  const { firstName, lastName, phone, locationId } = parsed.data;
  const updated = await supabase
    .from("profiles")
    .update({
      first_name: firstName,
      last_name: lastName,
      phone: phone || null,
      location_id: locationId || null,
    })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();
  if (updated.error || !updated.data)
    return {
      error: "Les informations personnelles n’ont pas été enregistrées.",
    };

  revalidatePath("/profil");
  revalidatePath("/espace/carriere/profil");
  return { message: "Informations personnelles enregistrées." };
}

export async function updateProfessionalProfile(
  _state: unknown,
  data: FormData,
) {
  const { supabase } = await requireSession();
  const parsed = professionalProfileSchema.safeParse({
    ...Object.fromEntries(data),
    skillIds: data.getAll("skillIds"),
  });
  if (!parsed.success)
    return {
      error:
        "Vérifie le titre, la disponibilité, le lien de portfolio et les compétences sélectionnées.",
    };

  const { headline, bio, availability, portfolioUrl, visibility, skillIds } =
    parsed.data;
  const result = await supabase.rpc("save_own_professional_profile", {
    p_headline: headline,
    p_bio: bio,
    p_availability: availability,
    p_portfolio_url: portfolioUrl,
    p_visibility: visibility,
    p_skill_ids: [...new Set(skillIds)],
  });
  if (result.error)
    return { error: "Le profil professionnel n’a pas été enregistré." };

  revalidatePath("/profil");
  revalidatePath("/espace/carriere/profil");
  return { message: "Profil professionnel enregistré." };
}

export async function updateAvatar(_state: unknown, data: FormData) {
  const { supabase, user } = await requireSession();
  const avatar = data.get("avatar");
  if (
    !(avatar instanceof File) ||
    avatar.size === 0 ||
    avatar.size > maxAvatarBytes
  ) {
    return { error: "Choisis une image de 750 Kio maximum." };
  }
  const extension = avatarExtension(
    avatar.type,
    new Uint8Array(await avatar.slice(0, 12).arrayBuffer()),
  );
  if (!extension)
    return { error: "Choisis une image JPEG, PNG ou WebP valide." };

  const current = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", user.id)
    .maybeSingle();
  if (current.error || !current.data)
    return { error: "La photo n’a pas pu être enregistrée." };

  const previousPath = current.data.avatar_path;
  const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
  const bucket = supabase.storage.from("profile-avatars");
  const uploaded = await bucket.upload(path, avatar, {
    cacheControl: "60",
    contentType: avatar.type,
  });
  if (uploaded.error) return { error: "Le transfert de la photo a échoué." };

  const update = supabase
    .from("profiles")
    .update({ avatar_path: path })
    .eq("id", user.id);
  const result = await (
    previousPath === null
      ? update.is("avatar_path", null)
      : update.eq("avatar_path", previousPath)
  )
    .select("id")
    .maybeSingle();
  if (result.error || !result.data) {
    await bucket.remove([path]);
    return {
      error: "La photo n’a pas été mise à jour. Recharge la page et réessaie.",
    };
  }
  if (previousPath?.startsWith(`${user.id}/`))
    await bucket.remove([previousPath]);

  revalidatePath("/profil");
  revalidatePath("/espace/carriere/profil");
  return { message: "Photo de profil mise à jour." };
}

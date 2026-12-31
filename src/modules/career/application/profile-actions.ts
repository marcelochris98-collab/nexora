"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { privateUploadExtension } from "@/lib/files/private-upload";
import { requireSession } from "@/modules/identity/application/session";
import {
  careerProfilePath,
  entrySections,
  type EntrySection,
} from "../domain/profile";
import {
  careerInformationSchema,
  documentTypeSchema,
  entrySchemas,
} from "../schemas/profile";

function updated(message: string) {
  revalidatePath(careerProfilePath);
  return { message };
}

async function getEditableProfile() {
  const session = await requireSession({ returnTo: careerProfilePath });
  const profile = await session.supabase
    .rpc("read_own_professional_profile")
    .maybeSingle();
  return { ...session, profileId: profile.error ? null : profile.data?.id };
}

export async function saveCareerInformation(_state: unknown, data: FormData) {
  const { supabase } = await requireSession({ returnTo: careerProfilePath });
  const parsed = careerInformationSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success)
    return {
      error:
        "Vérifie le titre, la disponibilité, la localité et le lien de portfolio.",
    };
  const input = parsed.data;
  const saved = await supabase.rpc("save_own_career_information", {
    p_headline: input.headline,
    p_bio: input.bio,
    p_availability: input.availability,
    p_portfolio_url: input.portfolioUrl ?? "",
    p_visibility: input.visibility,
    p_professional_domain: input.domain ?? undefined,
    p_location_id: input.locationId || undefined,
  });
  if (saved.error)
    return { error: "Le profil professionnel n’a pas été enregistré." };
  revalidatePath("/profil");
  return updated("Informations professionnelles enregistrées.");
}

export async function changeCareerSkill(
  operation: "add" | "remove",
  _state: unknown,
  form: FormData,
) {
  const id = z.guid().safeParse(form.get("skillId"));
  if (!id.success) return { error: "Sélectionne une compétence du catalogue." };
  const { supabase, profileId } = await getEditableProfile();
  if (!profileId)
    return { error: "Enregistre d’abord tes informations professionnelles." };

  const query = supabase.from("profile_skills");
  const result =
    operation === "add"
      ? await query.upsert(
          { profile_id: profileId, skill_id: id.data },
          { onConflict: "profile_id,skill_id", ignoreDuplicates: true },
        )
      : await query
          .delete()
          .eq("profile_id", profileId)
          .eq("skill_id", id.data);
  if (result.error)
    return { error: "Les compétences n’ont pas pu être mises à jour." };
  revalidatePath("/profil");
  return updated(
    operation === "add" ? "Compétence ajoutée." : "Compétence retirée.",
  );
}

export async function saveCareerEntry(
  section: EntrySection,
  id: string | null,
  _state: unknown,
  form: FormData,
) {
  if (
    !Object.hasOwn(entrySections, section) ||
    (id !== null && !z.guid().safeParse(id).success)
  ) {
    return { error: "Cette fiche est indisponible." };
  }
  const input = { ...Object.fromEntries(form), current: form.has("current") };
  const { supabase, user, profileId } = await getEditableProfile();
  if (!profileId)
    return { error: "Enregistre d’abord tes informations professionnelles." };

  if (section === "portfolio_projects") {
    const parsed = entrySchemas.portfolio_projects.safeParse(input);
    if (!parsed.success)
      return {
        error: "Vérifie le titre, la date et le lien HTTP ou HTTPS du projet.",
      };
    const file = form.get("illustration");
    const bucket = supabase.storage.from("career-portfolio");
    let path: string | undefined;
    if (file instanceof File && file.size > 0) {
      const extension = await privateUploadExtension(file, true);
      if (!extension || extension === "pdf")
        return {
          error:
            "Choisis une illustration JPEG, PNG ou WebP valide de 750 Kio maximum.",
        };
      path = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const upload = await bucket.upload(path, file, {
        contentType: file.type,
        cacheControl: "0",
        upsert: false,
      });
      if (upload.error)
        return { error: "Le transfert de l’illustration a échoué." };
    }
    const { title, description, project_url, completed_on } = parsed.data;
    const result = id
      ? await supabase.rpc("edit_own_career_project", {
          p_id: id,
          p_title: title,
          p_description: description ?? undefined,
          p_project_url: project_url ?? undefined,
          p_completed_on: completed_on ?? undefined,
          p_image_path: path,
          p_change_image: Boolean(path) || form.has("removeIllustration"),
        })
      : await supabase
          .from("portfolio_projects")
          .insert({ ...parsed.data, profile_id: profileId, image_path: path });
    if (result.error) {
      if (path) await bucket.remove([path]);
      return { error: "Le projet n’a pas pu être enregistré." };
    }
    if (
      typeof result.data === "string" &&
      result.data.startsWith(`${user.id}/`)
    )
      await bucket.remove([result.data]);
    return updated("Projet enregistré.");
  }

  const parsed = entrySchemas[section].safeParse(input);
  if (!parsed.success) {
    const dates = parsed.error.issues.find((issue) => issue.code === "custom");
    return {
      error:
        dates?.message ??
        "Vérifie les champs obligatoires et les dates saisies.",
    };
  }
  const table = supabase.from(section);
  const result = id
    ? await table
        .update(parsed.data)
        .eq("profile_id", profileId)
        .eq("id", id)
        .select("id")
        .maybeSingle()
    : await table
        .insert({ ...parsed.data, profile_id: profileId })
        .select("id")
        .single();
  if (result.error || !result.data)
    return { error: "La fiche n’a pas pu être enregistrée." };
  return updated("Fiche enregistrée.");
}

export async function removeCareerEntry(section: EntrySection, id: string) {
  if (!Object.hasOwn(entrySections, section) || !z.guid().safeParse(id).success)
    return { error: "Fiche indisponible." };
  const { supabase, user, profileId } = await getEditableProfile();
  if (!profileId) return { error: "Profil professionnel indisponible." };
  if (section === "portfolio_projects") {
    const result = await supabase.rpc("edit_own_career_project", {
      p_id: id,
      p_delete: true,
    });
    if (result.error) return { error: "Le projet n’a pas pu être supprimé." };
    if (result.data?.startsWith(`${user.id}/`))
      await supabase.storage.from("career-portfolio").remove([result.data]);
  } else {
    const result = await supabase
      .from(section)
      .delete()
      .eq("profile_id", profileId)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (result.error || !result.data)
      return { error: "La fiche n’a pas pu être supprimée." };
  }
  return updated("Fiche supprimée.");
}

export async function addCareerDocument(_state: unknown, form: FormData) {
  const file = form.get("document");
  const type = documentTypeSchema.safeParse(form.get("documentType"));
  if (
    !type.success ||
    !(file instanceof File) ||
    (await privateUploadExtension(file, false)) !== "pdf"
  ) {
    return {
      error: "Choisis un type de document et un PDF valide de 750 Kio maximum.",
    };
  }
  const name = Array.from(file.name)
    .filter(
      (character) =>
        character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127,
    )
    .join("")
    .trim()
    .slice(0, 255);
  if (!name) return { error: "Le fichier doit avoir un nom." };
  const { supabase, user, profileId } = await getEditableProfile();
  if (!profileId)
    return { error: "Enregistre d’abord tes informations professionnelles." };

  const path = `${user.id}/career/${crypto.randomUUID()}.pdf`;
  const bucket = supabase.storage.from("professional-documents");
  const upload = await bucket.upload(path, file, {
    contentType: "application/pdf",
    cacheControl: "0",
    upsert: false,
  });
  if (upload.error) return { error: "Le transfert du document a échoué." };
  const result = await supabase.from("professional_documents").insert({
    profile_id: profileId,
    document_type: type.data,
    storage_path: path,
    original_name: name,
    visibility: "PRIVATE",
  });
  if (result.error) {
    if (/^[0-9A-Z]{5}$/.test(result.error.code)) await bucket.remove([path]);
    return { error: "Le document n’a pas pu être enregistré." };
  }
  return updated("Document ajouté.");
}

export async function removeCareerDocument(id: string) {
  if (!z.guid().safeParse(id).success)
    return { error: "Document indisponible." };
  const { supabase, user, profileId } = await getEditableProfile();
  if (!profileId) return { error: "Profil professionnel indisponible." };
  const { data, error } = await supabase
    .from("professional_documents")
    .select("storage_path")
    .eq("id", id)
    .eq("profile_id", profileId)
    .maybeSingle();
  if (error) return { error: "Le document n’a pas pu être chargé." };
  if (!data) return updated("Document supprimé.");
  if (!data.storage_path.startsWith(`${user.id}/`))
    return { error: "Le chemin de ce document est invalide." };

  const result = await supabase.storage
    .from("professional-documents")
    .remove([data.storage_path]);
  if (result.error)
    return { error: "Le fichier n’a pas pu être supprimé. Réessaie." };
  const removed = await supabase
    .from("professional_documents")
    .delete()
    .eq("id", id)
    .eq("profile_id", profileId)
    .eq("storage_path", data.storage_path);
  if (removed.error)
    return { error: "La suppression doit être finalisée. Réessaie." };
  return updated("Document supprimé.");
}

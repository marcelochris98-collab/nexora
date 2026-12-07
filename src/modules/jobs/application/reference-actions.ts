"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";
import {
  isReferenceKey,
  jobReferences,
  type ReferenceKey,
} from "../references";
import { requireJobsAdministrator } from "./admin-access";

type ReferenceInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

type SaveState = {
  message?: string;
  errors?: Record<string, string>;
};

export async function saveReference(
  key: ReferenceKey,
  id: string | null,
  _previous: SaveState,
  form: FormData,
): Promise<SaveState> {
  const { supabase } = await requireJobsAdministrator();
  if (!isReferenceKey(key)) return { message: "Référentiel introuvable." };

  const resource = jobReferences[key];
  const identifiers = id === null ? [] : id.split(":");
  if (
    id !== null &&
    (!z.array(z.uuid()).safeParse(identifiers).success ||
      identifiers.length !== (key === "membres" ? 2 : 1))
  ) {
    return { message: "Identifiant invalide." };
  }

  const schema = z.object(
    Object.fromEntries(
      resource.fields.map(({ name, schema }) => [name, schema]),
    ),
  );
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return {
      message: "Vérifiez les champs signalés.",
      errors: Object.fromEntries(
        parsed.error.issues.map(({ path, message }) => [
          String(path[0]),
          message,
        ]),
      ),
    };
  }

  const values = parsed.data;
  if (key === "canaux") {
    if (
      values.verified_at &&
      (!values.source_url || (!values.official_url && !values.contact_email))
    ) {
      return {
        message:
          "Renseignez une preuve et un moyen de candidature officiel pour confirmer la vérification.",
        errors: { source_url: "La preuve de vérification est requise." },
      };
    }
    values.verified_at = values.verified_at ? new Date().toISOString() : null;
  }
  // The resource-specific schema above validates every field before the typed write.
  function persist() {
    switch (key) {
      case "entreprises": {
        const table = supabase.from("companies");
        const record = values as ReferenceInsert<"companies">;
        return (id ? table.update(record).eq("id", id) : table.insert(record))
          .select("id")
          .maybeSingle();
      }
      case "categories": {
        const table = supabase.from("categories");
        const record = values as ReferenceInsert<"categories">;
        return (id ? table.update(record).eq("id", id) : table.insert(record))
          .select("id")
          .maybeSingle();
      }
      case "localites": {
        const table = supabase.from("locations");
        const record = values as ReferenceInsert<"locations">;
        return (id ? table.update(record).eq("id", id) : table.insert(record))
          .select("id")
          .maybeSingle();
      }
      case "sources": {
        const table = supabase.from("job_sources");
        const record = values as ReferenceInsert<"job_sources">;
        return (id ? table.update(record).eq("id", id) : table.insert(record))
          .select("id")
          .maybeSingle();
      }
      case "canaux": {
        const table = supabase.from("company_application_channels");
        const record =
          values as ReferenceInsert<"company_application_channels">;
        return (id ? table.update(record).eq("id", id) : table.insert(record))
          .select("id")
          .maybeSingle();
      }
      case "membres": {
        const table = supabase.from("company_members");
        const { company_id, user_id, ...record } =
          values as ReferenceInsert<"company_members">;
        return (
          id
            ? table
                .update(record)
                .eq("company_id", identifiers[0])
                .eq("user_id", identifiers[1])
            : table.insert({ company_id, user_id, ...record })
        )
          .select("company_id")
          .maybeSingle();
      }
    }
  }

  const { data, error } = await persist();
  if (error?.code === "23505")
    return { message: "Cette fiche ou ce rattachement existe déjà." };
  if (error?.code === "23503")
    return {
      message: "Le rattachement choisi n’existe plus. Vérifiez les références.",
    };
  if (error?.code === "23514")
    return {
      message: "Vérifiez la hiérarchie ou les justificatifs de cette fiche.",
    };
  if (error || !data)
    return {
      message: "L’enregistrement a échoué. Rechargez la page et réessayez.",
    };

  const path = `/admin/jobs/${key}`;
  revalidatePath(path);
  redirect(`${path}?saved=1`);
}

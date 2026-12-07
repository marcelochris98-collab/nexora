import { ErrorState } from "@/components/shared/error-state";
import { saveJobOffer } from "../application/offer-actions";
import type { requireJobsAdministrator } from "../application/admin-access";
import { jobOfferFields, jobFormTime } from "../offers";
import { ReferenceForm, type FormField } from "./reference-form";

type Supabase = Awaited<
  ReturnType<typeof requireJobsAdministrator>
>["supabase"];

export async function JobOfferEditor({
  supabase,
  offer,
}: {
  supabase: Supabase;
  offer?: {
    id: string;
    updated_at: string;
    expires_at: string | null;
  } & Record<string, unknown>;
}) {
  const loaded = await Promise.all(
    jobOfferFields.map(async (definition) => {
      const { name, label, kind, options, table, group, required, help } =
        definition;
      const field: FormField = {
        name,
        label,
        kind,
        options,
        table,
        group,
        required,
        help,
      };
      if (!table || table === "profiles") return { field, error: null };
      const { data, error } = await supabase
        .from(table)
        .select("id,name")
        .order("name")
        .limit(100);
      return {
        field: {
          ...field,
          help: "Choisissez une suggestion ou saisissez l’identifiant de la fiche.",
          suggestions: data?.map(({ id, name }) => ({ id, label: name })),
        },
        error,
      };
    }),
  );
  if (loaded.some(({ error }) => error)) {
    return (
      <ErrorState
        title="Référentiels indisponibles"
        description="Rechargez la page pour ouvrir le formulaire."
      />
    );
  }
  return (
    <ReferenceForm
      action={saveJobOffer.bind(
        null,
        offer?.id ?? null,
        offer?.updated_at ?? null,
      )}
      fields={loaded.map(({ field }) => field)}
      values={
        offer
          ? { ...offer, expires_at: jobFormTime(offer.expires_at) }
          : { experience_level: "UNKNOWN" }
      }
      submitLabel={
        offer ? "Enregistrer les modifications" : "Enregistrer le brouillon"
      }
    />
  );
}

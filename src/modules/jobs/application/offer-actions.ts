"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Json } from "@/lib/supabase/database.types";
import { jobOfferFields, jobOperations, type JobOperation } from "../offers";
import { requireJobsAdministrator } from "./admin-access";

const offers = "/admin/jobs/offres";
const reports = "/admin/jobs/signalements";

type State = { message?: string; errors?: Record<string, string> };

function mutationError({ code, message }: { code: string; message: string }) {
  if (code === "40001")
    return "La fiche a changé. Actualisez la page avant de réessayer.";
  if (code === "23505") return "Cet identifiant d’URL est déjà utilisé.";
  if (code === "23503")
    return "Un rattachement est introuvable. Vérifiez le référentiel utilisé.";
  if (code === "23514" && !message.startsWith("new row")) return message;
  return "L’opération a échoué. Vérifiez les informations puis réessayez.";
}

export async function saveJobOffer(
  id: string | null,
  version: string | null,
  _state: State,
  form: FormData,
): Promise<State> {
  const { supabase } = await requireJobsAdministrator();
  if (id !== null && (!z.guid().safeParse(id).success || !version))
    return { message: "Identifiant d’offre invalide." };

  const schema = z.object(
    Object.fromEntries(
      jobOfferFields.map(({ name, schema }) => [name, schema]),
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
  const { salary_min, salary_max } = parsed.data;
  if (
    typeof salary_min === "number" &&
    typeof salary_max === "number" &&
    salary_min > salary_max
  ) {
    return {
      message: "Vérifiez la rémunération.",
      errors: {
        salary_max: "Le maximum doit être supérieur ou égal au minimum.",
      },
    };
  }
  const { data, error } = await supabase.rpc("save_admin_job_offer", {
    ...(id && version ? { job_id: id, expected_updated_at: version } : {}),
    fields: parsed.data as Json,
  });
  if (error) return { message: mutationError(error) };
  revalidatePath(offers);
  redirect(`${offers}?offre=${data}&confirmation=1#apercu`);
}

export async function moderateJobOffer(
  id: string,
  version: string,
  operation: JobOperation,
  _state: State,
  form: FormData,
): Promise<State> {
  const { supabase } = await requireJobsAdministrator();
  const reason = z
    .string()
    .trim()
    .max(2000)
    .safeParse(form.get("reason") ?? "");
  if (
    !z.guid().safeParse(id).success ||
    !Object.hasOwn(jobOperations, operation) ||
    !reason.success
  ) {
    return { message: "Vérifiez la décision et son motif." };
  }
  if (operation === "REJECT" && !reason.data)
    return { message: "Un motif est obligatoire pour rejeter l’offre." };
  const { error } = await supabase.rpc("moderate_admin_job_offer", {
    job_id: id,
    expected_updated_at: version,
    operation,
    ...(reason.data ? { reason: reason.data } : {}),
  });
  if (error) return { message: mutationError(error) };
  revalidatePath(offers);
  redirect(`${offers}?offre=${id}&confirmation=1#apercu`);
}

export async function handleJobReport(
  id: string,
  decision: "RESOLVED" | "DISMISSED",
  _state: State,
  form: FormData,
): Promise<State> {
  const { supabase } = await requireJobsAdministrator();
  const reason = z
    .string()
    .trim()
    .max(2000)
    .safeParse(form.get("reason") ?? "");
  if (
    !z.guid().safeParse(id).success ||
    !["RESOLVED", "DISMISSED"].includes(decision) ||
    !reason.success
  ) {
    return { message: "Décision de modération invalide." };
  }
  const { error } = await supabase.rpc("handle_admin_job_report", {
    report_id: id,
    decision,
    ...(reason.data ? { reason: reason.data } : {}),
  });
  if (error) return { message: mutationError(error) };
  revalidatePath(reports);
  redirect(`${reports}?confirmation=1`);
}

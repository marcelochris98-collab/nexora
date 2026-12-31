"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { requireMfaAdministrator } from "@/modules/identity/application/admin-access";
import { prospectPath, stages } from "./prospects";

const id = z.union([z.guid(), z.literal("")]);
const stage = z.enum(Object.keys(stages));
const input = z.object({
  id,
  previous: z.union([stage, z.literal("")]),
  stage,
  company: id,
  category: id,
  contact: z.string().trim().max(200),
  email: z.union([z.email().max(254), z.literal("")]),
  phone: z.union([
    z
      .string()
      .max(20)
      .regex(/^\+?[0-9][0-9 .()-]*$/),
    z.literal(""),
  ]),
  consent: z.enum(["yes", "no", ""]),
  followup: z.union([
    z.iso.datetime({ local: true, precision: -1 }),
    z.literal(""),
  ]),
  activity: z.string().trim().min(1).max(30),
  notes: z.string().trim().max(4000),
  outcome: z.string().trim().max(4000),
});
export async function recordActivity(_state: string, form: FormData) {
  const { supabase } = await requireMfaAdministrator();
  const parsed = input.safeParse(
    Object.fromEntries(
      Object.keys(input.shape).map((key) => [key, form.get(key) ?? ""]),
    ),
  );
  if (!parsed.success)
    return "Vérifiez les coordonnées, l’activité et la date de relance.";
  const { id, followup, ...fields } = parsed.data;
  if (
    !id &&
    !fields.company &&
    !fields.contact &&
    !fields.email &&
    !fields.phone
  )
    return "Indiquez une entreprise, un nom, un e-mail ou un téléphone.";
  const result = await supabase.rpc("record_prospect_activity", {
    ...(id ? { p_id: id } : {}),
    p_data: { ...fields, followup: followup ? followup + ":00+01:00" : "" },
  });
  if (result.error)
    return result.error.code === "40001"
      ? "L’étape a changé. Rechargez la fiche."
      : "Impossible d’enregistrer ce suivi. Vérifiez les informations.";
  redirect(prospectPath + "?id=" + result.data + "&saved=1");
}

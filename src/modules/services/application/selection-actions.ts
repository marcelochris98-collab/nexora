"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { missionsPath } from "../domain/catalog";
import { assignedMissionsPath, proposalsPath } from "../domain/proposal";
import { adminRequestsPath, clientRequestsPath } from "../domain/request";
import {
  adminAssignmentsPath,
  adminComparisonPath,
  adminProposalsPath,
  adminShortlistsPath,
  serviceProposalDecisions,
  type ServiceProposalDecision,
} from "../domain/selection";
import { agreementSchema, assignmentSchema } from "../schemas/selection";
import { requireServiceAdministrator } from "./access";

type State = { message?: string };
const ids = z.tuple([z.guid(), z.guid()]);
const bucket = "commercial-agreements";

function selectionError({
  code,
  message,
}: {
  code: string;
  message: string;
}): State {
  if (code === "23505")
    return {
      message:
        "Cette décision ou cet accord est déjà enregistré. Actualisez la fiche.",
    };
  if (code === "23514" && !message.startsWith("new row")) return { message };
  return {
    message: "L’opération a échoué. Actualisez la fiche avant de réessayer.",
  };
}

function refreshSelection(mission: string) {
  for (const path of [
    adminRequestsPath,
    `${adminRequestsPath}/${mission}`,
    adminComparisonPath(mission),
    adminProposalsPath,
    adminShortlistsPath,
    proposalsPath,
  ]) {
    revalidatePath(path);
  }
}

export async function decideProposal(
  mission: string,
  proposal: string,
  decision: ServiceProposalDecision,
  _state: State,
  form: FormData,
): Promise<State> {
  const { supabase } = await requireServiceAdministrator(false);
  const reason = z
    .string()
    .trim()
    .max(2000)
    .safeParse(form.get("reason") ?? "");
  if (
    !ids.safeParse([mission, proposal]).success ||
    !serviceProposalDecisions.includes(decision) ||
    !reason.success ||
    (decision === "REJECT" && !reason.data)
  ) {
    return { message: "Vérifiez la décision et le motif de rejet." };
  }
  const { error } = await supabase.rpc("decide_service_proposal", {
    mission_id: mission,
    candidate_id: proposal,
    decision,
    ...(reason.data ? { reason: reason.data } : {}),
  });
  if (error) return selectionError(error);
  refreshSelection(mission);
  redirect(
    `${adminComparisonPath(mission)}?confirmation=decision&proposition=${proposal}#${proposal}`,
  );
}

async function evidenceExtension(file: File) {
  if (file.size > 750 * 1024) return undefined;
  const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (
    file.type === "application/pdf" &&
    new TextDecoder().decode(bytes) === "%PDF-"
  )
    return "pdf";
  if (
    file.type === "image/png" &&
    bytes[0] === 137 &&
    bytes[1] === 80 &&
    bytes[2] === 78 &&
    bytes[3] === 71
  )
    return "png";
  if (
    file.type === "image/jpeg" &&
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes[2] === 255
  )
    return "jpg";
}

export async function recordAgreement(
  mission: string,
  proposal: string,
  _state: State,
  form: FormData,
): Promise<State> {
  const { supabase, user } = await requireServiceAdministrator(false);
  const parsed = agreementSchema.safeParse(Object.fromEntries(form));
  if (!ids.safeParse([mission, proposal]).success || !parsed.success) {
    return {
      message:
        "Indiquez le signataire, le payeur, la date, le taux et la version vérifiés.",
    };
  }
  const { signatory, payer, rate, signed_date, signed_time, version } =
    parsed.data;
  const file = form.get("evidence");
  let evidence: string | undefined;
  if (file instanceof File && file.size) {
    const extension = await evidenceExtension(file);
    if (!extension)
      return {
        message: "Joignez un fichier PDF, JPEG ou PNG de 750 Kio maximum.",
      };
    evidence = `${user.id}/${proposal}/${randomUUID()}.${extension}`;
    const upload = await supabase.storage
      .from(bucket)
      .upload(evidence, file, { contentType: file.type, upsert: false });
    if (upload.error)
      return { message: "La preuve n’a pas pu être jointe. Réessayez." };
  }
  const { error } = await supabase.rpc("record_service_agreement", {
    mission_id: mission,
    candidate_id: proposal,
    signatory,
    payer,
    rate,
    signed_at: `${signed_date}T${signed_time}:00+01:00`,
    version,
    verified: true,
    evidence,
  });
  if (error) {
    if (evidence) await supabase.storage.from(bucket).remove([evidence]);
    return selectionError(error);
  }

  refreshSelection(mission);
  redirect(
    `${adminComparisonPath(mission)}?confirmation=accord&proposition=${proposal}#${proposal}`,
  );
}

export async function assignMission(
  mission: string,
  proposal: string,
  agreement: string,
  _state: State,
  form: FormData,
): Promise<State> {
  const { supabase } = await requireServiceAdministrator(false);
  const parsed = assignmentSchema.safeParse(Object.fromEntries(form));
  if (
    !ids.safeParse([mission, proposal]).success ||
    !z.guid().safeParse(agreement).success ||
    !parsed.success
  ) {
    return {
      message: "Vérifiez le montant convenu en FCFA et l’ordre des dates.",
    };
  }
  const { amount, planned_start, planned_end } = parsed.data;
  const { error } = await supabase.rpc("assign_service_mission", {
    mission_id: mission,
    candidate_id: proposal,
    agreement_id: agreement,
    amount,
    planned_start: planned_start
      ? `${planned_start}T00:00:00+01:00`
      : undefined,
    planned_end: planned_end ? `${planned_end}T00:00:00+01:00` : undefined,
  });
  if (error) return selectionError(error);

  refreshSelection(mission);
  for (const path of [
    adminAssignmentsPath,
    missionsPath,
    `${missionsPath}/${mission}`,
    "/services",
    assignedMissionsPath,
    clientRequestsPath,
    `${clientRequestsPath}/${mission}`,
  ]) {
    revalidatePath(path);
  }
  redirect(
    `${adminComparisonPath(mission)}?confirmation=attribution&proposition=${proposal}#${proposal}`,
  );
}

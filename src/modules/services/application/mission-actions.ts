"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { privateUploadExtension } from "@/lib/files/private-upload";
import {
  adminMissionsPath,
  missionActions,
  type MissionAction,
} from "../domain/mission-followup";
import { assignedMissionsPath } from "../domain/proposal";
import { clientRequestsPath } from "../domain/request";
import {
  getServiceClient,
  getServiceProvider,
  requireServiceAdministrator,
} from "./access";

const transitionSchema = z.object({
  id: z.guid(),
  action: z.enum(missionActions),
  completionId: z.guid().nullable(),
  reason: z.string().trim().max(2000),
});

export async function transitionMission(
  id: string,
  action: MissionAction,
  completionId: string | null,
  _state: unknown,
  form: FormData,
) {
  const parsed = transitionSchema.safeParse({
    id,
    action,
    completionId,
    reason: form.get("reason") ?? "",
  });
  if (!parsed.success) return { message: "Vérifiez les informations saisies." };

  const provider = action === "START" || action === "SUBMIT";
  const client =
    action === "CONFIRM" || action === "REJECT" || action === "DISPUTE";
  const session = provider
    ? await getServiceProvider(assignedMissionsPath, false)
    : client
      ? await getServiceClient(clientRequestsPath, false)
      : await requireServiceAdministrator(false);
  if (!session) return { message: "Vous n’avez pas accès à cette action." };

  const { supabase, user } = session;
  const { data: mission, error } = await supabase
    .from("service_mission_followup")
    .select("request_id")
    .eq("id", id)
    .eq(provider ? "is_provider" : client ? "is_client" : "is_admin", true)
    .maybeSingle();
  if (error || !mission?.request_id)
    return { message: "Cette mission est indisponible." };

  const file = form.get("evidence");
  const bucket = supabase.storage.from("service-evidence");
  let path: string | undefined;
  if (action === "SUBMIT" && file instanceof File && file.size > 0) {
    const extension = await privateUploadExtension(file, true);
    if (!extension)
      return {
        message:
          "Choisissez un PDF, JPEG, PNG ou WebP valide de 750 Kio maximum.",
      };
    path = `${user.id}/${id}/${crypto.randomUUID()}.${extension}`;
    const upload = await bucket.upload(path, file, {
      upsert: false,
      contentType: file.type,
    });
    if (upload.error)
      return { message: "La preuve n’a pas pu être transférée." };
  }

  const transition = await supabase.rpc("transition_service_mission", {
    mission_assignment_id: id,
    mission_action: action,
    completion_id: completionId ?? undefined,
    action_reason: parsed.data.reason || undefined,
    proof_path: path,
  });
  if (transition.error) {
    if (path) await bucket.remove([path]);
    return {
      message:
        transition.error.code === "23514"
          ? transition.error.message
          : "L’action n’a pas pu être enregistrée. Actualisez la page et réessayez.",
    };
  }

  const clientPath = `${clientRequestsPath}/${mission.request_id}`;
  const providerPath = `${assignedMissionsPath}/${id}`;
  const adminPath = `${adminMissionsPath}/${id}`;
  for (const route of [
    clientRequestsPath,
    clientPath,
    assignedMissionsPath,
    providerPath,
    adminMissionsPath,
    adminPath,
  ]) {
    revalidatePath(route);
  }
  redirect(
    `${provider ? providerPath : client ? clientPath : adminPath}?suivi=1#mission-${id}`,
  );
}

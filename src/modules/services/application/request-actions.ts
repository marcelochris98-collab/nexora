"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  adminRequestsPath,
  clientRequestsPath,
  newRequestPath,
} from "../domain/request";
import { requestSchema, type RequestState } from "../schemas/request";
import { getServiceClient, requireServiceAdministrator } from "./access";

function refreshRequestPages(id: string) {
  revalidatePath(clientRequestsPath);
  revalidatePath(`${clientRequestsPath}/${id}`);
  revalidatePath(adminRequestsPath);
  revalidatePath(`${adminRequestsPath}/${id}`);
}

export async function saveRequest(
  id: string,
  version: string | null,
  _state: RequestState,
  form: FormData,
): Promise<RequestState> {
  const detail = `${clientRequestsPath}/${id}`;
  const session = await getServiceClient(
    version ? `${detail}/modifier` : newRequestPath,
    false,
  );
  if (!session) return { message: "Un compte client actif est nécessaire." };

  const result = requestSchema.safeParse(Object.fromEntries(form));
  if (!result.success) {
    return {
      message: "Vérifiez les champs indiqués.",
      errors: z.flattenError(result.error).fieldErrors,
    };
  }

  const intent = form.get("intent");
  if (
    !z.guid().safeParse(id).success ||
    (intent !== "draft" && intent !== "submit")
  ) {
    return {
      message: "L’action demandée est indisponible. Actualisez la page.",
    };
  }

  const { error } = await session.supabase.rpc("save_service_request", {
    draft_id: id,
    fields: result.data,
    submit_request: intent === "submit",
    ...(version ? { expected_updated_at: version } : {}),
  });

  if (error?.code === "40001")
    return {
      message:
        "Ce brouillon a changé ou n’est plus modifiable. Revenez à sa fiche puis réessayez.",
    };
  if (error?.code === "23505") redirect(detail);
  if (error?.code === "42501")
    return {
      message:
        "Vérifiez vos droits et le rattachement à l’entreprise sélectionnée.",
    };
  if (error)
    return {
      message:
        "L’enregistrement a échoué. Vérifiez les informations puis réessayez.",
    };

  refreshRequestPages(id);
  redirect(
    `${detail}?confirmation=${intent === "submit" ? "soumission" : "brouillon"}`,
  );
}

export async function moderateRequest(
  id: string,
  target: "OPEN" | "REJECTED",
  _state: RequestState,
  form: FormData,
): Promise<RequestState> {
  const { supabase } = await requireServiceAdministrator(false);
  const reason = z
    .string()
    .trim()
    .max(2000)
    .safeParse(form.get("reason") ?? "");
  if (
    !z.guid().safeParse(id).success ||
    (target !== "OPEN" && target !== "REJECTED") ||
    !reason.success
  ) {
    return { message: "Vérifiez la décision et son motif." };
  }
  if (target === "REJECTED" && !reason.data)
    return { message: "Indiquez le motif de rejet." };
  const { error } = await supabase.rpc("transition_service_request", {
    request_id: id,
    target_status: target,
    ...(reason.data ? { reason: reason.data } : {}),
  });
  if (error?.code === "23514")
    return {
      message:
        "Cette demande ne peut plus recevoir cette décision. Actualisez sa fiche.",
    };
  if (error)
    return { message: "La décision n’a pas pu être enregistrée. Réessayez." };
  refreshRequestPages(id);
  redirect(
    `${adminRequestsPath}/${id}?confirmation=${target === "OPEN" ? "publication" : "rejet"}`,
  );
}

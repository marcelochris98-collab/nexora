"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSession } from "@/modules/identity/application/session";
import { missionsPath } from "../domain/catalog";
import { proposalFormPath, proposalsPath } from "../domain/proposal";
import { getProposalAccess } from "../infrastructure/provider-workspace";
import { proposalSchema, type ProposalState } from "../schemas/proposal";
import { getServiceProvider } from "./access";

export async function submitProposal(
  id: string,
  _previous: ProposalState,
  form: FormData,
): Promise<ProposalState> {
  if (
    !z.guid().safeParse(id).success ||
    form.get("confirmation") !== "envoyer"
  ) {
    return {
      message: "Vérifiez le récapitulatif avant d’envoyer votre proposition.",
    };
  }

  const { supabase } = await requireSession({
    readOnly: false,
    returnTo: proposalFormPath(id),
  });
  const parsed = proposalSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return {
      message: "Vérifiez les champs indiqués.",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const access = await getProposalAccess(supabase, id);
  if (access.reason === "ALREADY_SENT") {
    return {
      message: "Vous avez déjà envoyé une proposition pour cette mission.",
    };
  }
  if (access.reason !== "AVAILABLE" || !access.profile_id) {
    return {
      message:
        "Vérifiez que la mission est toujours ouverte et que votre profil prestataire est conforme.",
    };
  }

  const { data, error } = await supabase
    .from("service_proposals")
    .insert({
      request_id: id,
      provider_id: access.profile_id,
      ...parsed.data,
    })
    .select("id")
    .single();
  if (error?.code === "23505") {
    return {
      message: "Vous avez déjà envoyé une proposition pour cette mission.",
    };
  }
  if (error?.code === "42501")
    return {
      message:
        "Cette mission ne reçoit plus votre proposition. Actualisez la fiche.",
    };
  if (error)
    return {
      message: "L’envoi a échoué. Vérifiez les informations puis réessayez.",
    };

  revalidatePath(`${missionsPath}/${id}`);
  revalidatePath(proposalFormPath(id));
  revalidatePath(proposalsPath);
  redirect(`${proposalsPath}/${data.id}?confirmation=envoi`);
}

export async function withdrawProposal(id: string): Promise<ProposalState> {
  if (!z.guid().safeParse(id).success)
    return { message: "Cette proposition est inaccessible." };
  const path = `${proposalsPath}/${id}`;
  const session = await getServiceProvider(path, false);
  if (!session)
    return { message: "Un compte prestataire actif est nécessaire." };
  const { error } = await session.supabase.rpc("withdraw_service_proposal", {
    proposal_id: id,
  });
  if (error?.code === "42501")
    return {
      message:
        "Cette proposition ne peut plus être retirée. Actualisez sa fiche.",
    };
  if (error) return { message: "Le retrait a échoué. Réessayez." };

  revalidatePath(proposalsPath);
  revalidatePath(path);
  redirect(`${path}?confirmation=retrait`);
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { getConfirmedPublicAccount } from "@/modules/identity/application/public-account";
import { loginHref } from "@/modules/identity/schemas/login-return";
import { missionsPath } from "../domain/catalog";
import { proposalFormPath, proposalsPath } from "../domain/proposal";
import { getProposalAccess } from "../infrastructure/provider-workspace";

const actionClass = buttonVariants({
  className: "min-h-11 hover:bg-primary/90",
});
const secondaryClass = buttonVariants({
  variant: "outline",
  className: "min-h-11 w-fit",
});

export function ProposalAccessNotice({
  access,
}: {
  access: { reason: string; proposal_id: string | null };
}) {
  switch (access.reason) {
    case "ROLE_REQUIRED":
      return (
        <p className="text-sm leading-6">
          L’envoi d’une proposition est réservé aux comptes disposant du rôle
          Prestataire.
        </p>
      );
    case "ACTIVE_ACCOUNT_REQUIRED":
      return (
        <p className="text-sm leading-6">
          Un compte prestataire actif est nécessaire pour envoyer une
          proposition.
        </p>
      );
    case "OWN_REQUEST":
      return (
        <p className="text-sm leading-6">
          Vous êtes le client de cette mission. Seuls les autres prestataires
          peuvent y répondre.
        </p>
      );
    case "PROFILE_REQUIRED":
      return (
        <div className="grid gap-2">
          <p className="text-sm leading-6">
            Renseignez votre intitulé professionnel et votre disponibilité pour
            proposer vos services.
          </p>
          <Link href="/profil" className={secondaryClass}>
            Compléter mon profil
          </Link>
        </div>
      );
    case "ALREADY_SENT":
      return (
        <div className="grid gap-2">
          <p className="text-sm leading-6">
            Vous avez déjà envoyé une proposition pour cette mission.
          </p>
          <Link
            href={
              access.proposal_id
                ? `${proposalsPath}/${access.proposal_id}`
                : proposalsPath
            }
            className={secondaryClass}
          >
            Voir ma proposition
          </Link>
        </div>
      );
    default:
      return (
        <p className="text-sm leading-6">
          Cette mission ne reçoit plus de propositions.
        </p>
      );
  }
}

export async function MissionProposalAccess({
  id,
  requested,
}: {
  id: string;
  requested: boolean;
}) {
  const account = await getConfirmedPublicAccount();
  const formPath = proposalFormPath(id);
  if (!account) {
    const returnTo = `${missionsPath}/${id}?proposition=1`;
    if (requested) redirect(loginHref(returnTo));
    return (
      <div className="grid gap-2">
        <Link href={loginHref(returnTo)} className={actionClass}>
          Envoyer une proposition
        </Link>
        <p className="text-xs leading-5 text-muted-foreground">
          Connectez-vous pour proposer vos services.
        </p>
      </div>
    );
  }
  const access = await getProposalAccess(account.supabase, id);
  if (access.reason !== "AVAILABLE")
    return <ProposalAccessNotice access={access} />;
  if (requested) redirect(formPath);
  return (
    <Link
      href={formPath}
      className={buttonVariants({
        className: "min-h-11 w-full hover:bg-primary/90",
      })}
    >
      Envoyer une proposition
    </Link>
  );
}

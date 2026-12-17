import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/shared/page-header";
import { requireSession } from "@/modules/identity/application/session";
import { submitProposal } from "../application/proposal-actions";
import { missionsPath } from "../domain/catalog";
import { proposalFormPath } from "../domain/proposal";
import { getProposalAccess } from "../infrastructure/provider-workspace";
import { getPublicMission } from "../infrastructure/public-missions";
import { ProposalAccessNotice } from "./proposal-access";
import { ProposalEditor } from "./proposal-editor";
import { RequestBackLink, RequestLayout } from "./request-layout";

export async function ProposalFormPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.guid().safeParse(id).success) notFound();
  const mission = await getPublicMission(id);
  if (!mission) notFound();
  const { supabase } = await requireSession({
    readOnly: true,
    returnTo: proposalFormPath(id),
  });
  const access = await getProposalAccess(supabase, id);
  const profile =
    access.reason === "AVAILABLE"
      ? await supabase.rpc("read_own_professional_profile").maybeSingle()
      : null;
  if (profile?.error) throw profile.error;

  return (
    <RequestLayout>
      <RequestBackLink href={`${missionsPath}/${id}`}>
        Retour à la mission
      </RequestBackLink>
      <PageHeader
        title="Proposer vos services"
        description={mission.title}
        className="wrap-anywhere"
      />
      {profile?.data ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]">
          <ProposalEditor action={submitProposal.bind(null, id)} />
          <aside
            aria-labelledby="professional-preview"
            className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6"
          >
            <h2
              id="professional-preview"
              className="font-heading text-lg font-bold"
            >
              Aperçu de votre profil professionnel
            </h2>
            <p className="mt-3 font-semibold wrap-anywhere">
              {profile.data.headline}
            </p>
            {profile.data.bio && (
              <p className="mt-2 text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                {profile.data.bio}
              </p>
            )}
            <dl className="mt-4 text-sm">
              <dt className="font-semibold">Disponibilité</dt>
              <dd className="mt-1 wrap-anywhere">
                {profile.data.availability}
              </dd>
            </dl>
          </aside>
        </div>
      ) : (
        <section className="rounded-2xl border bg-card p-5">
          <ProposalAccessNotice
            access={
              access.reason === "AVAILABLE"
                ? { reason: "PROFILE_REQUIRED", proposal_id: null }
                : access
            }
          />
        </section>
      )}
    </RequestLayout>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { AdminLayout } from "@/components/layout/admin-layout";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireServiceAdministrator } from "../application/access";
import { proposalDuration, proposalStatusLabel } from "../domain/proposal";
import { adminRequestsPath, formatBudget, formatDate } from "../domain/request";
import {
  adminAssignmentsPath,
  adminComparisonPath,
  adminProposalsPath,
  adminShortlistsPath,
} from "../domain/selection";
import {
  listAdminServiceAssignments,
  listAdminServiceProposals,
  readAdminServiceProposal,
  type AdminServiceProposal,
} from "../infrastructure/admin-selection";
import { getRequest } from "../infrastructure/requests";
import { serviceExperienceSchema } from "../schemas/selection";
import { AssignmentFacts } from "./provider-missions";
import { RequestBackLink } from "./request-layout";
import {
  getPage,
  RequestPagination,
  RequestStatus,
  type RequestSearchParams,
} from "./request-list";
import { SelectionActions } from "./selection-actions";

type Database = Awaited<
  ReturnType<typeof requireServiceAdministrator>
>["supabase"];
const outline = buttonVariants({
  variant: "outline",
  className: "min-h-11 w-fit",
});

function Status({ status }: { status: string }) {
  return (
    <span className="w-fit rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
      {proposalStatusLabel(status)}
    </span>
  );
}

function ProposalFacts({ proposal }: { proposal: AdminServiceProposal }) {
  return (
    <dl className="grid grid-cols-2 gap-3 text-sm">
      <div>
        <dt className="text-muted-foreground">Montant proposé</dt>
        <dd className="font-semibold">
          {formatBudget(proposal.proposed_amount, proposal.proposed_amount)}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Durée estimée</dt>
        <dd className="font-semibold">
          {proposalDuration(proposal.estimated_duration_days)}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Envoyée le</dt>
        <dd className="font-semibold">{formatDate(proposal.created_at)}</dd>
      </div>
      {proposal.shortlisted_at && (
        <div>
          <dt className="text-muted-foreground">Présélectionnée le</dt>
          <dd className="font-semibold">
            {formatDate(proposal.shortlisted_at)}
          </dd>
        </div>
      )}
    </dl>
  );
}

async function AgreementSummary({
  supabase,
  proposal,
}: {
  supabase: Database;
  proposal: AdminServiceProposal;
}) {
  if (!proposal.agreement_id)
    return (
      <p className="text-sm text-muted-foreground">
        Accord commercial à documenter avant attribution.
      </p>
    );
  const evidence = proposal.evidence_path
    ? await supabase.storage
        .from("commercial-agreements")
        .createSignedUrl(proposal.evidence_path, 300, { download: true })
    : null;
  return (
    <section className="grid gap-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
      <h3 className="font-semibold">Accord commercial</h3>
      <p>
        Version {proposal.terms_version} · {proposal.commission_rate} %
      </p>
      <p>
        Signataire {proposal.signatory ?? "à vérifier"} · Payeur{" "}
        {proposal.payer ?? "à vérifier"}
      </p>
      {proposal.agreed_at && <p>Accord du {formatDate(proposal.agreed_at)}</p>}
      {evidence?.data ? (
        <a
          href={evidence.data.signedUrl}
          className="w-fit font-semibold text-primary underline underline-offset-4"
        >
          Télécharger la preuve
        </a>
      ) : proposal.evidence_path ? (
        <p className="text-muted-foreground">
          Preuve momentanément indisponible.
        </p>
      ) : null}
    </section>
  );
}

async function ComparisonCard({
  proposal,
  supabase,
  open,
}: {
  proposal: AdminServiceProposal;
  supabase: Database;
  open: boolean;
}) {
  const experiences = serviceExperienceSchema.parse(proposal.experiences);
  const selectable =
    open && ["PENDING", "SHORTLISTED"].includes(proposal.status);
  return (
    <article
      id={proposal.id}
      className="grid min-w-0 scroll-mt-6 content-start gap-4 rounded-xl border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-bold wrap-anywhere">
            {proposal.provider_name}
          </h2>
          <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
            {proposal.headline}
          </p>
        </div>
        <Status status={proposal.status} />
      </div>
      <ProposalFacts proposal={proposal} />
      <div className="border-t pt-3">
        <h3 className="text-sm font-semibold">Message de proposition</h3>
        <p className="mt-2 text-sm leading-6 wrap-anywhere whitespace-pre-wrap">
          {proposal.message}
        </p>
      </div>
      <details className="border-t pt-2">
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-primary">
          Profil professionnel
        </summary>
        <div className="grid gap-3 text-sm leading-6">
          <p className="wrap-anywhere">
            <strong>Disponibilité</strong> {proposal.availability}
          </p>
          {proposal.bio && (
            <p className="wrap-anywhere whitespace-pre-wrap">{proposal.bio}</p>
          )}
          <div>
            <h3 className="font-semibold">Compétences</h3>
            {proposal.skills?.length ? (
              <ul className="flex flex-wrap gap-2 pt-1">
                {proposal.skills.map((skill, index) => (
                  <li
                    key={`${index}-${skill}`}
                    className="rounded-md bg-muted px-2 py-0.5 wrap-anywhere"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">
                Aucune compétence renseignée.
              </p>
            )}
          </div>
          <div>
            <h3 className="font-semibold">Expériences</h3>
            {experiences.length ? (
              <ul className="divide-y">
                {experiences.map((entry, index) => (
                  <li
                    key={`${index}-${entry.started_on}`}
                    className="py-2 wrap-anywhere"
                  >
                    <p className="font-semibold">
                      {entry.position} · {entry.organization}
                    </p>
                    <p>
                      {formatDate(entry.started_on)} –{" "}
                      {entry.ended_on ? formatDate(entry.ended_on) : "En cours"}
                    </p>
                    {entry.description && (
                      <p className="whitespace-pre-wrap">{entry.description}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">
                Aucune expérience renseignée.
              </p>
            )}
          </div>
        </div>
      </details>
      {(selectable || proposal.agreement_id) && (
        <AgreementSummary supabase={supabase} proposal={proposal} />
      )}
      {selectable && (
        <SelectionActions key={proposal.status} proposal={proposal} />
      )}
    </article>
  );
}

const notices = {
  decision: "La décision sur la proposition a été enregistrée.",
  accord: "L’accord commercial a été enregistré.",
  attribution: "La mission a été attribuée.",
};

export async function AdminServiceComparison({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RequestSearchParams>;
}) {
  const { supabase } = await requireServiceAdministrator();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.guid().safeParse(id).success) notFound();
  const page = getPage(query.page);
  const [mission, listing] = await Promise.all([
    getRequest(supabase, id),
    listAdminServiceProposals(supabase, { mission: id, page }),
  ]);
  if (!mission) notFound();
  if (page > 1 && !listing.rows.length) redirect(adminComparisonPath(id));
  const focus = z.guid().safeParse(query.proposition);
  const extra =
    focus.success && !listing.rows.some((row) => row.id === focus.data)
      ? await readAdminServiceProposal(supabase, id, focus.data)
      : null;
  const rows = extra ? [extra, ...listing.rows] : listing.rows;
  const open = mission.status === "OPEN" && mission.published_at !== null;
  const confirmation =
    typeof query.confirmation === "string" &&
    Object.hasOwn(notices, query.confirmation)
      ? notices[query.confirmation as keyof typeof notices]
      : null;
  return (
    <AdminLayout current="demandes">
      <div className="grid gap-5">
        <RequestBackLink href={`${adminRequestsPath}/${id}`}>
          Retour à la demande
        </RequestBackLink>
        <PageHeader
          title="Comparer les propositions"
          description={mission.title}
          className="wrap-anywhere"
          actions={<RequestStatus status={mission.status} />}
        />
        {confirmation && (
          <p
            role="status"
            className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm font-semibold text-primary"
          >
            {confirmation}
          </p>
        )}
        {rows.length ? (
          <div className="grid gap-4 xl:grid-cols-2">
            {rows.map((proposal) => (
              <ComparisonCard
                key={proposal.id}
                proposal={proposal}
                supabase={supabase}
                open={open}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Aucune proposition reçue"
            description="Les propositions s’afficheront ici après leur envoi."
          />
        )}
        <RequestPagination
          path={adminComparisonPath(id)}
          page={page}
          count={listing.count}
          filters={{}}
        />
      </div>
    </AdminLayout>
  );
}

export async function AdminServiceProposals({
  searchParams,
  shortlisted = false,
}: {
  searchParams: Promise<RequestSearchParams>;
  shortlisted?: boolean;
}) {
  const { supabase } = await requireServiceAdministrator();
  const page = getPage((await searchParams).page);
  const path = shortlisted ? adminShortlistsPath : adminProposalsPath;
  const { rows, count } = await listAdminServiceProposals(supabase, {
    page,
    shortlisted,
  });
  if (page > 1 && !rows.length) redirect(path);
  return (
    <AdminLayout current={shortlisted ? "preselections" : "propositions"}>
      <div className="grid gap-5">
        <PageHeader
          title={shortlisted ? "Présélections" : "Propositions reçues"}
          description={
            shortlisted
              ? "Retrouvez les prestataires présélectionnés par demande."
              : "Ouvrez une demande pour comparer les prestataires et leurs propositions."
          }
        />
        {rows.length ? (
          <ul className="grid gap-4 xl:grid-cols-2">
            {rows.map((proposal) => (
              <li
                key={proposal.id}
                className="grid min-w-0 content-start gap-3 rounded-xl border bg-card p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-heading text-lg font-bold wrap-anywhere">
                    {proposal.request_title}
                  </h2>
                  <Status status={proposal.status} />
                </div>
                <p className="text-sm wrap-anywhere text-muted-foreground">
                  {proposal.provider_name} · {proposal.headline}
                </p>
                <ProposalFacts proposal={proposal} />
                <Link
                  href={`${adminComparisonPath(proposal.request_id)}?proposition=${proposal.id}#${proposal.id}`}
                  className={outline}
                >
                  Comparer les propositions
                  <span className="sr-only"> de {proposal.request_title}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={
              shortlisted ? "Aucune présélection" : "Aucune proposition reçue"
            }
            description="Les propositions apparaissent ici selon leur statut."
          />
        )}
        <RequestPagination path={path} page={page} count={count} filters={{}} />
      </div>
    </AdminLayout>
  );
}

export async function AdminServiceAssignments({
  searchParams,
}: {
  searchParams: Promise<RequestSearchParams>;
}) {
  const { supabase } = await requireServiceAdministrator();
  const page = getPage((await searchParams).page);
  const { rows, count } = await listAdminServiceAssignments(supabase, page);
  if (page > 1 && !rows.length) redirect(adminAssignmentsPath);
  return (
    <AdminLayout current="attributions">
      <div className="grid gap-5">
        <PageHeader
          title="Missions attribuées"
          description="Suivez les décisions d’attribution et les dates convenues."
        />
        {rows.length ? (
          <ul className="grid gap-4">
            {rows.map((assignment) => (
              <li
                key={assignment.id}
                className="grid min-w-0 gap-3 rounded-xl border bg-card p-5"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="font-heading text-lg font-bold wrap-anywhere">
                    {assignment.request_title}
                  </h2>
                  <RequestStatus status={assignment.status} />
                </div>
                <p className="text-sm wrap-anywhere text-muted-foreground">
                  Prestataire {assignment.provider_name}
                </p>
                <AssignmentFacts assignment={assignment} />
                <Link
                  href={`/admin/services/missions/${assignment.id}`}
                  className={outline}
                >
                  Suivre la mission
                </Link>
                <Link
                  href={`${adminComparisonPath(assignment.request_id)}?proposition=${assignment.proposal_id}#${assignment.proposal_id}`}
                  className={outline}
                >
                  Consulter l’attribution
                  <span className="sr-only">
                    {" "}
                    de {assignment.request_title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Aucune mission attribuée"
            description="Les prochaines décisions d’attribution s’afficheront ici."
          />
        )}
        <RequestPagination
          path={adminAssignmentsPath}
          page={page}
          count={count}
          filters={{}}
        />
      </div>
    </AdminLayout>
  );
}

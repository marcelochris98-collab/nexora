import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { EmptyState } from "@/components/shared/empty-state";
import { ModerationDialog } from "@/components/shared/moderation-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { getServiceProvider } from "../application/access";
import { withdrawProposal } from "../application/proposal-actions";
import { missionsPath } from "../domain/catalog";
import {
  proposalsPath,
  proposalDuration,
  proposalStatusLabel,
  proposalStatuses,
} from "../domain/proposal";
import { formatBudget, formatDate } from "../domain/request";
import {
  getProposal,
  listProposals,
  type ServiceProposal,
} from "../infrastructure/provider-workspace";
import { ProviderAccessRequired } from "./provider-layout";
import { RequestBackLink, RequestLayout } from "./request-layout";
import {
  getPage,
  listHref,
  RequestPagination,
  type RequestSearchParams,
} from "./request-list";

const outlineLink = buttonVariants({
  variant: "outline",
  className: "min-h-11",
});

function ProposalBadge({ status }: { status: string }) {
  const color =
    status === "REJECTED"
      ? "bg-destructive/10 text-destructive"
      : status === "PENDING"
        ? "bg-secondary/40 text-secondary-foreground"
        : status === "WITHDRAWN"
          ? "bg-muted text-muted-foreground"
          : "bg-primary/10 text-primary";
  return (
    <span
      className={`inline-block rounded-md px-2.5 py-1 text-xs font-semibold ${color}`}
    >
      {proposalStatusLabel(status)}
    </span>
  );
}

function WithdrawButton({ id }: { id: string }) {
  return (
    <ModerationDialog
      label="Retirer ma proposition"
      confirmationLabel="Confirmer le retrait"
      showReason={false}
      description="Votre proposition passera au statut Retirée. Une seule proposition est autorisée par mission."
      action={withdrawProposal.bind(null, id)}
    />
  );
}

function ProposalFacts({
  proposal,
}: {
  proposal: Pick<
    ServiceProposal,
    "proposed_amount" | "estimated_duration_days" | "created_at"
  >;
}) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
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
        <dt className="text-muted-foreground">Date d’envoi</dt>
        <dd className="font-semibold">
          <time dateTime={proposal.created_at}>
            {formatDate(proposal.created_at)}
          </time>
        </dd>
      </div>
    </dl>
  );
}

export async function ProviderProposals({
  searchParams,
}: {
  searchParams: Promise<RequestSearchParams>;
}) {
  const params = await searchParams;
  const statuses = Object.entries(proposalStatuses);
  const selected = statuses.find(([, value]) => value.filter === params.statut);
  const page = getPage(params.page);
  const filters = { statut: selected?.[1].filter ?? "" };
  const session = await getServiceProvider(
    listHref(proposalsPath, { ...filters, page: page > 1 ? String(page) : "" }),
  );
  if (!session) return <ProviderAccessRequired />;
  const { rows, count } = await listProposals(
    session.supabase,
    selected?.[0],
    page,
  );
  if (page > 1 && !rows.length) redirect(listHref(proposalsPath, filters));

  return (
    <RequestLayout>
      <RequestBackLink href="/espace">Mon espace</RequestBackLink>
      <PageHeader
        title="Mes propositions"
        description="Consultez vos propositions et suivez leur statut."
        actions={
          <Link href={missionsPath} className={outlineLink}>
            Voir les missions disponibles
          </Link>
        }
      />
      <nav
        aria-label="Filtrer mes propositions"
        className="flex flex-wrap gap-2"
      >
        {[
          { filter: "", label: "Toutes mes propositions" },
          ...Object.values(proposalStatuses),
        ].map(({ filter, label }) => (
          <Link
            key={filter}
            href={listHref(proposalsPath, { statut: filter })}
            aria-current={filter === filters.statut ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-lg border bg-card px-3 text-sm font-medium hover:border-primary aria-[current=page]:border-primary aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary"
          >
            {label}
          </Link>
        ))}
      </nav>
      {rows.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {rows.map((proposal) => (
            <li
              key={proposal.id}
              className="grid min-w-0 content-start gap-4 rounded-xl border bg-card p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-heading text-lg font-bold wrap-anywhere">
                  {proposal.request_title}
                </h2>
                <ProposalBadge status={proposal.status} />
              </div>
              <ProposalFacts proposal={proposal} />
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`${proposalsPath}/${proposal.id}`}
                  className={outlineLink}
                >
                  Consulter
                  <span className="sr-only"> {proposal.request_title}</span>
                </Link>
                {proposal.status === "PENDING" && (
                  <WithdrawButton id={proposal.id} />
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<ClipboardList className="size-5" />}
          title={
            selected
              ? "Aucune proposition dans ce statut"
              : "Vous n’avez pas encore envoyé de proposition"
          }
          description={
            selected
              ? "Consultez toutes vos propositions ou changez de filtre."
              : "Explorez les missions ouvertes et proposez vos services sur une mission adaptée à votre profil."
          }
          action={
            <Link
              href={selected ? proposalsPath : missionsPath}
              className={outlineLink}
            >
              {selected ? "Toutes mes propositions" : "Explorer les missions"}
            </Link>
          }
        />
      )}
      <RequestPagination
        page={page}
        count={count}
        path={proposalsPath}
        filters={filters}
      />
    </RequestLayout>
  );
}

export async function ProviderProposalDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RequestSearchParams>;
}) {
  const { id } = await params;
  if (!z.guid().safeParse(id).success) notFound();
  const session = await getServiceProvider(`${proposalsPath}/${id}`);
  if (!session) return <ProviderAccessRequired />;
  const proposal = await getProposal(session.supabase, id);
  if (!proposal) notFound();
  const { confirmation } = await searchParams;
  const message =
    confirmation === "retrait" && proposal.status === "WITHDRAWN"
      ? "Votre proposition a été retirée."
      : confirmation === "envoi" && proposal.status === "PENDING"
        ? "Votre proposition a été envoyée."
        : null;

  return (
    <RequestLayout>
      <RequestBackLink href={proposalsPath}>Mes propositions</RequestBackLink>
      <PageHeader
        title={proposal.request_title}
        className="wrap-anywhere"
        actions={<ProposalBadge status={proposal.status} />}
      />
      {message && (
        <p
          role="status"
          className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm font-semibold text-primary"
        >
          {message}
        </p>
      )}
      <section className="grid min-w-0 gap-4 rounded-xl border bg-card p-5 sm:p-6">
        <h2 className="font-heading text-xl font-bold">Votre proposition</h2>
        <ProposalFacts proposal={proposal} />
        <div className="border-t pt-4">
          <h3 className="text-sm font-semibold">Message de présentation</h3>
          <p className="mt-2 leading-7 wrap-anywhere whitespace-pre-wrap">
            {proposal.message}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {proposal.request_status === "OPEN" && (
            <Link
              href={`${missionsPath}/${proposal.request_id}`}
              className={outlineLink}
            >
              Voir la mission
            </Link>
          )}
          {proposal.status === "PENDING" && <WithdrawButton id={id} />}
        </div>
      </section>
    </RequestLayout>
  );
}

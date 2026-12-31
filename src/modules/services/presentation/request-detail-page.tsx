import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminLayout } from "@/components/layout/admin-layout";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { ModerationDialog } from "@/components/shared/moderation-dialog";
import {
  getServiceClient,
  requireServiceAdministrator,
} from "../application/access";
import { moderateRequest } from "../application/request-actions";
import {
  adminRequestsPath,
  clientRequestsPath,
  formatBudget,
  formatDate,
  statusLabel,
  workModeLabel,
} from "../domain/request";
import { adminComparisonPath } from "../domain/selection";
import { getClientMissions } from "../infrastructure/mission-followup";
import {
  getRequest,
  requestHistory,
  type ServiceRequest,
} from "../infrastructure/requests";
import { MissionProgress } from "./mission-followup";
import {
  ClientAccessRequired,
  RequestBackLink,
  RequestLayout,
} from "./request-layout";
import { RequestStatus, type RequestSearchParams } from "./request-list";

function RequestContent({
  request,
  admin,
}: {
  request: ServiceRequest;
  admin: boolean;
}) {
  const details = [
    ["Budget", formatBudget(request.budget_min, request.budget_max)],
    ["Localisation", request.location_name ?? "Non renseignée"],
    [
      "Mode de travail",
      request.work_mode ? workModeLabel(request.work_mode) : "Non renseigné",
    ],
    [
      "Date limite",
      request.deadline ? formatDate(request.deadline) : "Non renseignée",
    ],
    [
      "Débutants",
      request.beginner_accepted === null
        ? "Non précisé"
        : request.beginner_accepted
          ? "Acceptés"
          : "Non acceptés",
    ],
    ["Création", request.created_at && formatDate(request.created_at)],
    ["Publication", request.published_at && formatDate(request.published_at)],
    ["Entreprise associée", request.company_name],
    ["Client", admin ? request.client_name : null],
  ];
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(12rem,17rem)]">
      <section className="min-w-0 rounded-xl border bg-card p-5 sm:p-6">
        <h2 className="font-heading text-xl font-semibold">
          Description de la prestation
        </h2>
        <p className="mt-3 leading-7 wrap-anywhere whitespace-pre-wrap">
          {request.description}
        </p>
        {request.expected_deliverables && (
          <>
            <h3 className="mt-6 font-heading text-base font-semibold">
              Livrables attendus
            </h3>
            <p className="mt-2 leading-7 wrap-anywhere whitespace-pre-wrap">
              {request.expected_deliverables}
            </p>
          </>
        )}
      </section>
      <section className="min-w-0 rounded-xl border bg-card p-5">
        <h2 className="font-heading text-lg font-semibold">Informations</h2>
        <dl className="mt-3 grid gap-3 text-sm">
          {details
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div
                key={label}
                className="grid gap-1 border-b pb-2 last:border-0 last:pb-0"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium wrap-anywhere">{value}</dd>
              </div>
            ))}
        </dl>
      </section>
    </div>
  );
}

const confirmations: Record<string, { status: string; message: string }> = {
  brouillon: { status: "DRAFT", message: "Votre brouillon a été enregistré." },
  soumission: {
    status: "SUBMITTED",
    message:
      "Votre demande a été soumise. L’équipe Nexora va la vérifier avant sa publication.",
  },
  publication: {
    status: "OPEN",
    message: "La demande a été validée et publiée.",
  },
  rejet: {
    status: "REJECTED",
    message:
      "La demande a été rejetée et le motif est visible dans l’historique.",
  },
};

export async function RequestDetailPage({
  params,
  searchParams,
  admin = false,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RequestSearchParams>;
  admin?: boolean;
}) {
  const { id } = await params;
  if (!z.guid().safeParse(id).success) notFound();
  const root = admin ? adminRequestsPath : clientRequestsPath;
  const session = admin
    ? await requireServiceAdministrator()
    : await getServiceClient(`${root}/${id}`);
  if (!session) return <ClientAccessRequired />;
  const request = await getRequest(
    session.supabase,
    id,
    admin ? undefined : session.user.id,
  );
  if (!request) notFound();
  const [history, assignments] = await Promise.all([
    requestHistory(session.supabase, id),
    admin ? [] : getClientMissions(session.supabase, id),
  ]);
  const { confirmation, suivi } = await searchParams;
  const confirmed =
    typeof confirmation === "string" &&
    Object.hasOwn(confirmations, confirmation)
      ? confirmations[confirmation]
      : null;
  const message =
    confirmed?.status === request.status ? confirmed?.message : null;
  const content = (
    <>
      <RequestBackLink href={root}>
        {admin ? "Toutes les demandes" : "Mes demandes"}
      </RequestBackLink>
      <PageHeader
        className="wrap-anywhere"
        title={request.title ?? "Demande de prestation"}
        description={request.category_name ?? undefined}
        actions={
          <>
            <RequestStatus status={request.status} />
            {admin && (
              <Link
                href={adminComparisonPath(id)}
                className={buttonVariants({
                  variant: "outline",
                  className: "min-h-11",
                })}
              >
                Comparer les propositions
              </Link>
            )}
          </>
        }
      />
      {message && (
        <p
          role="status"
          className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm font-medium text-primary"
        >
          {message}
        </p>
      )}
      {admin && request.status === "SUBMITTED" && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5">
          <div>
            <h2 className="font-heading text-lg font-semibold">
              Décision de modération
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Vérifiez le contenu de la demande avant de décider de sa
              publication.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ModerationDialog
              label="Valider la demande"
              confirmationLabel="Publier la demande"
              primary
              description="La publication rendra cette demande visible dans les résultats publics de Nexora."
              action={moderateRequest.bind(null, id, "OPEN")}
            />
            <ModerationDialog
              label="Rejeter la demande"
              requiresReason
              description="Le motif de rejet sera visible par le client dans l’historique de sa demande."
              action={moderateRequest.bind(null, id, "REJECTED")}
            />
          </div>
        </section>
      )}
      {!admin && request.status === "DRAFT" && (
        <Link
          className={buttonVariants({ className: "min-h-11 w-fit" })}
          href={`${root}/${id}/modifier`}
        >
          Modifier ou soumettre
        </Link>
      )}
      <RequestContent request={request} admin={admin} />
      {assignments.length > 0 && (
        <section className="grid gap-4 rounded-xl border bg-card p-5 sm:p-6">
          <h2 className="font-heading text-xl font-semibold">
            Attributions de la mission
          </h2>
          <ul className="grid gap-4">
            {assignments.map((assignment) => (
              <li key={assignment.id}>
                <MissionProgress
                  mission={assignment}
                  role="client"
                  supabase={session.supabase}
                  saved={suivi === "1"}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section
        id="historique-mission"
        className="scroll-mt-6 rounded-xl border bg-card p-5 sm:p-6"
      >
        <h2 className="font-heading text-xl font-semibold">Historique</h2>
        {history.length ? (
          <ol className="mt-3 divide-y">
            {history.map((event) => (
              <li key={event.id} className="grid gap-1 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {event.previous_status &&
                    event.previous_status !== event.new_status
                      ? `${statusLabel(event.previous_status)} → `
                      : ""}
                    {statusLabel(event.new_status)}
                  </p>
                  <time
                    dateTime={event.created_at}
                    className="text-sm text-muted-foreground"
                  >
                    {formatDate(event.created_at)}
                  </time>
                </div>
                {event.reason && (
                  <p className="text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                    {event.reason}
                  </p>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Aucun changement de statut enregistré.
          </p>
        )}
      </section>
    </>
  );
  return admin ? (
    <AdminLayout current="demandes">
      <div className="grid gap-5">{content}</div>
    </AdminLayout>
  ) : (
    <RequestLayout>{content}</RequestLayout>
  );
}

import { commissionPath, states, money } from "@/modules/business/commissions";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminLayout } from "@/components/layout/admin-layout";
import { AdminReference } from "@/modules/career/presentation/admin-reference";
import { EmptyState } from "@/components/shared/empty-state";
import { ModerationDialog } from "@/components/shared/moderation-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  getServiceProvider,
  requireServiceAdministrator,
} from "../application/access";
import { transitionMission } from "../application/mission-actions";
import {
  adminMissionsPath,
  confirmationLabel,
  confirmationStates,
  missionStates,
  type MissionAction,
} from "../domain/mission-followup";
import { assignedMissionsPath } from "../domain/proposal";
import { formatBudget, formatDate, statusLabel } from "../domain/request";
import {
  getMission,
  listCompletions,
  listMissions,
  type MissionFollowup,
} from "../infrastructure/mission-followup";
import { requestHistory } from "../infrastructure/requests";
import { AssignmentFacts } from "./provider-missions";
import { ProviderAccessRequired } from "./provider-layout";
import { RequestBackLink, RequestLayout } from "./request-layout";
import {
  filterControl,
  getPage,
  RequestPagination,
  RequestStatus,
  type RequestSearchParams,
} from "./request-list";

const actionContent = {
  START: ["Démarrer la mission", "Le début de la mission sera enregistré."],
  SUBMIT: [
    "Déclarer la mission réalisée",
    "Le client pourra examiner votre déclaration et confirmer la réalisation.",
  ],
  CONFIRM: [
    "Confirmer la réalisation",
    "Votre décision sera enregistrée. L’équipe Nexora pourra ensuite clôturer la mission.",
  ],
  REJECT: [
    "Rejeter la réalisation",
    "Indiquez les éléments que le prestataire doit corriger.",
  ],
  DISPUTE: [
    "Signaler un problème",
    "Décrivez le désaccord pour permettre à Nexora d’examiner la mission.",
  ],
  RETURN: [
    "Rouvrir la mission",
    "Le prestataire pourra soumettre une nouvelle déclaration après correction.",
  ],
  CANCEL: [
    "Annuler la mission",
    "La mission sera arrêtée et le motif restera visible dans son historique.",
  ],
  CLOSE: [
    "Clôturer la mission",
    "La confirmation du client sera conservée dans l’historique de la mission.",
  ],
} as const;

type Role = "provider" | "client" | "admin";

function availableActions(
  mission: MissionFollowup,
  role: Role,
  hasDeclaration: boolean,
): MissionAction[] {
  const { status, completion_status: confirmation } = mission;
  if (role === "provider") {
    if (status === "ASSIGNED") return ["START"];
    if (
      status === "IN_PROGRESS" &&
      (!hasDeclaration || confirmation === "REJECTED")
    )
      return ["SUBMIT"];
  }
  if (
    role === "client" &&
    status === "IN_PROGRESS" &&
    hasDeclaration &&
    confirmation === "PENDING"
  ) {
    return ["CONFIRM", "REJECT", "DISPUTE"];
  }
  if (role === "admin") {
    if (status === "DISPUTED") return ["RETURN", "CANCEL"];
    if (
      status === "IN_PROGRESS" &&
      hasDeclaration &&
      confirmation === "CONFIRMED"
    )
      return ["CLOSE"];
    if (
      status === "ASSIGNED" ||
      (status === "IN_PROGRESS" &&
        (!hasDeclaration || confirmation === "REJECTED"))
    )
      return ["CANCEL"];
  }
  return [];
}

export async function MissionProgress({
  mission,
  role,
  supabase,
  saved = false,
}: {
  mission: MissionFollowup;
  role: Role;
  supabase: Parameters<typeof listCompletions>[0];
  saved?: boolean;
}) {
  const id = mission.id;
  if (!id) return null;
  const [declarations, summary] = await Promise.all([
    listCompletions(supabase, id),
    supabase.rpc("read_mission_commission", { p_assignment: id }).maybeSingle(),
  ]);
  const commission = summary.data;
  const latest = declarations[0];
  const actions = availableActions(mission, role, Boolean(latest));

  return (
    <section
      id={`mission-${mission.id}`}
      className="grid scroll-mt-6 gap-4 rounded-xl border bg-card p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold">
          Suivi de la mission
        </h2>
        <RequestStatus status={mission.status} />
      </div>
      <AssignmentFacts assignment={mission} />
      {summary.error && <p role="alert">Suivi de commission indisponible.</p>}
      {commission && (
        <div className="rounded-lg bg-muted p-3 text-sm">
          <h3 className="font-semibold">
            Commission · {states[commission.state]}
          </h3>
          <p>
            {commission.payer} · {commission.rate} % ·{" "}
            {money(commission.amount)}
          </p>
          <p>
            Reçu : {money(commission.received)} · Solde :{" "}
            {money(commission.amount - commission.received)}
          </p>
        </div>
      )}
      {role === "admin" && mission.status !== "CANCELLED" && (
        <Link
          className="font-semibold text-primary underline"
          href={commissionPath + "?id=" + id}
        >
          Suivre la commission
        </Link>
      )}
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Client</dt>
          <dd className="font-semibold wrap-anywhere">{mission.client_name}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Prestataire</dt>
          <dd className="font-semibold wrap-anywhere">
            {mission.provider_name}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Démarrage effectif</dt>
          <dd className="font-semibold">
            {mission.actual_started_at
              ? formatDate(mission.actual_started_at)
              : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Confirmation</dt>
          <dd className="font-semibold">
            {latest
              ? confirmationLabel(mission.completion_status)
              : "Aucune déclaration"}
          </dd>
        </div>
      </dl>
      <a
        className="w-fit text-sm font-semibold text-primary underline"
        href="#historique-mission"
      >
        Consulter l’historique
      </a>
      {saved && (
        <p
          role="status"
          className="rounded-lg bg-primary/10 p-3 text-sm text-primary"
        >
          Le suivi de la mission a été mis à jour.
        </p>
      )}
      <div className="border-t pt-4">
        <h3 className="font-heading font-semibold">
          Déclarations de réalisation
        </h3>
        {latest ? (
          <ol className="mt-2 divide-y">
            {declarations.map((record) => (
              <li key={record.id} className="grid gap-1 py-3 text-sm">
                <p>
                  Déclaration du{" "}
                  <time dateTime={record.submitted_at}>
                    {formatDate(record.submitted_at)}
                  </time>{" "}
                  ·{" "}
                  {record.decision === "REJECTED"
                    ? "Rejetée par le client"
                    : confirmationLabel(record.decision)}
                </p>
                {record.decided_at && (
                  <p className="text-muted-foreground">
                    Décision du {formatDate(record.decided_at)}
                  </p>
                )}
                {record.reason && (
                  <p className="wrap-anywhere whitespace-pre-wrap">
                    {record.reason}
                  </p>
                )}
                {record.proof ? (
                  <a
                    className="w-fit py-2 font-semibold text-primary underline"
                    href={record.proof}
                  >
                    Télécharger la preuve
                  </a>
                ) : (
                  record.hasProof && (
                    <p>
                      Le lien de téléchargement est indisponible. Actualisez la
                      page pour réessayer.
                    </p>
                  )
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Aucune réalisation soumise pour cette mission.
          </p>
        )}
      </div>
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <ModerationDialog
              key={action}
              label={actionContent[action][0]}
              description={actionContent[action][1]}
              confirmationLabel={
                action === "SUBMIT" ? "Envoyer la déclaration" : "Confirmer"
              }
              primary={
                action === "START" ||
                action === "SUBMIT" ||
                action === "CONFIRM" ||
                action === "CLOSE"
              }
              showReason={["REJECT", "DISPUTE", "RETURN", "CANCEL"].includes(
                action,
              )}
              requiresReason
              action={transitionMission.bind(
                null,
                id,
                action,
                latest?.id ?? null,
              )}
            >
              {action === "SUBMIT" && (
                <label className="grid gap-2 text-sm font-medium">
                  Preuve facultative (PDF, JPEG, PNG ou WebP, 750 Kio max.)
                  <input
                    className="w-full text-sm"
                    type="file"
                    name="evidence"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                  />
                </label>
              )}
            </ModerationDialog>
          ))}
        </div>
      )}
    </section>
  );
}

type DetailProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<RequestSearchParams>;
};

export async function MissionFollowupDetail({
  params,
  searchParams,
  admin = false,
}: DetailProps & { admin?: boolean }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.guid().safeParse(id).success) notFound();
  const root = admin ? adminMissionsPath : assignedMissionsPath;
  const session = admin
    ? await requireServiceAdministrator()
    : await getServiceProvider(`${root}/${id}`);
  if (!session) return <ProviderAccessRequired />;
  const mission = await getMission(
    session.supabase,
    id,
    admin ? "is_admin" : "is_provider",
  );
  if (!mission?.request_id) notFound();
  const history = await requestHistory(session.supabase, mission.request_id);

  const content = (
    <>
      <RequestBackLink href={root}>
        {admin ? "Suivi des missions" : "Mes missions"}
      </RequestBackLink>
      <PageHeader
        title={mission.request_title ?? "Mission"}
        className="wrap-anywhere"
      />
      <section className="grid gap-3 rounded-xl border bg-card p-5 whitespace-pre-wrap wrap-anywhere">
        <h2 className="font-heading text-lg font-semibold">
          Description de la mission
        </h2>
        <p>{mission.description}</p>
        {mission.expected_deliverables && (
          <>
            <h3 className="font-heading font-semibold">Livrables attendus</h3>
            <p>{mission.expected_deliverables}</p>
          </>
        )}
      </section>
      <MissionProgress
        mission={mission}
        role={admin ? "admin" : "provider"}
        supabase={session.supabase}
        saved={query.suivi === "1"}
      />
      {admin && (
        <AdminReference
          supabase={session.supabase}
          assignmentId={mission.id}
          missionId={id}
        />
      )}
      <section
        id="historique-mission"
        className="grid scroll-mt-6 gap-3 rounded-xl border bg-card p-5"
      >
        <h2 className="font-heading text-lg font-semibold">Historique</h2>
        <ol className="grid gap-3 text-sm">
          {history
            .filter((event) => event.previous_status !== event.new_status)
            .map((event) => (
              <li key={event.id} className="border-l-2 border-primary/30 pl-3">
                <time
                  dateTime={event.created_at}
                  className="text-muted-foreground"
                >
                  {formatDate(event.created_at)}
                </time>
                <p className="font-semibold">{statusLabel(event.new_status)}</p>
                {event.reason && (
                  <p className="whitespace-pre-wrap wrap-anywhere">
                    {event.reason}
                  </p>
                )}
              </li>
            ))}
        </ol>
      </section>
    </>
  );
  return admin ? (
    <AdminLayout current="missions">
      <div className="grid gap-5">{content}</div>
    </AdminLayout>
  ) : (
    <RequestLayout>{content}</RequestLayout>
  );
}

function selected(value: string | string[] | undefined, options: object) {
  return typeof value === "string" && Object.hasOwn(options, value)
    ? value
    : "";
}

export async function AdminMissionFollowup({
  searchParams,
}: {
  searchParams: Promise<RequestSearchParams>;
}) {
  const { supabase } = await requireServiceAdministrator();
  const params = await searchParams;
  const page = getPage(params.page);
  const filters = {
    q: typeof params.q === "string" ? params.q.trim().slice(0, 100) : "",
    statut: selected(params.statut, missionStates),
    confirmation: selected(params.confirmation, confirmationStates),
  };
  const { rows, count } = await listMissions(supabase, page, filters);
  return (
    <AdminLayout current="missions">
      <div className="grid gap-5">
        <PageHeader
          title="Suivi des missions"
          description="Consultez les déclarations, les décisions des clients et les clôtures."
        />
        <form className="grid items-end gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className="grid gap-1 text-sm font-medium">
            Intitulé
            <input
              name="q"
              maxLength={100}
              defaultValue={filters.q}
              className={filterControl}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Statut de la mission
            <select
              name="statut"
              defaultValue={filters.statut}
              className={filterControl}
            >
              <option value="">Tous les statuts</option>
              {Object.entries(missionStates).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Confirmation
            <select
              name="confirmation"
              defaultValue={filters.confirmation}
              className={filterControl}
            >
              <option value="">Toutes</option>
              {Object.entries(confirmationStates).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" className="min-h-11">
            Filtrer
          </Button>
        </form>
        {rows.length ? (
          <div
            className="overflow-x-auto rounded-xl border bg-card"
            tabIndex={0}
            role="region"
            aria-label="Tableau des missions"
          >
            <table className="w-full min-w-[55rem] text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  {[
                    "Mission",
                    "Client",
                    "Prestataire",
                    "Montant convenu",
                    "Attribution",
                    "Dates prévues",
                    "Statut",
                    "Confirmation",
                  ].map((label) => (
                    <th key={label} scope="col" className="p-3 font-semibold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((mission) => (
                  <tr key={mission.id} className="align-top">
                    <th scope="row" className="p-3 font-semibold">
                      <Link
                        className="text-primary underline"
                        href={`${adminMissionsPath}/${mission.id}`}
                      >
                        {mission.request_title}
                      </Link>
                    </th>
                    <td className="p-3">{mission.client_name}</td>
                    <td className="p-3">{mission.provider_name}</td>
                    <td className="p-3">
                      {formatBudget(
                        mission.agreed_amount,
                        mission.agreed_amount,
                      )}
                    </td>
                    <td className="p-3">
                      {mission.assigned_at
                        ? formatDate(mission.assigned_at)
                        : "—"}
                    </td>
                    <td className="p-3">
                      {mission.started_at
                        ? formatDate(mission.started_at)
                        : "—"}{" "}
                      →{" "}
                      {mission.expected_end_at
                        ? formatDate(mission.expected_end_at)
                        : "—"}
                    </td>
                    <td className="p-3">
                      <RequestStatus status={mission.status} />
                    </td>
                    <td className="p-3">
                      {confirmationLabel(mission.completion_status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Aucune mission trouvée"
            description="Les missions correspondant aux filtres apparaîtront ici."
          />
        )}
        <RequestPagination
          page={page}
          count={count}
          path={adminMissionsPath}
          filters={filters}
        />
      </div>
    </AdminLayout>
  );
}

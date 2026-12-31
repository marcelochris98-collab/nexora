import { BriefcaseBusiness } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { getServiceProvider } from "../application/access";
import { missionsPath } from "../domain/catalog";
import { assignedMissionsPath } from "../domain/proposal";
import { formatBudget, formatDate } from "../domain/request";
import {
  listProviderAssignments,
  type ServiceAssignment,
} from "../infrastructure/provider-workspace";
import { ProviderAccessRequired } from "./provider-layout";
import { RequestBackLink, RequestLayout } from "./request-layout";
import {
  getPage,
  RequestPagination,
  RequestStatus,
  type RequestSearchParams,
} from "./request-list";

export function AssignmentFacts({
  assignment,
}: {
  assignment: Pick<
    ServiceAssignment,
    "assigned_at" | "agreed_amount" | "started_at" | "expected_end_at"
  >;
}) {
  const dates = [
    ["Date d’attribution", assignment.assigned_at],
    ["Date de début", assignment.started_at],
    ["Fin prévue", assignment.expected_end_at],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
      <div>
        <dt className="text-muted-foreground">Montant convenu</dt>
        <dd className="font-semibold">
          {formatBudget(assignment.agreed_amount, assignment.agreed_amount)}
        </dd>
      </div>
      {dates.map(([label, value]) => (
        <div key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-semibold">
            {value ? (
              <time dateTime={value}>{formatDate(value)}</time>
            ) : (
              "Non renseignée"
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export async function ProviderMissions({
  searchParams,
}: {
  searchParams: Promise<RequestSearchParams>;
}) {
  const page = getPage((await searchParams).page);
  const session = await getServiceProvider(
    page > 1 ? `${assignedMissionsPath}?page=${page}` : assignedMissionsPath,
  );
  if (!session) return <ProviderAccessRequired />;
  const { rows, count } = await listProviderAssignments(session.supabase, page);
  if (page > 1 && !rows.length) redirect(assignedMissionsPath);

  return (
    <RequestLayout>
      <RequestBackLink href="/espace">Mon espace</RequestBackLink>
      <PageHeader
        title="Mes missions"
        description="Retrouvez les missions qui vous ont été attribuées."
      />
      {rows.length ? (
        <ul className="grid gap-4">
          {rows.map((assignment) => (
            <li
              key={assignment.id}
              className="grid min-w-0 gap-4 rounded-xl border bg-card p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-heading text-lg font-bold wrap-anywhere">
                  {assignment.request_title}
                </h2>
                <RequestStatus status={assignment.status} />
              </div>
              <AssignmentFacts assignment={assignment} />
              <Link
                className="w-fit text-sm font-semibold text-primary underline"
                href={`${assignedMissionsPath}/${assignment.id}`}
              >
                Suivre la mission
                <span className="sr-only"> {assignment.request_title}</span>
              </Link>
              <details className="border-t pt-2">
                <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-primary">
                  Détails de la mission
                </summary>
                <p className="text-sm leading-6 wrap-anywhere whitespace-pre-wrap">
                  {assignment.description}
                </p>
                {assignment.expected_deliverables && (
                  <>
                    <h3 className="mt-3 text-sm font-semibold">
                      Livrables attendus
                    </h3>
                    <p className="mt-1 text-sm leading-6 wrap-anywhere whitespace-pre-wrap">
                      {assignment.expected_deliverables}
                    </p>
                  </>
                )}
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Aucune mission attribuée"
          description="Vos missions apparaîtront ici après leur attribution."
          icon={<BriefcaseBusiness className="size-5" />}
          action={
            <Link
              href={missionsPath}
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11",
              })}
            >
              Explorer les missions
            </Link>
          }
        />
      )}
      <RequestPagination
        page={page}
        count={count}
        path={assignedMissionsPath}
        filters={{}}
      />
    </RequestLayout>
  );
}

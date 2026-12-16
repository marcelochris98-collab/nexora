import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { getServiceClient } from "../application/access";
import { clientFilters, clientRequestsPath } from "../domain/request";
import { listRequests } from "../infrastructure/requests";
import {
  ClientAccessRequired,
  NewRequestLink,
  RequestBackLink,
  RequestLayout,
} from "./request-layout";
import {
  getPage,
  listHref,
  RequestCards,
  RequestPagination,
  type RequestSearchParams,
} from "./request-list";

export async function ClientRequestsPage({
  searchParams,
}: {
  searchParams: Promise<RequestSearchParams>;
}) {
  const params = await searchParams;
  const selected = clientFilters.find(({ code }) => code === params.statut);
  const page = getPage(params.page);
  const filters = { statut: selected?.code ?? "" };
  const session = await getServiceClient(
    listHref(clientRequestsPath, {
      ...filters,
      page: page > 1 ? String(page) : "",
    }),
  );
  if (!session) return <ClientAccessRequired />;
  const { rows, count } = await listRequests(session.supabase, {
    owner: session.user.id,
    statuses: selected?.statuses ?? [],
    page,
  });
  if (page > 1 && !rows.length) redirect(listHref(clientRequestsPath, filters));

  return (
    <RequestLayout>
      <RequestBackLink href="/espace">Mon espace</RequestBackLink>
      <PageHeader
        title="Mes demandes"
        description="Retrouvez vos brouillons et suivez l’avancement de vos demandes de prestations."
        actions={<NewRequestLink />}
      />
      <nav aria-label="Filtrer mes demandes" className="flex flex-wrap gap-2">
        {[{ code: "", label: "Toutes mes demandes" }, ...clientFilters].map(
          ({ code, label }) => (
            <Link
              key={code}
              href={listHref(clientRequestsPath, { statut: code })}
              aria-current={code === filters.statut ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-lg border bg-card px-3 text-sm font-medium hover:border-primary aria-[current=page]:border-primary aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary"
            >
              {label}
            </Link>
          ),
        )}
      </nav>
      {rows.length ? (
        <RequestCards rows={rows} path={clientRequestsPath} />
      ) : (
        <EmptyState
          icon={<ClipboardList />}
          title={
            count || selected
              ? "Aucune demande ici"
              : "Vous n’avez pas encore de demande"
          }
          description={
            count || selected
              ? "Consultez toutes vos demandes ou changez de filtre."
              : "Décrivez votre besoin pour lancer votre première demande de prestation."
          }
          action={
            count || selected ? (
              <Link
                href={clientRequestsPath}
                className="font-semibold text-primary underline underline-offset-4"
              >
                Toutes mes demandes
              </Link>
            ) : (
              <NewRequestLink label="Déposer ma première demande" />
            )
          }
        />
      )}
      <RequestPagination
        page={page}
        count={count}
        path={clientRequestsPath}
        filters={filters}
      />
    </RequestLayout>
  );
}

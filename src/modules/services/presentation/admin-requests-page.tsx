import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AdminLayout } from "@/components/layout/admin-layout";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { requireServiceAdministrator } from "../application/access";
import { adminRequestsPath, requestStatuses } from "../domain/request";
import { listRequests, requestCategories } from "../infrastructure/requests";
import {
  filterControl,
  getPage,
  listHref,
  RequestPagination,
  RequestTable,
  type RequestSearchParams,
} from "./request-list";

export async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<RequestSearchParams>;
}) {
  const session = await requireServiceAdministrator();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 250) : "";
  const statut =
    typeof params.statut === "string" &&
    Object.hasOwn(requestStatuses, params.statut)
      ? params.statut
      : "";
  const validatedCategory = z.guid().safeParse(params.categorie);
  const categorie = validatedCategory.success ? validatedCategory.data : "";
  const page = getPage(params.page);
  const filters = { q, statut, categorie };
  const [{ rows, count }, categories] = await Promise.all([
    listRequests(session.supabase, {
      search: q,
      statuses: statut ? [statut] : [],
      category: categorie,
      page,
    }),
    requestCategories(session.supabase),
  ]);
  if (page > 1 && !rows.length) redirect(listHref(adminRequestsPath, filters));

  return (
    <AdminLayout current="demandes">
      <div className="grid gap-5">
        <PageHeader
          title="Demandes de prestations"
          description="Examinez les demandes clients et suivez leurs décisions de modération."
        />
        <form
          action={adminRequestsPath}
          className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2"
        >
          <div className="grid gap-1.5 sm:col-span-2">
            <label className="text-sm font-semibold" htmlFor="request-search">
              Rechercher par intitulé
            </label>
            <input
              id="request-search"
              name="q"
              type="search"
              maxLength={250}
              defaultValue={q}
              className={filterControl}
            />
          </div>
          <div className="grid gap-1.5">
            <label className="text-sm font-semibold" htmlFor="request-status">
              Statut
            </label>
            <select
              id="request-status"
              name="statut"
              defaultValue={statut}
              className={filterControl}
            >
              <option value="">Tous les statuts</option>
              {Object.entries(requestStatuses).map(([status, label]) => (
                <option key={status} value={status}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <label className="text-sm font-semibold" htmlFor="request-category">
              Catégorie
            </label>
            <select
              id="request-category"
              name="categorie"
              defaultValue={categorie}
              className={filterControl}
            >
              <option value="">Toutes les catégories</option>
              {categories.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" className="min-h-11">
              Rechercher
            </Button>
            {(q || statut || categorie) && (
              <Link
                href={adminRequestsPath}
                className={buttonVariants({
                  variant: "outline",
                  className: "min-h-11",
                })}
              >
                Réinitialiser
              </Link>
            )}
          </div>
        </form>
        <p className="text-sm text-muted-foreground">
          {count} {count === 1 ? "demande" : "demandes"}
        </p>
        {rows.length ? (
          <RequestTable rows={rows} path={adminRequestsPath} />
        ) : (
          <EmptyState
            title="Aucune demande à afficher"
            description="Les demandes correspondant à la recherche et aux filtres apparaîtront ici."
          />
        )}
        <RequestPagination
          page={page}
          count={count}
          path={adminRequestsPath}
          filters={filters}
        />
      </div>
    </AdminLayout>
  );
}

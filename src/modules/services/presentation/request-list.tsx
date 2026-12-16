import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { formatBudget, formatDate, statusLabel } from "../domain/request";
import { requestsPerPage, type listRequests } from "../infrastructure/requests";

export type RequestSearchParams = Record<string, string | string[] | undefined>;

export function getPage(value: RequestSearchParams["page"]) {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value)
    ? Number(value)
    : 1;
}

export function listHref(path: string, values: Record<string, string>) {
  const query = new URLSearchParams(
    Object.entries(values).filter(([, value]) => value),
  ).toString();
  return query ? `${path}?${query}` : path;
}

export const filterControl =
  "min-h-11 w-full min-w-0 rounded-lg border border-input bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

export function RequestStatus({ status }: { status: string | null }) {
  return (
    <span
      className={
        status === "REJECTED"
          ? "inline-block rounded-md bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive"
          : status === "SUBMITTED"
            ? "inline-block rounded-md bg-secondary/40 px-2.5 py-1 text-xs font-semibold text-secondary-foreground"
            : "inline-block rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
      }
    >
      {statusLabel(status)}
    </span>
  );
}

type RequestRow = Awaited<ReturnType<typeof listRequests>>["rows"][number];

const clientDate = (value: string | null) => (value ? formatDate(value) : "—");

export function RequestCards({
  rows,
  path,
  admin = false,
}: {
  rows: RequestRow[];
  path: string;
  admin?: boolean;
}) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {rows.map((row) => (
        <li
          key={row.id}
          className="grid min-w-0 content-start gap-4 rounded-xl border bg-card p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-primary">
              {row.category_name}
            </span>
            <RequestStatus status={row.status} />
          </div>
          <h2 className="font-heading text-lg font-semibold wrap-anywhere">
            {row.title}
          </h2>
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Budget</dt>
              <dd>{formatBudget(row.budget_min, row.budget_max)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Création</dt>
              <dd>{clientDate(row.created_at)}</dd>
            </div>
            {admin && (
              <div>
                <dt className="text-muted-foreground">Client</dt>
                <dd className="wrap-anywhere">{row.client_name ?? "—"}</dd>
              </div>
            )}
          </dl>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`${path}/${row.id}`}
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11",
              })}
            >
              Consulter<span className="sr-only"> {row.title}</span>
            </Link>
            {!admin && row.status === "DRAFT" && (
              <Link
                href={`${path}/${row.id}/modifier`}
                className={buttonVariants({
                  variant: "ghost",
                  className: "min-h-11 text-primary",
                })}
              >
                Modifier<span className="sr-only"> {row.title}</span>
              </Link>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function RequestTable({
  rows,
  path,
}: {
  rows: RequestRow[];
  path: string;
}) {
  return (
    <>
      <div className="md:hidden">
        <RequestCards rows={rows} path={path} admin />
      </div>
      <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">Demandes de prestations</caption>
          <thead className="bg-primary/5 text-foreground">
            <tr>
              <th scope="col" className="w-[34%] px-3 py-3">
                Demande
              </th>
              <th scope="col" className="w-[25%] px-3 py-3">
                Client
              </th>
              <th scope="col" className="w-[26%] px-3 py-3">
                Statut
              </th>
              <th scope="col" className="px-3 py-3">
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t align-top">
                <th scope="row" className="px-3 py-3 font-medium wrap-anywhere">
                  <span className="block font-semibold">{row.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {row.category_name} · {clientDate(row.created_at)}
                  </span>
                </th>
                <td className="px-3 py-3 wrap-anywhere">
                  {row.client_name ?? "—"}
                </td>
                <td className="px-3 py-3">
                  <RequestStatus status={row.status} />
                </td>
                <td className="px-3 py-3">
                  <Link
                    className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
                    href={`${path}/${row.id}`}
                  >
                    Ouvrir<span className="sr-only"> {row.title}</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function RequestPagination({
  page,
  count,
  path,
  filters,
}: {
  page: number;
  count: number;
  path: string;
  filters: Record<string, string>;
}) {
  const pages = Math.max(1, Math.ceil(count / requestsPerPage));
  if (pages === 1 && page === 1) return null;
  const className = buttonVariants({
    variant: "outline",
    className: "min-h-11",
  });
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <p className="text-muted-foreground">
        Page {page} sur {pages}
      </p>
      <div className="flex flex-wrap gap-2">
        {page > 1 && (
          <Link
            className={className}
            href={listHref(path, {
              ...filters,
              page: String(Math.min(page - 1, pages)),
            })}
          >
            <ArrowLeft aria-hidden="true" /> Précédente
          </Link>
        )}
        {page < pages && (
          <Link
            className={className}
            href={listHref(path, { ...filters, page: String(page + 1) })}
          >
            Suivante <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </div>
    </nav>
  );
}

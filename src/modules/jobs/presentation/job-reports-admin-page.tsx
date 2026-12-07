import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { z } from "zod";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { requireJobsAdministrator } from "../application/admin-access";
import { handleJobReport } from "../application/offer-actions";
import { formatJobTime } from "../offers";
import { JobsAdminLayout } from "./admin-layout";
import { ModerationDialog } from "./moderation-dialog";

const base = "/admin/jobs/signalements";
const pageSize = 12;
type SearchParams = Record<string, string | string[] | undefined>;

export async function JobReportsAdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { supabase } = await requireJobsAdministrator({ readOnly: true });
  const params = await searchParams;
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .catch(1)
    .parse(params.page ?? 1);
  const state =
    params.statut === "traites"
      ? "traites"
      : params.statut === "tous"
        ? "tous"
        : "ouverts";
  const offset = (page - 1) * pageSize;

  let query = supabase
    .from("reports")
    .select(
      "id,reason,description,status,handled_at,created_at,job:job_offers(id,title)",
      { count: "exact" },
    )
    .not("job_id", "is", null)
    .order("created_at", { ascending: false })
    .order("id");
  if (state === "ouverts") query = query.is("handled_at", null);
  if (state === "traites") query = query.not("handled_at", "is", null);
  const { data, error, count } = await query.range(
    offset,
    offset + pageSize - 1,
  );

  return (
    <JobsAdminLayout current="signalements">
      <PageHeader
        title="Signalements d’offres"
        description="Examinez les motifs, consultez l’offre concernée et consignez la décision de modération."
      />
      {params.confirmation === "1" && (
        <p
          role="status"
          className="mt-5 rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm text-primary"
        >
          Signalement traité.
        </p>
      )}
      <form
        action={base}
        method="get"
        className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4"
      >
        <div className="grid flex-1 gap-2">
          <Label htmlFor="report-filter">État du signalement</Label>
          <select
            id="report-filter"
            name="statut"
            defaultValue={state}
            className="min-h-11 rounded-lg border border-input bg-white px-3 text-sm"
          >
            <option value="ouverts">En attente</option>
            <option value="traites">Traités</option>
            <option value="tous">Tous</option>
          </select>
        </div>
        <button
          type="submit"
          className={buttonVariants({
            variant: "outline",
            className: "min-h-11",
          })}
        >
          Filtrer
        </button>
      </form>
      <section aria-label="File des signalements" className="mt-5 grid gap-3">
        {error ? (
          <ErrorState
            title="Liste indisponible"
            description="Rechargez la page pour réessayer."
          />
        ) : !data?.length ? (
          <EmptyState
            title="Aucun signalement"
            description="Aucun signalement d’offre pour ce filtre."
            action={
              page > 1 ? (
                <Link
                  href={`${base}?statut=${state}`}
                  className="text-primary underline"
                >
                  Première page
                </Link>
              ) : undefined
            }
          />
        ) : (
          data.map((report) => (
            <article
              key={report.id}
              className="grid gap-3 rounded-xl border bg-card p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="break-words font-heading font-semibold">
                  {report.reason}
                </h2>
                <span className="rounded bg-muted px-2 py-1 text-xs font-medium">
                  {report.handled_at
                    ? report.status === "DISMISSED"
                      ? "Classé"
                      : "Traité"
                    : "En attente"}
                </span>
              </div>
              {report.description && (
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
                  {report.description}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                <span>
                  Reçu le {formatJobTime(report.created_at)}
                  {report.handled_at &&
                    ` · Décision le ${formatJobTime(report.handled_at)}`}
                </span>
                {report.job && (
                  <Link
                    href={`/admin/jobs/offres?offre=${report.job.id}#apercu`}
                    className="break-words font-medium text-primary underline underline-offset-4"
                  >
                    {report.job.title}
                  </Link>
                )}
              </div>
              {!report.handled_at && (
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  <ModerationDialog
                    label="Marquer comme traité"
                    description="Consigne le traitement du signalement. Les décisions sur la publication se prennent depuis la fiche de l’offre."
                    action={handleJobReport.bind(null, report.id, "RESOLVED")}
                    primary
                  />
                  <ModerationDialog
                    label="Classer le signalement"
                    description="Clôt ce signalement sans action sur l’offre."
                    action={handleJobReport.bind(null, report.id, "DISMISSED")}
                  />
                </div>
              )}
            </article>
          ))
        )}
      </section>
      {data?.length ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>
            {offset + 1}–{offset + data.length} sur {count}
          </p>
          <nav aria-label="Pagination des signalements" className="flex gap-2">
            {page > 1 && (
              <Link
                href={`${base}?statut=${state}&page=${page - 1}`}
                aria-label="Page précédente"
                className={buttonVariants({
                  variant: "outline",
                  size: "icon-lg",
                })}
              >
                <ChevronLeft aria-hidden="true" />
              </Link>
            )}
            {offset + pageSize < (count ?? 0) && (
              <Link
                href={`${base}?statut=${state}&page=${page + 1}`}
                aria-label="Page suivante"
                className={buttonVariants({
                  variant: "outline",
                  size: "icon-lg",
                })}
              >
                <ChevronRight aria-hidden="true" />
              </Link>
            )}
          </nav>
        </div>
      ) : null}
    </JobsAdminLayout>
  );
}

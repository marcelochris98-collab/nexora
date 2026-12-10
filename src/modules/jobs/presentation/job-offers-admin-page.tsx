import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireJobsAdministrator } from "../application/admin-access";
import { moderateJobOffer } from "../application/offer-actions";
import {
  availableJobOperations,
  formatJobTime,
  jobExperienceLabel,
  jobOperations,
  jobStatus,
  jobStatusLabel,
  offerStatus,
} from "../offers";
import { JobsAdminLayout } from "./admin-layout";
import { JobOfferEditor } from "./job-offer-editor";
import { ModerationDialog } from "./moderation-dialog";

const base = "/admin/jobs/offres";
const pageSize = 12;
const selectStyle =
  "min-h-11 w-full rounded-lg border border-input bg-white px-3 text-sm";
type SearchParams = Record<string, string | string[] | undefined>;

export async function JobOffersAdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { supabase } = await requireJobsAdministrator({ readOnly: true });
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 180) : "";
  const status =
    typeof params.statut === "string" && Object.hasOwn(jobStatus, params.statut)
      ? params.statut
      : "";
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .catch(1)
    .parse(params.page ?? 1);
  const offset = (page - 1) * pageSize;
  const now = new Date().toISOString();
  const id = typeof params.offre === "string" ? params.offre : null;
  if (id !== null && !z.guid().safeParse(id).success) notFound();
  const create = params.ajouter === "1" && id === null;
  const editing = params.modifier === "1" && id !== null;
  const publishedFilter = `expires_at.is.null,expires_at.gt.${now}`;

  function href(next = page, extra: Record<string, string> = {}) {
    const query = new URLSearchParams(extra);
    if (q) query.set("q", q);
    if (status) query.set("statut", status);
    if (next > 1) query.set("page", String(next));
    return query.size ? `${base}?${query}` : base;
  }

  const offers = supabase.from("job_offers");
  let list = offers
    .select(
      "id,title,slug,status,updated_at,expires_at,company:companies(name)",
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    .order("id");
  if (q) list = list.ilike("title", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  if (status === "EXPIRED") {
    list = list.or(
      `status.eq.EXPIRED,and(status.eq.PUBLISHED,expires_at.lte.${now})`,
    );
  } else if (status) {
    list = list.eq("status", status);
    if (status === "PUBLISHED") list = list.or(publishedFilter);
  }
  const rowCount = () => offers.select("id", { count: "exact", head: true });
  const [result, draft, review, published] = await Promise.all([
    list.range(offset, offset + pageSize - 1),
    rowCount().eq("status", "DRAFT"),
    rowCount().eq("status", "PENDING_REVIEW"),
    rowCount().eq("status", "PUBLISHED").or(publishedFilter),
  ]);

  const selected = id
    ? await offers
        .select(
          "id,title,slug,description,requirements,education_level,contract_type,experience_level,experience_min_months,work_mode,salary_min,salary_max,salary_period,source_url,application_url,source_id,company_id,category_id,location_id,status,verified_at,published_at,expires_at,updated_at,company:companies(name),category:categories(name),location:locations(name),source:job_sources(name,is_active,authorization_status)",
        )
        .eq("id", id)
        .maybeSingle()
    : null;
  if (id && selected && !selected.error && !selected.data) notFound();
  const offer = selected?.data;
  const history = offer
    ? await supabase
        .from("job_status_history")
        .select("id,previous_status,new_status,reason,created_at")
        .eq("job_id", offer.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(30)
    : null;
  const count = result.count ?? 0;

  return (
    <JobsAdminLayout current="offres">
      <PageHeader
        title="Offres d’emploi"
        description="Préparez les annonces, contrôlez leurs sources et suivez leurs décisions de publication."
        actions={
          <Link
            href={href(page, { ajouter: "1" }) + "#apercu"}
            className={buttonVariants({ className: "min-h-11" })}
          >
            <Plus aria-hidden="true" /> Créer une offre
          </Link>
        }
      />
      {params.confirmation === "1" && (
        <p
          role="status"
          className="mt-5 rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm text-primary"
        >
          Offre mise à jour.
        </p>
      )}
      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          ["Brouillons", draft],
          ["À vérifier", review],
          ["Publiées et actives", published],
        ].map(([label, metric]) => (
          <div
            key={String(label)}
            className="rounded-xl border bg-card px-4 py-3"
          >
            <dt className="text-sm text-muted-foreground">{String(label)}</dt>
            <dd className="font-heading text-2xl font-semibold">
              {typeof metric !== "string" && !metric.error ? metric.count : "—"}
            </dd>
          </div>
        ))}
      </dl>

      {(create || selected) && (
        <section
          id="apercu"
          aria-labelledby="job-preview"
          className="mt-6 scroll-mt-4 rounded-xl border bg-card p-4 sm:p-6"
        >
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <h2 id="job-preview" className="font-heading text-xl font-semibold">
              {create
                ? "Créer une offre"
                : editing
                  ? "Modifier l’offre"
                  : "Aperçu de l’offre"}
            </h2>
            <Link
              href={
                editing && offer
                  ? href(page, { offre: offer.id }) + "#apercu"
                  : href()
              }
              className="text-sm text-primary underline underline-offset-4"
            >
              {editing && offer ? "Retour à l’aperçu" : "Fermer"}
            </Link>
          </div>
          {selected?.error && (
            <ErrorState
              title="Offre indisponible"
              description="Rechargez la page pour réessayer."
            />
          )}
          {create && <JobOfferEditor supabase={supabase} />}
          {offer &&
            editing &&
            !["PUBLISHED", "ARCHIVED"].includes(offer.status) && (
              <JobOfferEditor
                key={offer.updated_at}
                supabase={supabase}
                offer={offer}
              />
            )}
          {offer &&
            (!editing || ["PUBLISHED", "ARCHIVED"].includes(offer.status)) && (
              <>
                <p className="inline-flex rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                  {jobStatusLabel(offerStatus(offer))}
                </p>
                <h3 className="mt-3 break-words font-heading text-2xl font-semibold">
                  {offer.title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {[
                    offer.company?.name,
                    offer.category?.name,
                    offer.location?.name,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <dl className="my-5 grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
                  {[
                    ["Contrat", offer.contract_type],
                    ["Mode de travail", offer.work_mode],
                    [
                      "Expérience",
                      offer.experience_min_months === null
                        ? jobExperienceLabel(offer.experience_level)
                        : `${jobExperienceLabel(offer.experience_level)} · ${offer.experience_min_months} mois`,
                    ],
                    ["Études", offer.education_level ?? "—"],
                    [
                      "Rémunération",
                      offer.salary_min === null && offer.salary_max === null
                        ? "—"
                        : `${[offer.salary_min, offer.salary_max]
                            .filter((n) => n !== null)
                            .map((n) =>
                              new Intl.NumberFormat("fr-CM").format(Number(n)),
                            )
                            .join(
                              " à ",
                            )} FCFA${offer.salary_period ? ` · ${offer.salary_period}` : ""}`,
                    ],
                    ["Publication", formatJobTime(offer.published_at)],
                    ["Expiration", formatJobTime(offer.expires_at)],
                    ["Vérification", formatJobTime(offer.verified_at)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="font-semibold">{label}</dt>
                      <dd className="mt-1 break-words text-muted-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <h4 className="font-semibold">Description et missions</h4>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">
                  {offer.description}
                </p>
                {offer.requirements && (
                  <>
                    <h4 className="mt-4 font-semibold">
                      Compétences et exigences
                    </h4>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">
                      {offer.requirements}
                    </p>
                  </>
                )}
                <h4 className="mt-4 font-semibold">Source et candidature</h4>
                <ul className="mt-2 grid gap-1 break-all text-sm text-muted-foreground">
                  <li>
                    Source : {offer.source?.name ?? "Non renseignée"}
                    {offer.source && (
                      <span>
                        {" "}
                        · {offer.source.is_active
                          ? "Active"
                          : "Inactive"} ·{" "}
                        {offer.source.authorization_status === "AUTHORIZED"
                          ? "Autorisée"
                          : "Autorisation non confirmée"}
                      </span>
                    )}
                  </li>
                  {offer.source_url &&
                    /^https?:\/\//i.test(offer.source_url) && (
                      <li>
                        <a
                          href={offer.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline"
                        >
                          Consulter la source
                        </a>{" "}
                        · {offer.source_url}
                      </li>
                    )}
                  {offer.application_url &&
                    /^https?:\/\//i.test(offer.application_url) && (
                      <li>
                        <a
                          href={offer.application_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline"
                        >
                          Contrôler le lien officiel
                        </a>{" "}
                        · {offer.application_url}
                      </li>
                    )}
                </ul>
                <div className="mt-6 flex flex-wrap gap-2 border-t pt-4">
                  {!["PUBLISHED", "ARCHIVED"].includes(offer.status) && (
                    <Link
                      href={
                        href(page, { offre: offer.id, modifier: "1" }) +
                        "#apercu"
                      }
                      className={buttonVariants({
                        variant: "outline",
                        className: "min-h-11",
                      })}
                    >
                      Modifier
                    </Link>
                  )}
                  {availableJobOperations(offer).map((operation) => {
                    const command = jobOperations[operation];
                    return (
                      <ModerationDialog
                        key={`${operation}-${offer.updated_at}`}
                        label={command.label}
                        description={command.description}
                        primary={
                          operation === "PUBLISH" || operation === "SUBMIT"
                        }
                        requiresReason={operation === "REJECT"}
                        action={moderateJobOffer.bind(
                          null,
                          offer.id,
                          offer.updated_at,
                          operation,
                        )}
                      />
                    );
                  })}
                </div>
                <h4 className="mt-6 font-semibold">Historique des statuts</h4>
                {history?.error ? (
                  <p role="alert" className="mt-2 text-sm">
                    Historique indisponible.
                  </p>
                ) : (
                  <ol className="mt-2 grid gap-2 text-sm text-muted-foreground">
                    {history?.data?.map((entry) => (
                      <li key={entry.id}>
                        {formatJobTime(entry.created_at)} ·{" "}
                        {entry.previous_status
                          ? `${jobStatusLabel(entry.previous_status)} → `
                          : ""}
                        {jobStatusLabel(entry.new_status)}
                        {entry.reason && (
                          <span className="block break-words">
                            Motif : {entry.reason}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
        </section>
      )}

      <form
        action={base}
        method="get"
        className="mt-6 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,0.65fr)_auto] sm:items-end"
      >
        <div className="grid gap-2">
          <Label htmlFor="job-q">Recherche par intitulé</Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
            />
            <Input
              id="job-q"
              name="q"
              type="search"
              defaultValue={q}
              className="min-h-11 pl-9"
            />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="job-status">Statut</Label>
          <select
            id="job-status"
            name="statut"
            defaultValue={status}
            className={selectStyle}
          >
            <option value="">Tous</option>
            {Object.entries(jobStatus).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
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
      <section className="mt-5" aria-label="Liste des offres">
        {result.error ? (
          <ErrorState
            title="Liste indisponible"
            description="Rechargez la page pour réessayer."
          />
        ) : !result.data?.length ? (
          <EmptyState
            title="Aucune offre"
            description={
              q || status
                ? "Modifiez les filtres pour élargir la recherche."
                : "Les offres saisies apparaîtront dans cette liste."
            }
            action={
              q || status || page > 1 ? (
                <Link href={base} className="text-primary underline">
                  Voir toutes les offres
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="rounded-xl border bg-card">
            <table className="w-full table-fixed text-left text-sm">
              <caption className="sr-only">Offres d’emploi</caption>
              <thead className="border-b bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="w-[50%] px-3 py-3 sm:w-[42%]">
                    Offre
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Statut
                  </th>
                  <th scope="col" className="hidden px-3 py-3 sm:table-cell">
                    Mise à jour
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((row) => (
                  <tr key={row.id} className="border-b align-top last:border-0">
                    <td className="px-3 py-3 break-words">
                      <Link
                        href={href(page, { offre: row.id }) + "#apercu"}
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        {row.title}
                      </Link>
                      {row.company?.name && (
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {row.company.name}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-block rounded bg-muted px-2 py-1 text-xs font-medium">
                        {jobStatusLabel(offerStatus(row))}
                      </span>
                    </td>
                    <td className="hidden px-3 py-3 text-muted-foreground sm:table-cell">
                      {formatJobTime(row.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
              <p>
                {offset + 1}–{offset + result.data.length} sur {count}
              </p>
              <nav aria-label="Pagination des offres" className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={href(page - 1)}
                    aria-label="Page précédente"
                    className={buttonVariants({
                      variant: "outline",
                      size: "icon-lg",
                    })}
                  >
                    <ChevronLeft aria-hidden="true" />
                  </Link>
                )}
                {offset + pageSize < count && (
                  <Link
                    href={href(page + 1)}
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
          </div>
        )}
      </section>
    </JobsAdminLayout>
  );
}

import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  GraduationCap,
  ListFilter,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { buttonVariants, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageBackgrounds } from "@/config/brand";
import { bookmarkState } from "../application/bookmarks";
import {
  listCatalogFilterValues,
  listCatalogReferences,
  listPublicJobs,
} from "../application/public-catalog";
import {
  catalogFilterParams,
  catalogHref,
  catalogPageSize,
  getCatalogFilters,
  jobContractLabel,
  jobWorkModeLabel,
  publicationLabels,
  type CatalogFilters,
  type CatalogPath,
  type SearchParams,
} from "../catalog";
import { experienceLevels } from "../offers";
import { CatalogHiddenFilters } from "./catalog-hidden-filters";
import { CatalogFilterDrawer } from "./catalog-filter-drawer";
import { JobCard } from "./job-card";
import { JobSearch } from "./job-search";

const selectStyle =
  "min-h-11 w-full rounded-lg border border-input bg-white px-3 text-sm";
type FilterField = {
  key:
    | "category"
    | "location"
    | "region"
    | "contract"
    | "experience"
    | "education"
    | "workMode"
    | "published";
  label: string;
  choices: [string, string][];
};

function FilterForm({
  path,
  filters,
  fields,
  prefix,
}: {
  path: CatalogPath;
  filters: CatalogFilters;
  fields: FilterField[];
  prefix: string;
}) {
  return (
    <form
      action={path}
      method="get"
      className="grid gap-4"
      key={catalogHref(path, filters)}
    >
      <CatalogHiddenFilters
        filters={filters}
        exclude={[...fields.map(({ key }) => key), "salary"]}
      />
      {fields.map(({ key, label, choices }) => (
        <div key={key} className="grid gap-1.5">
          <Label htmlFor={`${prefix}-${key}`}>{label}</Label>
          <select
            id={`${prefix}-${key}`}
            name={catalogFilterParams[key]}
            defaultValue={filters[key]}
            className={selectStyle}
          >
            <option value="">Sans préférence</option>
            {filters[key] &&
              !choices.some(([value]) => value === filters[key]) && (
                <option value={filters[key]}>
                  {key === "education" ? filters[key] : `${label} sélectionné`}
                </option>
              )}
            {choices.map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </div>
      ))}
      <div className="grid gap-1.5">
        <Label htmlFor={`${prefix}-salary`}>
          Rémunération recherchée (FCFA)
        </Label>
        <Input
          id={`${prefix}-salary`}
          name="salaire"
          type="number"
          min={0}
          max={99999999999999}
          step={1}
          defaultValue={filters.salary}
          className="min-h-11 text-base"
        />
      </div>
      <Button type="submit" className="min-h-11 hover:bg-[#125941]">
        Appliquer les filtres
      </Button>
      <Link
        href={path}
        className="inline-flex min-h-11 items-center justify-center rounded-lg border px-3 text-sm font-semibold text-primary hover:bg-muted"
      >
        Réinitialiser
      </Link>
    </form>
  );
}

function CatalogSkeleton() {
  return (
    <Container className="grid gap-5 py-7 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
      <p role="status" className="sr-only">
        Chargement des offres…
      </p>
      <div
        aria-hidden="true"
        className="hidden h-80 rounded-2xl border bg-muted motion-safe:animate-pulse lg:block"
      />
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="grid h-44 content-start gap-4 rounded-2xl border bg-white p-5 motion-safe:animate-pulse"
          >
            <div className="h-5 w-3/4 rounded bg-muted" />
            <div className="h-4 w-1/2 rounded bg-muted" />
            <div className="h-4 w-2/3 rounded bg-muted" />
          </div>
        ))}
      </div>
    </Container>
  );
}

async function CatalogResults({
  filters,
  path,
}: {
  filters: CatalogFilters;
  path: CatalogPath;
}) {
  const [results, references, filterValues] = await Promise.allSettled([
    listPublicJobs(filters, path === "/stages"),
    listCatalogReferences(),
    listCatalogFilterValues(),
  ]);
  const data = results.status === "fulfilled" ? results.value : null;
  const bookmarks = data?.jobs.length
    ? await bookmarkState(data.jobs.map(({ id }) => id))
    : null;
  const options = references.status === "fulfilled" ? references.value : null;
  const values = filterValues.status === "fulfilled" ? filterValues.value : [];
  const choicesFor = (
    key: FilterField["key"],
    label: (value: string) => string = (value) => value,
  ): [string, string][] =>
    values
      .filter(({ field }) => field === key)
      .map(({ value }) => [value, label(value)]);
  const fields: FilterField[] = [
    {
      key: "location",
      label: "Ville",
      choices: options?.cities.map(({ id, name }) => [id, name]) ?? [],
    },
    {
      key: "region",
      label: "Région",
      choices: options?.regions.map(({ id, name }) => [id, name]) ?? [],
    },
    {
      key: "category",
      label: "Domaine",
      choices: options?.categories.map(({ slug, name }) => [slug, name]) ?? [],
    },
    {
      key: "contract",
      label: "Type de contrat",
      choices:
        path === "/stages"
          ? [["STAGE", "Stage"]]
          : choicesFor("contract", jobContractLabel),
    },
    {
      key: "experience",
      label: "Niveau d’expérience",
      choices: Object.entries(experienceLevels),
    },
    {
      key: "education",
      label: "Niveau d’études",
      choices: choicesFor("education"),
    },
    {
      key: "workMode",
      label: "Mode de travail",
      choices: choicesFor("workMode", jobWorkModeLabel),
    },
    {
      key: "published",
      label: "Date de publication",
      choices: Object.entries(publicationLabels),
    },
  ];
  const pageCount = Math.max(
    1,
    Math.ceil((data?.count ?? 0) / catalogPageSize),
  );
  const beyondLastPage = Boolean(data?.count && filters.page > pageCount);
  const chips = [
    { key: "query", label: filters.query },
    { key: "city", label: filters.city },
    ...fields.map(({ key, label, choices }) => ({
      key,
      label:
        filters[key] &&
        (choices.find(([value]) => value === filters[key])?.[1] ??
          (key === "category" || key === "location" || key === "region"
            ? label
            : filters[key])),
    })),
    {
      key: "salary",
      label:
        filters.salary &&
        `Dès ${Number(filters.salary).toLocaleString("fr-CM")} FCFA`,
    },
  ].filter(({ label }) => label);

  return (
    <Container className="grid gap-5 py-7 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8 lg:py-9">
      <aside
        aria-label="Filtres des offres"
        className="hidden self-start rounded-2xl border bg-white p-5 shadow-sm lg:block"
      >
        <h2 className="mb-5 flex items-center gap-2 font-heading text-lg font-bold">
          <ListFilter aria-hidden="true" className="size-5 text-primary" />{" "}
          Filtres
        </h2>
        {(references.status === "rejected" ||
          filterValues.status === "rejected") && (
          <p role="status" className="mb-4 text-sm text-muted-foreground">
            Certaines options de filtre sont indisponibles.
          </p>
        )}
        <FilterForm
          path={path}
          filters={filters}
          fields={fields}
          prefix="desktop"
        />
      </aside>
      <section aria-labelledby="catalog-results" className="min-w-0">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="catalog-results"
              className="font-heading text-2xl font-bold"
            >
              Offres disponibles
            </h2>
            {data && (
              <p className="mt-1 text-sm text-muted-foreground">
                {data.count} {data.count === 1 ? "résultat" : "résultats"}
              </p>
            )}
          </div>
          <CatalogFilterDrawer>
            <FilterForm
              path={path}
              filters={filters}
              fields={fields}
              prefix="mobile"
            />
          </CatalogFilterDrawer>
          <form
            action={path}
            method="get"
            className="flex flex-wrap items-end gap-2"
          >
            <CatalogHiddenFilters filters={filters} exclude={["sort"]} />
            <div className="grid gap-1.5">
              <Label htmlFor="catalog-sort">Trier par</Label>
              <select
                className={selectStyle}
                id="catalog-sort"
                name="tri"
                defaultValue={filters.sort}
              >
                <option value="relevance">Pertinence</option>
                <option value="recent">Plus récentes</option>
                <option value="expiration">Date limite</option>
              </select>
            </div>
            <Button type="submit" variant="outline" className="min-h-11 px-3">
              Trier
            </Button>
          </form>
        </div>
        {chips.length > 0 && (
          <ul aria-label="Filtres actifs" className="mb-4 flex flex-wrap gap-2">
            {chips.map(({ label, key }) => (
              <li key={key}>
                <Link
                  href={catalogHref(path, filters, { [key]: "", page: 1 })}
                  aria-label={`Retirer le filtre ${label}`}
                  className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-full bg-primary/10 px-3 text-xs font-semibold text-primary hover:underline"
                >
                  <span className="break-words">{label}</span>{" "}
                  <span aria-hidden="true">×</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!data ? (
          <ErrorState
            title="Catalogue indisponible"
            description="Rechargez la page pour réessayer."
          />
        ) : beyondLastPage ? (
          <EmptyState
            title="Page indisponible"
            description="Le nombre de pages a changé."
            action={
              <Link
                href={catalogHref(path, filters, { page: pageCount })}
                className="text-sm font-semibold text-primary underline"
              >
                Voir la dernière page
              </Link>
            }
          />
        ) : !data.jobs.length ? (
          <EmptyState
            title="Aucune offre trouvée"
            description={
              chips.length
                ? "Essayez une autre recherche ou retirez un filtre."
                : "Les offres s’affichent ici après leur publication."
            }
            icon={<BriefcaseBusiness className="size-5" />}
            action={
              chips.length || filters.page > 1 ? (
                <Link
                  href={path}
                  className="text-sm font-semibold text-primary underline"
                >
                  Voir toutes les offres
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {data.jobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                bookmark={
                  bookmarks
                    ? {
                        connected: bookmarks.connected,
                        saved: bookmarks.ids.has(job.id),
                        returnTo: catalogHref(path, filters),
                      }
                    : undefined
                }
              />
            ))}
          </div>
        )}
        {data && !beyondLastPage && data.count > catalogPageSize && (
          <nav
            aria-label="Pagination des offres"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm"
          >
            <p className="text-muted-foreground">
              Page {filters.page} sur {pageCount}
            </p>
            <div className="flex flex-wrap gap-2">
              {filters.page > 1 && (
                <Link
                  href={catalogHref(path, filters, { page: filters.page - 1 })}
                  className={buttonVariants({
                    variant: "outline",
                    className: "min-h-11 px-3",
                  })}
                >
                  <ArrowLeft aria-hidden="true" /> Précédente
                </Link>
              )}
              {filters.page < pageCount && (
                <Link
                  href={catalogHref(path, filters, { page: filters.page + 1 })}
                  className={buttonVariants({
                    variant: "outline",
                    className: "min-h-11 px-3",
                  })}
                >
                  Suivante <ArrowRight aria-hidden="true" />
                </Link>
              )}
            </div>
          </nav>
        )}
      </section>
    </Container>
  );
}

async function CatalogContent({
  searchParams,
  path,
}: {
  searchParams: Promise<SearchParams>;
  path: CatalogPath;
}) {
  const params = await searchParams;
  const filters = getCatalogFilters(params);
  const stages = path === "/stages";
  const showLocalPhoto =
    process.env.NODE_ENV === "development" &&
    process.env.NEXORA_LOCAL_JOBS_PHOTO === "1";
  return (
    <>
      <section className="relative isolate overflow-hidden bg-foreground py-10 text-white sm:py-13">
        {showLocalPhoto && (
          <Image
            src={pageBackgrounds.jobs}
            alt=""
            fill
            sizes="100vw"
            className="-z-20 object-cover object-center"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#102820f7,#14523fbd)]"
        />
        <Container>
          <nav
            aria-label="Navigation Jobs"
            className="mb-5 flex flex-wrap gap-2"
          >
            <Link
              href={catalogHref("/jobs", filters, { page: 1 })}
              aria-current={!stages ? "page" : undefined}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/45 px-3 text-sm font-semibold text-white aria-[current=page]:bg-white aria-[current=page]:text-foreground"
            >
              <BriefcaseBusiness aria-hidden="true" className="size-4" /> Toutes
              les offres
            </Link>
            <Link
              href={catalogHref("/stages", filters, {
                page: 1,
                contract: filters.contract === "STAGE" ? "STAGE" : "",
              })}
              aria-current={stages ? "page" : undefined}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/45 px-3 text-sm font-semibold text-white aria-[current=page]:bg-white aria-[current=page]:text-foreground"
            >
              <GraduationCap aria-hidden="true" className="size-4" /> Stages
            </Link>
          </nav>
          <h1 className="max-w-3xl font-heading text-3xl font-bold leading-tight tracking-tight text-balance sm:text-5xl">
            {stages
              ? "Trouvez votre prochain stage"
              : "Trouvez votre prochaine opportunité"}
          </h1>
          <p className="mt-3 max-w-xl text-base leading-7 text-white">
            {stages
              ? "Explorez les stages publiés et accédez aux canaux officiels de candidature."
              : "Consultez les offres d’emploi et de stage ouvertes et postulez auprès des sources officielles."}
          </p>
          <div className="mt-6">
            <JobSearch action={path} filters={filters} />
          </div>
        </Container>
      </section>
      {params.candidature === "indisponible" && (
        <Container className="pt-5">
          <p
            role="status"
            className="rounded-xl border bg-white p-4 text-sm text-foreground"
          >
            Le canal de candidature de cette offre est devenu indisponible.
          </p>
        </Container>
      )}
      <Suspense key={catalogHref(path, filters)} fallback={<CatalogSkeleton />}>
        <CatalogResults path={path} filters={filters} />
      </Suspense>
    </>
  );
}

export function JobCatalogPage({
  searchParams,
  path,
}: {
  searchParams: Promise<SearchParams>;
  path: CatalogPath;
}) {
  return (
    <main id="main-content" className="flex-1">
      <Suspense
        fallback={
          <Container className="py-10">
            <LoadingState label="Chargement du catalogue…" />
          </Container>
        }
      >
        <CatalogContent searchParams={searchParams} path={path} />
      </Suspense>
    </main>
  );
}

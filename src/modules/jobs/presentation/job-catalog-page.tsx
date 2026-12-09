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
import { Label } from "@/components/ui/label";
import { pageBackgrounds } from "@/config/brand";
import {
  listCatalogReferences,
  listPublicJobs,
} from "../application/public-catalog";
import {
  catalogHref,
  catalogPageSize,
  getCatalogFilters,
  type CatalogFilters,
  type CatalogPath,
  type SearchParams,
} from "../catalog";
import { CatalogFilterDrawer } from "./catalog-filter-drawer";
import { JobCard } from "./job-card";
import { JobSearch } from "./job-search";

const selectStyle =
  "min-h-11 w-full rounded-lg border border-input bg-white px-3 text-sm";
type References = Awaited<ReturnType<typeof listCatalogReferences>>;

function FilterForm({
  path,
  filters,
  options,
  prefix,
}: {
  path: CatalogPath;
  filters: CatalogFilters;
  options: References;
  prefix: string;
}) {
  return (
    <form action={path} method="get" className="grid gap-4">
      {filters.query && <input type="hidden" name="q" value={filters.query} />}
      {filters.city && (
        <input type="hidden" name="ville" value={filters.city} />
      )}
      {filters.sort !== "recent" && (
        <input type="hidden" name="tri" value={filters.sort} />
      )}
      <div className="grid gap-2">
        <Label htmlFor={`${prefix}-category`}>Domaine</Label>
        <select
          id={`${prefix}-category`}
          name="categorie"
          defaultValue={filters.category}
          className={selectStyle}
        >
          <option value="">Tous les domaines</option>
          {filters.category &&
            !options.categories.some(
              ({ slug }) => slug === filters.category,
            ) && <option value={filters.category}>Domaine sélectionné</option>}
          {options.categories.map(({ id, name, slug }) => (
            <option key={id} value={slug}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${prefix}-location`}>Ville</Label>
        <select
          id={`${prefix}-location`}
          name="localite"
          defaultValue={filters.location}
          className={selectStyle}
        >
          <option value="">Toutes les villes</option>
          {filters.location &&
            !options.cities.some(({ id }) => id === filters.location) && (
              <option value={filters.location}>Ville sélectionnée</option>
            )}
          {options.cities.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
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

async function CatalogResults({
  filters,
  path,
}: {
  filters: CatalogFilters;
  path: CatalogPath;
}) {
  const [results, references] = await Promise.allSettled([
    listPublicJobs(filters, path === "/stages"),
    listCatalogReferences(),
  ]);
  const data = results.status === "fulfilled" ? results.value : null;
  const options =
    references.status === "fulfilled"
      ? references.value
      : { categories: [], cities: [] };
  const pageCount = Math.max(
    1,
    Math.ceil((data?.count ?? 0) / catalogPageSize),
  );
  const chips = [
    { label: filters.query, override: { query: "" } },
    { label: filters.city, override: { city: "" } },
    {
      label:
        filters.category &&
        (options.categories.find(({ slug }) => slug === filters.category)
          ?.name ??
          "Domaine sélectionné"),
      override: { category: "" },
    },
    {
      label:
        filters.location &&
        (options.cities.find(({ id }) => id === filters.location)?.name ??
          "Ville sélectionnée"),
      override: { location: "" },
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
        {references.status === "rejected" ? (
          <p role="status" className="text-sm text-muted-foreground">
            Les filtres sont indisponibles.
          </p>
        ) : (
          <FilterForm
            path={path}
            filters={filters}
            options={options}
            prefix="desktop"
          />
        )}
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
          {references.status === "fulfilled" && (
            <CatalogFilterDrawer>
              <FilterForm
                path={path}
                filters={filters}
                options={options}
                prefix="mobile"
              />
            </CatalogFilterDrawer>
          )}
          <form
            action={path}
            method="get"
            className="flex flex-wrap items-end gap-2"
          >
            {filters.query && (
              <input type="hidden" name="q" value={filters.query} />
            )}
            {filters.city && (
              <input type="hidden" name="ville" value={filters.city} />
            )}
            {filters.category && (
              <input type="hidden" name="categorie" value={filters.category} />
            )}
            {filters.location && (
              <input type="hidden" name="localite" value={filters.location} />
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="catalog-sort">Trier par</Label>
              <select
                className={selectStyle}
                id="catalog-sort"
                name="tri"
                defaultValue={filters.sort}
              >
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
            {chips.map(({ label, override }) => (
              <li key={Object.keys(override)[0]}>
                <Link
                  href={catalogHref(path, filters, { ...override, page: 1 })}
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
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
        {data && data.count > catalogPageSize && (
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
              href={catalogHref("/stages", filters, { page: 1 })}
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
      <Suspense
        fallback={
          <Container className="py-8">
            <LoadingState label="Chargement des offres…" />
          </Container>
        }
      >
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

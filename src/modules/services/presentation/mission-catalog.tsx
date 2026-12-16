import { ListFilter, Search } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/layout/container";
import { CatalogFilterDrawer } from "@/components/shared/catalog-filter-drawer";
import { CatalogPagination } from "@/components/shared/catalog-pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  beginnerOptions,
  missionPageSize,
  missionsPath,
  missionSorts,
  servicesPath,
} from "../domain/catalog";
import { workModes } from "../domain/request";
import {
  listMissionCategories,
  listMissionCities,
  listPublicMissions,
} from "../infrastructure/public-missions";
import {
  missionCatalogHref,
  missionFilters,
  missionQuery,
  type MissionFilters,
} from "../schemas/catalog";
import { MissionCard } from "./mission-card";
import { RequestBackLink } from "./request-layout";

const control =
  "min-h-11 w-full min-w-0 rounded-lg border border-input bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

function HiddenFilters({
  filters,
  omit,
}: {
  filters: MissionFilters;
  omit: string[];
}) {
  return missionQuery(filters)
    .filter(([name]) => name !== "page" && !omit.includes(name))
    .map(([name, value]) => (
      <input key={name} type="hidden" name={name} value={value} />
    ));
}

function SearchBar({ filters }: { filters: MissionFilters }) {
  return (
    <form
      action={missionsPath}
      className="grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,13rem)_auto] sm:items-end"
    >
      <HiddenFilters filters={filters} omit={["q", "tri"]} />
      <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
        Rechercher une mission
        <input
          name="q"
          type="search"
          maxLength={150}
          defaultValue={filters.query}
          placeholder="Intitulé, description, catégorie…"
          className={control}
        />
      </label>
      <label className="grid gap-1.5 text-sm font-semibold">
        Trier par
        <select className={control} name="tri" defaultValue={filters.sort}>
          {Object.entries(missionSorts).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" className="min-h-11 px-4">
        <Search aria-hidden="true" />
        Rechercher
      </Button>
    </form>
  );
}

function FilterFields({
  filters,
  categories,
  cities,
}: {
  filters: MissionFilters;
  categories: Awaited<ReturnType<typeof listMissionCategories>>;
  cities: Awaited<ReturnType<typeof listMissionCities>>;
}) {
  return (
    <form action={missionsPath} className="grid gap-4">
      <HiddenFilters
        filters={filters}
        omit={[
          "categorie",
          "ville",
          "mode",
          "budget-min",
          "budget-max",
          "debutants",
        ]}
      />
      <label className="grid gap-1.5 text-sm font-semibold">
        Catégorie
        <select
          name="categorie"
          defaultValue={filters.category}
          className={control}
        >
          <option value="">Toutes les catégories</option>
          {categories.map(({ slug, name }) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-semibold">
        Ville
        <select name="ville" defaultValue={filters.city} className={control}>
          <option value="">Toutes les villes</option>
          {cities.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-semibold">
        Mode de travail
        <select name="mode" defaultValue={filters.mode} className={control}>
          <option value="">Tous les modes</option>
          {Object.entries(workModes).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
          Budget min. (FCFA)
          <input
            name="budget-min"
            className={control}
            type="number"
            inputMode="numeric"
            min={0}
            max={99999999999999}
            defaultValue={filters.minimum}
          />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
          Budget max. (FCFA)
          <input
            name="budget-max"
            className={control}
            type="number"
            inputMode="numeric"
            min={0}
            max={99999999999999}
            defaultValue={filters.maximum}
          />
        </label>
      </div>
      <label className="grid gap-1.5 text-sm font-semibold">
        Acceptation des débutants
        <select
          name="debutants"
          defaultValue={filters.beginner}
          className={control}
        >
          <option value="">Toutes les missions</option>
          {Object.entries(beginnerOptions).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" className="min-h-11">
        Appliquer les filtres
      </Button>
      <Link
        href={missionsPath}
        className={buttonVariants({
          variant: "outline",
          className: "min-h-11 text-primary",
        })}
      >
        Réinitialiser les filtres
      </Link>
    </form>
  );
}

export async function MissionCatalog({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = missionFilters(await searchParams);
  const invalidRange =
    filters.minimum !== undefined &&
    filters.maximum !== undefined &&
    filters.minimum > filters.maximum;
  const [categories, cities, result] = await Promise.all([
    listMissionCategories(),
    listMissionCities(),
    invalidRange ? { missions: [], count: 0 } : listPublicMissions(filters),
  ]);
  const pages = Math.max(1, Math.ceil(result.count / missionPageSize));
  if (!invalidRange && filters.page > pages)
    redirect(missionCatalogHref(filters, pages));
  const formKey = missionCatalogHref(filters, 1);

  return (
    <main id="main-content" className="py-7 sm:py-10">
      <Container className="grid gap-6">
        <RequestBackLink href={servicesPath}>Nexora Services</RequestBackLink>
        <PageHeader
          title="Missions disponibles"
          description="Explorez les demandes de prestations ouvertes et trouvez celles qui correspondent à votre expertise."
        />
        <SearchBar key={formKey} filters={filters} />
        <CatalogFilterDrawer heading="Filtrer les missions">
          <FilterFields
            key={formKey}
            filters={filters}
            categories={categories}
            cities={cities}
          />
        </CatalogFilterDrawer>
        <div className="grid items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <aside
            aria-label="Filtres du catalogue"
            className="hidden rounded-2xl border bg-card p-4 lg:block"
          >
            <h2 className="mb-4 flex items-center gap-2 font-heading text-lg font-bold">
              <ListFilter aria-hidden="true" className="size-5 text-primary" />
              Filtres
            </h2>
            <FilterFields
              key={formKey}
              filters={filters}
              categories={categories}
              cities={cities}
            />
          </aside>
          <section
            aria-labelledby="mission-results"
            className="grid min-w-0 gap-4"
          >
            <h2 id="mission-results" className="font-heading text-lg font-bold">
              {invalidRange
                ? "Résultats"
                : `${result.count} ${result.count === 1 ? "mission" : "missions"}`}
            </h2>
            {invalidRange ? (
              <ErrorState
                title="Vérifiez le budget"
                description="Le maximum doit être supérieur ou égal au minimum."
              />
            ) : result.missions.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {result.missions.map((mission) => (
                  <MissionCard key={mission.id} mission={mission} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Aucune mission trouvée"
                description="Essayez une autre recherche ou élargissez vos filtres."
                action={
                  <Link
                    href={missionsPath}
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    Réinitialiser les filtres
                  </Link>
                }
              />
            )}
            {!invalidRange && (
              <CatalogPagination
                page={filters.page}
                previous={
                  filters.page > 1
                    ? missionCatalogHref(filters, filters.page - 1)
                    : undefined
                }
                next={
                  filters.page < pages
                    ? missionCatalogHref(filters, filters.page + 1)
                    : undefined
                }
              />
            )}
          </section>
        </div>
      </Container>
    </main>
  );
}

import { MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CatalogFilters, CatalogPath } from "../catalog";

import { CatalogHiddenFilters } from "./catalog-hidden-filters";

export function JobSearch({
  action,
  filters,
}: {
  action: CatalogPath;
  filters?: CatalogFilters;
}) {
  return (
    <form
      action={action}
      method="get"
      aria-label="Rechercher des offres"
      className="grid max-w-3xl gap-2 rounded-2xl border border-white/20 bg-white p-2 text-foreground shadow-lg sm:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_auto]"
    >
      {filters && (
        <CatalogHiddenFilters
          filters={filters}
          exclude={
            !filters.query && filters.sort === "recent"
              ? ["query", "city", "sort"]
              : ["query", "city"]
          }
        />
      )}
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-3.5 left-3 size-5 text-primary"
        />
        <Input
          type="search"
          name="q"
          aria-label="Métier ou mot-clé"
          placeholder="Métier ou mot-clé"
          defaultValue={filters?.query}
          maxLength={150}
          className="h-12 border-border bg-background px-3 pl-10 text-base md:text-sm"
        />
      </div>
      <div className="relative">
        <MapPin
          aria-hidden="true"
          className="pointer-events-none absolute top-3.5 left-3 size-5 text-primary"
        />
        <Input
          type="search"
          name="ville"
          aria-label="Ville"
          placeholder={filters?.location ? "Ville filtrée" : "Ville"}
          disabled={Boolean(filters?.location)}
          defaultValue={filters?.city}
          maxLength={100}
          className="h-12 border-border bg-background px-3 pl-10 text-base md:text-sm"
        />
      </div>
      <Button
        type="submit"
        className="h-12 rounded-lg px-5 font-semibold hover:bg-[#125941]"
      >
        Rechercher <Search aria-hidden="true" />
      </Button>
    </form>
  );
}

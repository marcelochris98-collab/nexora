import { catalogFilterParams, type CatalogFilters } from "../catalog";

type FilterKey = keyof typeof catalogFilterParams;

export function CatalogHiddenFilters({
  filters,
  exclude,
}: {
  filters: CatalogFilters;
  exclude: readonly FilterKey[];
}) {
  return (Object.keys(catalogFilterParams) as FilterKey[]).map((key) => {
    if (exclude.includes(key) || !filters[key]) return null;
    return (
      <input
        key={key}
        type="hidden"
        name={catalogFilterParams[key]}
        value={filters[key]}
      />
    );
  });
}

import { z } from "zod";
import { beginnerOptions, missionsPath, missionSorts } from "../domain/catalog";
import { workModes } from "../domain/request";

type SearchParams = Record<string, string | string[] | undefined>;

export function missionFilters(params: SearchParams) {
  const value = (key: string) =>
    typeof params[key] === "string" ? params[key].trim() : "";
  const query = value("q").slice(0, 150);
  const city = z.guid().safeParse(value("ville"));
  const category = value("categorie");
  const mode = value("mode");
  const beginner = value("debutants");
  const sort = value("tri");
  const page = value("page");
  const amount = (key: string) =>
    /^\d{1,14}$/.test(value(key)) ? Number(value(key)) : undefined;
  return {
    query,
    category: /^[a-z0-9][a-z0-9-]{0,119}$/.test(category) ? category : "",
    city: city.success ? city.data : "",
    mode: Object.hasOwn(workModes, mode) ? mode : "",
    minimum: amount("budget-min"),
    maximum: amount("budget-max"),
    beginner: Object.hasOwn(beginnerOptions, beginner) ? beginner : "",
    sort: Object.hasOwn(missionSorts, sort)
      ? sort
      : query
        ? "relevance"
        : "recent",
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  };
}

export type MissionFilters = ReturnType<typeof missionFilters>;

export function missionQuery(filters: MissionFilters) {
  return Object.entries({
    q: filters.query,
    categorie: filters.category,
    ville: filters.city,
    mode: filters.mode,
    "budget-min": filters.minimum === undefined ? "" : String(filters.minimum),
    "budget-max": filters.maximum === undefined ? "" : String(filters.maximum),
    debutants: filters.beginner,
    tri:
      filters.sort === (filters.query ? "relevance" : "recent")
        ? ""
        : filters.sort,
    page: filters.page > 1 ? String(filters.page) : "",
  }).filter(([, value]) => value !== "");
}

export function missionCatalogHref(
  filters: MissionFilters,
  page = filters.page,
) {
  const query = new URLSearchParams(
    missionQuery({ ...filters, page }),
  ).toString();
  return query ? `${missionsPath}?${query}` : missionsPath;
}

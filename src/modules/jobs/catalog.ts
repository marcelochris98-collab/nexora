import { z } from "zod";
import { experienceLevels } from "./offers";
import type { Database } from "@/lib/supabase/database.types";

export const publicJobSlug = z
  .string()
  .max(280)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

type JobRow = Database["public"]["Tables"]["job_offers"]["Row"];

export type JobCardData = Pick<
  JobRow,
  | "id"
  | "slug"
  | "title"
  | "contract_type"
  | "experience_level"
  | "work_mode"
  | "salary_min"
  | "salary_max"
  | "salary_period"
  | "currency"
  | "published_at"
  | "expires_at"
> & {
  company: string | null;
  location: { name: string } | null;
  category: { name: string; slug: string } | null;
};

export type CatalogFilters = {
  query: string;
  city: string;
  category: string;
  location: string;
  region: string;
  contract: string;
  experience: string;
  education: string;
  workMode: string;
  salary: string;
  published: string;
  sort: "relevance" | "recent" | "expiration";
  page: number;
};

export const catalogPageSize = 12;
export type CatalogPath = "/jobs" | "/stages";
export type SearchParams = Record<string, string | string[] | undefined>;

export function getCatalogFilters(input: SearchParams): CatalogFilters {
  const value = (key: string) =>
    typeof input[key] === "string" ? input[key].trim() : "";
  const category = value("categorie");
  const requestedLocation = value("localite");
  const location = z.guid().safeParse(requestedLocation).success
    ? requestedLocation
    : "";
  const requestedRegion = value("region");
  const region = z.guid().safeParse(requestedRegion).success
    ? requestedRegion
    : "";
  const query = value("q").slice(0, 150);
  const sort = value("tri");
  const code = (key: string) => {
    const requested = value(key);
    return /^[A-Z][A-Z0-9_]{0,29}$/.test(requested) ? requested : "";
  };
  const salary = value("salaire");
  const published = value("publication");
  const experience = value("experience");
  return {
    query,
    city: location ? "" : value("ville").slice(0, 100),
    category: publicJobSlug.safeParse(category).success ? category : "",
    location,
    region,
    contract: code("contrat").replace(/^INTERNSHIP$/, "STAGE"),
    experience: Object.hasOwn(experienceLevels, experience) ? experience : "",
    education: value("etudes").slice(0, 30).toLowerCase(),
    workMode: code("mode").replace(/^ONSITE$/, "ON_SITE"),
    salary: /^\d{1,14}$/.test(salary) ? String(Number(salary)) : "",
    published: Object.hasOwn(publicationDays, published) ? published : "",
    sort:
      sort === "recent" || sort === "expiration" || sort === "relevance"
        ? sort
        : query
          ? "relevance"
          : "recent",
    page: catalogPage(value("page")),
  };
}

export function catalogPage(value: unknown) {
  return z.coerce
    .number()
    .int()
    .min(1)
    .max(10000)
    .catch(1)
    .parse(typeof value === "string" ? value.trim() || 1 : 1);
}

export const catalogFilterParams = {
  query: "q",
  city: "ville",
  category: "categorie",
  location: "localite",
  region: "region",
  contract: "contrat",
  experience: "experience",
  education: "etudes",
  workMode: "mode",
  salary: "salaire",
  published: "publication",
  sort: "tri",
} as const;

export const publicationDays = {
  "24H": 1,
  "7D": 7,
  "30D": 30,
} as const;

export const publicationLabels: Record<string, string> = {
  "24H": "Dernières 24 heures",
  "7D": "7 derniers jours",
  "30D": "30 derniers jours",
};

export function catalogHref(
  path: CatalogPath,
  filters: CatalogFilters,
  overrides: Partial<CatalogFilters> = {},
) {
  const current = { ...filters, ...overrides };
  const params = new URLSearchParams();
  for (const key of Object.keys(
    catalogFilterParams,
  ) as (keyof typeof catalogFilterParams)[]) {
    if (current[key]) params.set(catalogFilterParams[key], current[key]);
  }
  if (params.get("tri") === (current.query ? "relevance" : "recent")) {
    params.delete("tri");
  }
  if (current.page > 1) params.set("page", String(current.page));
  return params.size ? `${path}?${params}` : path;
}

const contractLabels: Record<string, string> = {
  CDI: "CDI",
  CDD: "CDD",
  STAGE: "Stage",
  INTERNSHIP: "Stage",
  FULL_TIME: "Temps plein",
  PART_TIME: "Temps partiel",
};
const workModeLabels: Record<string, string> = {
  REMOTE: "À distance",
  HYBRID: "Hybride",
  ON_SITE: "Sur site",
  ONSITE: "Sur site",
};

export function jobContractLabel(value: string) {
  return contractLabels[value] ?? value;
}

export function jobWorkModeLabel(value: string) {
  return workModeLabels[value] ?? value;
}

const numberFormat = new Intl.NumberFormat("fr-CM");
const shortDate = new Intl.DateTimeFormat("fr-CM", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Douala",
});

export function catalogDate(value: string) {
  return shortDate.format(new Date(value));
}

export function jobSalary(job: JobCardData) {
  const {
    salary_min: min,
    salary_max: max,
    currency,
    salary_period: period,
  } = job;
  if (min === null && max === null) return null;
  const range =
    min !== null && max !== null && min !== max
      ? `${numberFormat.format(min)} à ${numberFormat.format(max)}`
      : numberFormat.format(min ?? max!);
  const bound = max === null ? "Dès " : min === null ? "Jusqu’à " : "";
  return `${bound}${range} ${currency === "XAF" ? "FCFA" : currency}${period ? ` · ${period}` : ""}`;
}

export function httpUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol) &&
      !parsed.username &&
      !parsed.password
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

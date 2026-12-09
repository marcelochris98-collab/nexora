import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";

export const internshipContracts = ["STAGE", "INTERNSHIP"] as const;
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
  sort: "recent" | "expiration";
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
  return {
    query: value("q").slice(0, 150),
    city: location ? "" : value("ville").slice(0, 100),
    category: publicJobSlug.safeParse(category).success ? category : "",
    location,
    sort: value("tri") === "expiration" ? "expiration" : "recent",
    page: z.coerce
      .number()
      .int()
      .min(1)
      .max(10000)
      .catch(1)
      .parse(value("page") || 1),
  };
}

export function catalogHref(
  path: CatalogPath,
  filters: CatalogFilters,
  overrides: Partial<CatalogFilters> = {},
) {
  const current = { ...filters, ...overrides };
  const params = new URLSearchParams();
  if (current.query) params.set("q", current.query);
  if (current.city) params.set("ville", current.city);
  if (current.category) params.set("categorie", current.category);
  if (current.location) params.set("localite", current.location);
  if (current.sort !== "recent") params.set("tri", current.sort);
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

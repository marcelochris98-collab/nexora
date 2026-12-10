import "server-only";

import { connection } from "next/server";
import { catalogPageSize, publicJobSlug, type SearchParams } from "../catalog";
import { publicJobsClient } from "./public-catalog";

export function companyFilters(input: SearchParams) {
  const text = (key: string, limit: number) =>
    typeof input[key] === "string" ? input[key].trim().slice(0, limit) : "";
  return {
    q: text("q", 200),
    domaine: text("domaine", 100),
    ville: text("ville", 100),
  };
}

export async function listCompanies(
  filters: ReturnType<typeof companyFilters>,
  page: number,
) {
  await connection();
  const { data, error } = await publicJobsClient().rpc(
    "search_company_directory",
    {
      name_query: filters.q || undefined,
      category_query: filters.domaine || undefined,
      city_query: filters.ville || undefined,
      result_page: page,
    },
  );
  if (error) throw error;
  return {
    companies: data.slice(0, catalogPageSize),
    more: data.length > catalogPageSize,
  };
}

export async function getDirectoryCompany(slug: string) {
  if (slug.length > 220 || !publicJobSlug.safeParse(slug).success) return null;
  await connection();
  const { data, error } = await publicJobsClient().rpc(
    "search_company_directory",
    { company_slug: slug },
  );
  if (error) throw error;
  return data[0] ?? null;
}

export async function listOfficialCompanyChannels(slug: string) {
  const { data, error } = await publicJobsClient().rpc(
    "list_company_official_channels",
    { company_slug: slug },
  );
  if (error) throw error;
  return data;
}

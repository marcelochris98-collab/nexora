import "server-only";

import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import {
  catalogPageSize,
  httpUrl,
  publicJobSlug,
  publicationDays,
  type CatalogFilters,
} from "../catalog";

export function publicJobsClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createClient<Database>(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
}

const cardSelect =
  "id,slug,title,company_id,contract_type,experience_level,work_mode,salary_min,salary_max,salary_period,currency,published_at,expires_at,location:locations(name),category:categories(name,slug)" as const;

function publicConditions(now: string) {
  return {
    expiry: `expires_at.is.null,expires_at.gt.${now}`,
    publication: `published_at.not.is.null,published_at.lte.${now}`,
  };
}

async function companyNames(ids: (string | null)[]) {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!unique.length) return new Map<string, string>();
  const { data, error } = await publicJobsClient().rpc(
    "list_public_job_companies",
    {
      company_ids: unique,
    },
  );
  if (error) throw error;
  return new Map(data.map(({ id, name }) => [id, name]));
}

export async function listPublicJobs(
  filters: CatalogFilters,
  stages = false,
  pageSize = catalogPageSize,
) {
  await connection();
  const days =
    publicationDays[filters.published as keyof typeof publicationDays];
  const result = await publicJobsClient().rpc("search_public_jobs", {
    search_query: filters.query || undefined,
    city_query: filters.city || undefined,
    location_id: filters.location || undefined,
    region_id: filters.region || undefined,
    filter_category_slug: filters.category || undefined,
    filter_contract_type: filters.contract || undefined,
    filter_experience_level: filters.experience || undefined,
    education_level: filters.education || undefined,
    filter_work_mode: filters.workMode || undefined,
    minimum_salary: filters.salary ? Number(filters.salary) : undefined,
    published_after: days
      ? new Date(Date.now() - days * 86400000).toISOString()
      : undefined,
    sort_mode: filters.sort,
    result_page: filters.page,
    result_size: pageSize,
    stages_only: stages,
  });
  if (result.error) throw result.error;
  const rows = result.data ?? [];
  return {
    jobs: rows
      .filter(({ id }) => id !== null)
      .map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        company: row.company_name,
        contract_type: row.contract_type,
        experience_level: row.experience_level,
        work_mode: row.work_mode,
        salary_min: row.salary_min,
        salary_max: row.salary_max,
        salary_period: row.salary_period,
        currency: row.currency,
        published_at: row.published_at,
        expires_at: row.expires_at,
        location: row.location_name ? { name: row.location_name } : null,
        category:
          row.category_name && row.category_slug
            ? { name: row.category_name, slug: row.category_slug }
            : null,
      })),
    count: rows[0]?.total_count ?? 0,
  };
}

export async function listCatalogReferences() {
  await connection();
  const db = publicJobsClient();
  const [categories, regions, cities, principalCities] = await Promise.all([
    db
      .from("categories")
      .select("id,name,slug")
      .order("name")
      .order("id")
      .limit(120),
    db
      .from("locations")
      .select("id,name")
      .eq("type", "REGION")
      .order("name")
      .order("id")
      .limit(120),
    db
      .from("locations")
      .select("id,name")
      .eq("type", "CITY")
      .order("name")
      .order("id")
      .limit(120),
    db
      .from("locations")
      .select("id,name")
      .eq("type", "CITY")
      .in("name", ["Yaoundé", "Douala"])
      .order("id"),
  ]);
  if (
    categories.error ||
    cities.error ||
    regions.error ||
    principalCities.error
  ) {
    throw (
      categories.error ?? cities.error ?? regions.error ?? principalCities.error
    );
  }
  return {
    categories: categories.data,
    regions: regions.data,
    cities: [
      ...new Map(
        [...principalCities.data, ...cities.data].map((entry) => [
          entry.id,
          entry,
        ]),
      ).values(),
    ],
  };
}

export async function listCatalogFilterValues() {
  await connection();
  const { data, error } = await publicJobsClient().rpc(
    "list_public_job_filter_values",
  );
  if (error) throw error;
  return data;
}

export async function listPublicJobCards(
  selection: { ids: string[] } | { companyId: string; page: number },
) {
  if ("ids" in selection && !selection.ids.length)
    return { jobs: [], count: 0 };
  await connection();
  const conditions = publicConditions(new Date().toISOString());
  let query = publicJobsClient()
    .from("job_offers")
    .select(cardSelect, { count: "exact" })
    .eq("status", "PUBLISHED")
    .or(conditions.expiry)
    .or(conditions.publication);
  if ("ids" in selection) {
    query = query.in("id", selection.ids);
  } else {
    const offset = (selection.page - 1) * catalogPageSize;
    query = query
      .eq("company_id", selection.companyId)
      .range(offset, offset + catalogPageSize - 1);
  }
  const result = await query
    .order("published_at", { ascending: false })
    .order("id");
  if (result.error) throw result.error;
  const names = await companyNames(
    result.data.map(({ company_id }) => company_id),
  );
  return {
    jobs: result.data.map(({ company_id, ...offer }) => ({
      ...offer,
      company: company_id ? (names.get(company_id) ?? null) : null,
    })),
    count: result.count ?? 0,
  };
}

export async function getPublicJob(slug: string) {
  if (!publicJobSlug.safeParse(slug).success) return null;
  await connection();
  const conditions = publicConditions(new Date().toISOString());
  const result = await publicJobsClient()
    .from("job_offers")
    .select(
      `${cardSelect},description,requirements,education_level,experience_min_months,source_url,verified_at,source:job_sources(name)`,
    )
    .eq("slug", slug)
    .eq("status", "PUBLISHED")
    .or(conditions.expiry)
    .or(conditions.publication)
    .maybeSingle();
  if (result.error) throw result.error;
  if (!result.data) return null;
  const { company_id, ...offer } = result.data;
  const [names, application] = await Promise.all([
    companyNames([company_id]),
    getPublicJobApplication(slug),
  ]);
  return {
    ...offer,
    company: company_id ? (names.get(company_id) ?? null) : null,
    canApply: Boolean(application),
  };
}

export async function getPublicJobApplication(slug: string) {
  if (!publicJobSlug.safeParse(slug).success) return null;
  const { data, error } = await publicJobsClient().rpc(
    "get_public_job_application",
    {
      job_slug: slug,
    },
  );
  if (error) throw error;
  return httpUrl(data);
}

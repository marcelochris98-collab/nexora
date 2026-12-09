import "server-only";

import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import {
  catalogPageSize,
  httpUrl,
  internshipContracts,
  publicJobSlug,
  type CatalogFilters,
} from "../catalog";

function client() {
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

function escaped(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

async function companyNames(ids: (string | null)[]) {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!unique.length) return new Map<string, string>();
  const { data, error } = await client().rpc("list_public_job_companies", {
    company_ids: unique,
  });
  if (error) throw error;
  return new Map(data.map(({ id, name }) => [id, name]));
}

export async function listPublicJobs(
  filters: CatalogFilters,
  stages = false,
  pageSize = catalogPageSize,
) {
  await connection();
  const db = client();
  const conditions = publicConditions(new Date().toISOString());
  let locationIds: string[] | undefined;
  if (filters.city) {
    const locations = await db
      .from("locations")
      .select("id")
      .eq("type", "CITY")
      .ilike("name", `%${escaped(filters.city)}%`);
    if (locations.error) throw locations.error;
    locationIds = locations.data.map(({ id }) => id);
    if (filters.location)
      locationIds = locationIds.filter((id) => id === filters.location);
    if (!locationIds.length) return { jobs: [], count: 0 };
  }
  let categoryId: string | undefined;
  if (filters.category) {
    const category = await db
      .from("categories")
      .select("id")
      .eq("slug", filters.category)
      .maybeSingle();
    if (category.error) throw category.error;
    if (!category.data) return { jobs: [], count: 0 };
    categoryId = category.data.id;
  }

  let query = db
    .from("job_offers")
    .select(cardSelect, { count: "exact" })
    .eq("status", "PUBLISHED")
    .or(conditions.expiry)
    .or(conditions.publication);
  if (stages) query = query.in("contract_type", internshipContracts);
  if (filters.query)
    query = query.ilike("title", `%${escaped(filters.query)}%`);
  if (categoryId) query = query.eq("category_id", categoryId);
  if (locationIds) query = query.in("location_id", locationIds);
  else if (filters.location) query = query.eq("location_id", filters.location);
  if (filters.sort === "expiration")
    query = query.order("expires_at", { ascending: true, nullsFirst: false });
  const offset = (filters.page - 1) * pageSize;
  const result = await query
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("id")
    .range(offset, offset + pageSize - 1);
  if (result.error) throw result.error;
  const rows = result.data;
  const companies = await companyNames(
    rows.map(({ company_id }) => company_id),
  );
  return {
    jobs: rows.map(({ company_id, ...row }) => ({
      ...row,
      company: company_id ? (companies.get(company_id) ?? null) : null,
    })),
    count: result.count ?? 0,
  };
}

export async function listCatalogReferences() {
  await connection();
  const db = client();
  const [categories, cities, principalCities] = await Promise.all([
    db
      .from("categories")
      .select("id,name,slug")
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
  if (categories.error || cities.error || principalCities.error) {
    throw categories.error ?? cities.error ?? principalCities.error;
  }
  return {
    categories: categories.data,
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

export async function getPublicJob(slug: string) {
  if (!publicJobSlug.safeParse(slug).success) return null;
  await connection();
  const conditions = publicConditions(new Date().toISOString());
  const result = await client()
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
  const { data, error } = await client().rpc("get_public_job_application", {
    job_slug: slug,
  });
  if (error) throw error;
  return httpUrl(data);
}

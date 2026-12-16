import "server-only";

import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import type { Database, Tables } from "@/lib/supabase/database.types";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { missionPageSize } from "../domain/catalog";
import type { MissionFilters } from "../schemas/catalog";

export type MissionCardData = Pick<
  Tables<"public_service_missions">,
  | "id"
  | "title"
  | "category_name"
  | "location_name"
  | "work_mode"
  | "budget_min"
  | "budget_max"
  | "deadline"
  | "beginner_accepted"
  | "published_at"
> & { summary: string };

type SearchRow = (MissionCardData | { id: null }) & { total_count: number };

function publicClient() {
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

export async function listPublicMissions(
  filters: MissionFilters,
  size = missionPageSize,
) {
  await connection();
  const { data, error } = await publicClient().rpc(
    "search_public_service_missions",
    {
      search_query: filters.query || undefined,
      filter_category: filters.category || undefined,
      filter_city: filters.city || undefined,
      filter_work_mode: filters.mode || undefined,
      minimum_budget: filters.minimum,
      maximum_budget: filters.maximum,
      filter_beginner: filters.beginner || undefined,
      sort_mode: filters.sort,
      result_page: filters.page,
      result_size: size,
    },
  );
  if (error) throw error;
  const rows: SearchRow[] = data;
  return {
    missions: rows.filter((row) => row.id !== null),
    count: rows[0]?.total_count ?? 0,
  };
}

export async function getPublicMission(id: string) {
  await connection();
  const { data, error } = await publicClient()
    .from("public_service_missions")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listMissionCategories() {
  await connection();
  const { data, error } = await publicClient()
    .from("categories")
    .select("name, slug")
    .order("name")
    .order("slug");
  if (error) throw error;
  return data;
}

export async function listMissionCities() {
  await connection();
  const { data, error } = await publicClient()
    .from("locations")
    .select("id, name")
    .eq("type", "CITY")
    .order("name")
    .order("id");
  if (error) throw error;
  return data;
}

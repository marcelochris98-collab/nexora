import "server-only";

import type { Tables } from "@/lib/supabase/database.types";
import type { requireSession } from "@/modules/identity/application/session";

type Database = Awaited<ReturnType<typeof requireSession>>["supabase"];
export type ServiceRequest = Tables<"service_request_workspace">;
export type RequestOption = { id: string; name: string };

export const requestsPerPage = 12;

export async function listRequests(
  supabase: Database,
  filters: {
    owner?: string;
    statuses: string[];
    category?: string;
    search?: string;
    page: number;
  },
) {
  let query = supabase
    .from("service_request_workspace")
    .select(
      "id, title, category_name, budget_min, budget_max, status, created_at, client_name",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (filters.owner) query = query.eq("client_id", filters.owner);
  if (filters.statuses.length) query = query.in("status", filters.statuses);
  if (filters.category) query = query.eq("category_id", filters.category);
  if (filters.search) {
    const term = filters.search.replace(/[\\%_]/g, "\\$&");
    query = query.ilike("title", `%${term}%`);
  }
  const offset = (filters.page - 1) * requestsPerPage;
  const { data, count, error } = await query.range(
    offset,
    offset + requestsPerPage - 1,
  );
  if (error?.code === "PGRST103") return { rows: [], count: 0 };
  if (error) throw error;
  return { rows: data, count: count ?? 0 };
}

export async function getRequest(
  supabase: Database,
  id: string,
  owner?: string,
) {
  let query = supabase
    .from("service_request_workspace")
    .select("*")
    .eq("id", id);
  if (owner) query = query.eq("client_id", owner);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data;
}

export async function requestHistory(supabase: Database, id: string) {
  const { data, error } = await supabase
    .from("service_status_history")
    .select("id, previous_status, new_status, reason, created_at")
    .eq("request_id", id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;
  return data;
}

export async function requestCategories(supabase: Database) {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .order("name");
  if (error) throw error;
  return data;
}

export async function requestOptions(supabase: Database) {
  const [categories, locations, companies] = await Promise.all([
    requestCategories(supabase),
    supabase.from("locations").select("id, name").order("name"),
    supabase.rpc("service_request_companies"),
  ]);
  if (locations.error) throw locations.error;
  if (companies.error) throw companies.error;
  return { categories, locations: locations.data, companies: companies.data };
}

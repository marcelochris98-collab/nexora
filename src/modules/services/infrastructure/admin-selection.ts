import "server-only";

import type { Tables } from "@/lib/supabase/database.types";
import type { requireSession } from "@/modules/identity/application/session";
import { requestsPerPage } from "./requests";

type Database = Awaited<ReturnType<typeof requireSession>>["supabase"];
export type AdminServiceProposal = Tables<"admin_service_proposals">;
export type AdminServiceAssignment = Tables<"admin_service_assignments">;

export async function listAdminServiceProposals(
  supabase: Database,
  {
    page,
    mission,
    shortlisted,
  }: { page: number; mission?: string; shortlisted?: boolean },
) {
  let query = supabase
    .from("admin_service_proposals")
    .select("*", { count: "exact" });
  if (mission) query = query.eq("request_id", mission);
  if (shortlisted)
    query = query.eq("status", "SHORTLISTED").not("shortlisted_at", "is", null);
  const offset = (page - 1) * requestsPerPage;
  const { data, error, count } = await query
    .order(shortlisted ? "shortlisted_at" : "created_at", { ascending: false })
    .order("id")
    .range(offset, offset + requestsPerPage - 1);
  if (error?.code === "PGRST103") return { rows: [], count: 0 };
  if (error) throw error;
  return { rows: data, count: count ?? 0 };
}

export async function readAdminServiceProposal(
  supabase: Database,
  mission: string,
  proposal: string,
) {
  const { data, error } = await supabase
    .from("admin_service_proposals")
    .select("*")
    .eq("request_id", mission)
    .eq("id", proposal)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listAdminServiceAssignments(
  supabase: Database,
  page: number,
) {
  const offset = (page - 1) * requestsPerPage;
  const { data, error, count } = await supabase
    .from("admin_service_assignments")
    .select("*", { count: "exact" })
    .order("assigned_at", { ascending: false, nullsFirst: false })
    .order("id")
    .range(offset, offset + requestsPerPage - 1);
  if (error?.code === "PGRST103") return { rows: [], count: 0 };
  if (error) throw error;
  return { rows: data, count: count ?? 0 };
}

import "server-only";

import type { Tables } from "@/lib/supabase/database.types";
import type { requireSession } from "@/modules/identity/application/session";
import { requestsPerPage } from "./requests";

type Database = Awaited<ReturnType<typeof requireSession>>["supabase"];
export type ServiceProposal = Tables<"service_proposal_workspace">;
export type ServiceAssignment = Tables<"service_assignment_workspace">;

export async function getProposalAccess(supabase: Database, id: string) {
  const { data, error } = await supabase
    .rpc("service_proposal_access", { mission_id: id })
    .single();
  if (error) throw error;
  return data;
}

export async function listProposals(
  supabase: Database,
  status: string | undefined,
  page: number,
) {
  let query = supabase
    .from("service_proposal_workspace")
    .select(
      "id, request_id, request_title, status, proposed_amount, estimated_duration_days, created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (status) query = query.eq("status", status);
  const offset = (page - 1) * requestsPerPage;
  const { data, error, count } = await query.range(
    offset,
    offset + requestsPerPage - 1,
  );
  if (error?.code === "PGRST103") return { rows: [], count: 0 };
  if (error) throw error;
  return { rows: data, count: count ?? 0 };
}

export async function getProposal(supabase: Database, id: string) {
  const { data, error } = await supabase
    .from("service_proposal_workspace")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getClientAssignments(
  supabase: Database,
  requestId: string,
) {
  const { data, error } = await supabase
    .from("service_assignment_workspace")
    .select("*")
    .eq("is_client", true)
    .eq("request_id", requestId)
    .order("assigned_at", { ascending: false, nullsFirst: false })
    .order("id");
  if (error) throw error;
  return data;
}

export async function listProviderAssignments(
  supabase: Database,
  page: number,
) {
  const offset = (page - 1) * requestsPerPage;
  const { data, error, count } = await supabase
    .from("service_assignment_workspace")
    .select("*", { count: "exact" })
    .eq("is_provider", true)
    .order("assigned_at", { ascending: false, nullsFirst: false })
    .order("id")
    .range(offset, offset + requestsPerPage - 1);
  if (error?.code === "PGRST103") return { rows: [], count: 0 };
  if (error) throw error;
  return { rows: data, count: count ?? 0 };
}

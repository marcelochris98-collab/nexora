import "server-only";

import type { Tables } from "@/lib/supabase/database.types";
import type { requireSession } from "@/modules/identity/application/session";
import { requestsPerPage } from "./requests";

type Database = Awaited<ReturnType<typeof requireSession>>["supabase"];
export type MissionFollowup = Tables<"service_mission_followup">;

export async function getMission(
  supabase: Database,
  id: string,
  role: "is_provider" | "is_admin",
) {
  const { data, error } = await supabase
    .from("service_mission_followup")
    .select("*")
    .eq("id", id)
    .eq(role, true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getClientMissions(supabase: Database, id: string) {
  const { data, error } = await supabase
    .from("service_mission_followup")
    .select("*")
    .eq("request_id", id)
    .eq("is_client", true)
    .order("assigned_at", { ascending: false })
    .order("id");
  if (error) throw error;
  return data;
}

export async function listMissions(
  supabase: Database,
  page: number,
  filters: { q: string; statut: string; confirmation: string },
) {
  const offset = (page - 1) * requestsPerPage;
  let query = supabase
    .from("service_mission_followup")
    .select("*", { count: "exact" })
    .eq("is_admin", true)
    .order("assigned_at", { ascending: false })
    .order("id");
  if (filters.q)
    query = query.ilike(
      "request_title",
      `%${filters.q.replace(/[\\%_]/g, "\\$&")}%`,
    );
  if (filters.statut) query = query.eq("status", filters.statut);
  if (filters.confirmation)
    query = query.eq("completion_status", filters.confirmation);

  const { data, error, count } = await query.range(
    offset,
    offset + requestsPerPage - 1,
  );
  if (error?.code === "PGRST103") return { rows: [], count: 0 };
  if (error) throw error;
  return { rows: data, count: count ?? 0 };
}

export async function listCompletions(supabase: Database, id: string) {
  const { data, error } = await supabase
    .from("service_completion_records")
    .select("id,submitted_at,decided_at,decision,reason,evidence_path")
    .eq("assignment_id", id)
    .order("submitted_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;

  return Promise.all(
    data.map(async ({ evidence_path: path, ...record }) => {
      const signed =
        path &&
        (await supabase.storage
          .from("service-evidence")
          .createSignedUrl(path, 120, { download: true }));
      return {
        ...record,
        proof: signed ? (signed.data?.signedUrl ?? null) : null,
        hasProof: Boolean(path),
      };
    }),
  );
}

import "server-only";

import { redirect } from "next/navigation";
import { getConfirmedPublicAccount } from "@/modules/identity/application/public-account";
import { loginHref } from "@/modules/identity/schemas/login-return";
import { catalogPageSize } from "../catalog";
import { listPublicJobCards } from "./public-catalog";

export async function bookmarkState(ids: string[]) {
  const account = await getConfirmedPublicAccount();
  if (!account || !ids.length)
    return { connected: Boolean(account), ids: new Set<string>() };
  const { data, error } = await account.supabase
    .from("job_bookmarks")
    .select("job_id")
    .eq("user_id", account.user.id)
    .in("job_id", ids);
  if (error) return null;
  return { connected: true, ids: new Set(data.map(({ job_id }) => job_id)) };
}

export async function listBookmarks(page: number) {
  const account = await getConfirmedPublicAccount();
  if (!account) redirect(loginHref("/favoris"));
  const start = (page - 1) * catalogPageSize;
  const { data, count, error } = await account.supabase
    .from("job_bookmarks")
    .select("job_id", { count: "exact" })
    .eq("user_id", account.user.id)
    .order("created_at", { ascending: false })
    .order("job_id")
    .range(start, start + catalogPageSize - 1);
  if (error) throw error;
  const { jobs } = await listPublicJobCards({
    ids: data.map(({ job_id }) => job_id),
  });
  const available = new Map(jobs.map((job) => [job.id, job]));
  return {
    entries: data.map(({ job_id }) => ({
      id: job_id,
      job: available.get(job_id),
    })),
    count: count ?? 0,
  };
}

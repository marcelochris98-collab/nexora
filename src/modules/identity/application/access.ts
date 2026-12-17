import "server-only";

import { redirect } from "next/navigation";
import { requireSession } from "./session";

type Session = Awaited<ReturnType<typeof requireSession>>;

export async function getAccountRoles(session: Session) {
  const { data, error } = await session.supabase
    .from("user_roles")
    .select("roles!inner(code)")
    .eq("user_id", session.user.id);

  if (error) throw error;
  return data.map(({ roles }) => roles.code);
}

export async function isActiveAccount({ supabase, user }: Session) {
  const { data, error } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;
  return data?.status === "ACTIVE";
}

export async function requireAdministratorAccount({ readOnly = false } = {}) {
  const session = await requireSession({ readOnly });
  const roles = await getAccountRoles(session);
  if (!roles.includes("ADMIN") || !(await isActiveAccount(session)))
    redirect("/espace");
  return session;
}

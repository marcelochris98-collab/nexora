import "server-only";

import { redirect } from "next/navigation";
import { requireSession } from "./session";

export async function getAccountRoles(
  session: Awaited<ReturnType<typeof requireSession>>,
) {
  const { data, error } = await session.supabase
    .from("user_roles")
    .select("roles!inner(code)")
    .eq("user_id", session.user.id);

  if (error) throw error;
  return data.map(({ roles }) => roles.code);
}

export async function requireAdministratorAccount({ readOnly = false } = {}) {
  const session = await requireSession({ readOnly });
  const roles = await getAccountRoles(session);
  if (!roles.includes("ADMIN")) redirect("/espace");
  return session;
}

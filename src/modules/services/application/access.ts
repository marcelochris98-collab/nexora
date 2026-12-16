import "server-only";

import { redirect } from "next/navigation";
import { getAccountRoles } from "@/modules/identity/application/access";
import { requireMfaAdministrator } from "@/modules/identity/application/admin-access";
import { requireSession } from "@/modules/identity/application/session";

type Session = Awaited<ReturnType<typeof requireSession>>;

export async function isActiveServiceAccount({ supabase, user }: Session) {
  const { data, error } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;
  return data?.status === "ACTIVE";
}

export async function getServiceClient(returnTo: string, readOnly = true) {
  const session = await requireSession({ readOnly, returnTo });
  const [roles, active] = await Promise.all([
    getAccountRoles(session),
    isActiveServiceAccount(session),
  ]);
  return active && roles.includes("CLIENT") ? session : null;
}

export async function requireServiceAdministrator(readOnly = true) {
  const session = await requireMfaAdministrator({ readOnly });
  if (!(await isActiveServiceAccount(session))) redirect("/espace");
  return session;
}

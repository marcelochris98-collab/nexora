import "server-only";

import { redirect } from "next/navigation";
import { requireAdministratorAccount } from "@/modules/identity/application/access";

export async function requireJobsAdministrator({ readOnly = false } = {}) {
  const session = await requireAdministratorAccount({ readOnly });
  const { supabase } = session;
  const [assurance, factors] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);
  if (
    assurance.data?.currentLevel !== "aal2" ||
    !factors.data?.totp.some(({ status }) => status === "verified")
  ) {
    redirect("/admin");
  }
  return session;
}

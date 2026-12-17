import "server-only";

import {
  getAccountRoles,
  isActiveAccount,
} from "@/modules/identity/application/access";
import { requireMfaAdministrator } from "@/modules/identity/application/admin-access";
import { requireSession } from "@/modules/identity/application/session";

async function getServiceAccount(
  role: "CLIENT" | "PROVIDER",
  returnTo: string,
  readOnly: boolean,
) {
  const session = await requireSession({ readOnly, returnTo });
  const [roles, active] = await Promise.all([
    getAccountRoles(session),
    isActiveAccount(session),
  ]);
  return active && roles.includes(role) ? session : null;
}

export async function getServiceClient(returnTo: string, readOnly = true) {
  return getServiceAccount("CLIENT", returnTo, readOnly);
}

export async function getServiceProvider(returnTo: string, readOnly = true) {
  return getServiceAccount("PROVIDER", returnTo, readOnly);
}

export async function requireServiceAdministrator(readOnly = true) {
  return requireMfaAdministrator({ readOnly });
}

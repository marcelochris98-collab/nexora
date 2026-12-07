import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { primaryNavigation } from "@/config/brand";
import { AuthPage } from "@/modules/identity/presentation/auth-page";
import { requireSession } from "@/modules/identity/application/session";
import { SignOutButton } from "@/modules/identity/presentation/sign-out-button";
import { getAccountRoles } from "@/modules/identity/application/access";

export const metadata: Metadata = {
  title: "Mon espace — Nexora",
  robots: { index: false },
};

async function AccountOverview() {
  const session = await requireSession({ readOnly: true });
  const roles = await getAccountRoles(session);
  return (
    <div className="grid gap-4">
      <p className="break-all text-sm">
        Compte connecté <strong>{session.user.email}</strong>
      </p>
      <nav
        aria-label="Mon compte"
        className="flex flex-wrap gap-4 font-medium text-primary underline underline-offset-4"
      >
        <Link href="/profil">Mon profil</Link>
        <Link href="/parametres">Paramètres</Link>
        {roles.includes("ADMIN") && <Link href="/admin">Administration</Link>}
      </nav>
      <ul
        className="grid gap-2 rounded-lg border border-border p-3 text-muted-foreground"
        aria-label="Modules métier"
      >
        {primaryNavigation.map(({ label, href }) => (
          <li key={href} className="flex justify-between gap-2">
            <Link
              href={href}
              className="font-medium text-primary underline underline-offset-4"
            >
              {label}
            </Link>
            <span>À venir</span>
          </li>
        ))}
      </ul>
      <SignOutButton />
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <AuthPage title="Mon espace" description="Retrouve ton compte Nexora.">
      <Suspense fallback={<LoadingState label="Chargement de ton espace…" />}>
        <AccountOverview />
      </Suspense>
    </AuthPage>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { AuthPage } from "@/modules/identity/presentation/auth-page";
import { requireSession } from "@/modules/identity/application/session";
import { SignOutButton } from "@/modules/identity/presentation/sign-out-button";

export const metadata: Metadata = {
  title: "Mon espace — Nexora",
  robots: { index: false },
};

async function AccountOverview() {
  const { user } = await requireSession({ readOnly: true });
  return (
    <div className="grid gap-4">
      <p className="break-all text-sm">
        Compte connecté <strong>{user.email}</strong>
      </p>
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

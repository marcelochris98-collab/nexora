import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { requireAdministratorAccount } from "@/modules/identity/application/access";
import { AdminMfaForm } from "@/modules/identity/presentation/admin-mfa-form";
import { AuthPage } from "@/modules/identity/presentation/auth-page";

export const metadata: Metadata = {
  title: "Administration — Nexora",
  robots: { index: false },
};

async function AdministrationGate() {
  const { supabase } = await requireAdministratorAccount({ readOnly: true });
  const [assurance, factors] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);
  if (assurance.error || factors.error)
    return (
      <p role="alert">La vérification de l’accès a échoué. Recharge la page.</p>
    );

  const factor = factors.data.totp[0];
  if (factor && assurance.data.currentLevel === "aal2") {
    return (
      <div className="grid gap-3">
        <p role="status" className="font-medium text-primary">
          Accès administratif confirmé.
        </p>
        <Link
          href="/admin/commissions"
          className="w-fit text-sm font-semibold text-primary underline underline-offset-4"
        >
          Commissions et règlements
        </Link>
        <Link
          href="/admin/prospects"
          className="w-fit text-sm font-semibold text-primary underline underline-offset-4"
        >
          Prospection commerciale
        </Link>
        <Link
          href="/admin/jobs/offres"
          className="w-fit text-sm font-semibold text-primary underline underline-offset-4"
        >
          Administrer les offres d’emploi
        </Link>
        <Link
          href="/admin/jobs/entreprises"
          className="w-fit text-sm font-semibold text-primary underline underline-offset-4"
        >
          Administrer les référentiels Jobs
        </Link>
        <Link
          href="/admin/services/demandes"
          className="w-fit text-sm font-semibold text-primary underline underline-offset-4"
        >
          Modérer les demandes de prestations
        </Link>
      </div>
    );
  }
  return <AdminMfaForm existingFactorId={factor?.id} />;
}

export default function AdministrationPage() {
  return (
    <AuthPage
      title="Administration"
      description="Accès réservé à l’équipe Nexora."
    >
      <Suspense fallback={<LoadingState label="Vérification de l’accès…" />}>
        <AdministrationGate />
      </Suspense>
    </AuthPage>
  );
}

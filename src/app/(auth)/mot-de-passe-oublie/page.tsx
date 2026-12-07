import type { Metadata } from "next";
import { AuthLayout } from "@/modules/identity/presentation/auth-layout";
import { RecoveryRequestForm } from "@/modules/identity/presentation/recovery-request-form";

export const metadata: Metadata = {
  title: "Mot de passe oublié — Nexora",
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Mot de passe oublié"
      description="Saisis l’adresse e-mail de ton compte pour recevoir un lien."
    >
      <RecoveryRequestForm />
    </AuthLayout>
  );
}

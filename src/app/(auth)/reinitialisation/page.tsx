import type { Metadata } from "next";
import { AuthLayout } from "@/modules/identity/presentation/auth-layout";
import { ResetPasswordForm } from "@/modules/identity/presentation/reset-password-form";

export const metadata: Metadata = {
  title: "Réinitialiser le mot de passe — Nexora",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      title="Choisir un nouveau mot de passe"
      description="Utilise le lien reçu par e-mail pour définir un nouveau mot de passe."
    >
      <ResetPasswordForm />
    </AuthLayout>
  );
}

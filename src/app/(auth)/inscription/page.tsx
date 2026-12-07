import type { Metadata } from "next";
import { AuthPage } from "@/modules/identity/presentation/auth-page";
import { RegistrationForm } from "@/modules/identity/presentation/registration-form";

export const metadata: Metadata = {
  title: "Inscription — Nexora",
  robots: { index: false },
};

export default function RegistrationPage() {
  return (
    <AuthPage
      title="Créer un compte"
      description="Inscription de test sur Nexora. Un code sera envoyé pour vérifier ton adresse e-mail."
    >
      <RegistrationForm />
    </AuthPage>
  );
}

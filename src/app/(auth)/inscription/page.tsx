import type { Metadata } from "next";
import { AuthLayout } from "@/modules/identity/presentation/auth-layout";
import { RegistrationForm } from "@/modules/identity/presentation/registration-form";

export const metadata: Metadata = {
  title: "Inscription — Nexora",
  robots: { index: false },
};

export default function RegistrationPage() {
  return (
    <AuthLayout
      title="Créez votre compte"
      description="Rejoignez Nexora et accédez aux opportunités, services et talents de notre plateforme."
    >
      <RegistrationForm />
    </AuthLayout>
  );
}

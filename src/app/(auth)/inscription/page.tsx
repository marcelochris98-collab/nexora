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
      description="Rejoignez la communauté Nexora et accédez à toutes les opportunités."
    >
      <RegistrationForm />
    </AuthLayout>
  );
}

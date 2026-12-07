import type { Metadata } from "next";
import { AuthLayout } from "@/modules/identity/presentation/auth-layout";
import { VerificationForm } from "@/modules/identity/presentation/verification-form";

export const metadata: Metadata = {
  title: "Vérification e-mail — Nexora",
  robots: { index: false },
};

export default function EmailVerificationPage() {
  return (
    <AuthLayout
      title="Vérifie ton adresse e-mail"
      description="Saisis le code à 6 chiffres du dernier e-mail Nexora. En test local, retrouve-le dans Mailpit."
    >
      <VerificationForm />
    </AuthLayout>
  );
}

import type { Metadata } from "next";
import { AuthLayout } from "@/modules/identity/presentation/auth-layout";
import { LoginForm } from "@/modules/identity/presentation/login-form";

export const metadata: Metadata = {
  title: "Connexion — Nexora",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <AuthLayout
      title="Bon retour parmi nous"
      description="Connectez-vous à votre espace Nexora."
      backTo="/"
    >
      <LoginForm />
    </AuthLayout>
  );
}

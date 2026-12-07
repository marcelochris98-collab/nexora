import type { Metadata } from "next";
import { AuthLayout } from "@/modules/identity/presentation/auth-layout";
import { LoginForm } from "@/modules/identity/presentation/login-form";

export const metadata: Metadata = {
  title: "Connexion — Nexora",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <AuthLayout title="Se connecter" description="Accède à ton espace Nexora.">
      <LoginForm />
    </AuthLayout>
  );
}

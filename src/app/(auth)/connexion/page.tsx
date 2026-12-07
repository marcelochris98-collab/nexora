import type { Metadata } from "next";
import { AuthPage } from "@/modules/identity/presentation/auth-page";
import { LoginForm } from "@/modules/identity/presentation/login-form";

export const metadata: Metadata = {
  title: "Connexion — Nexora",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <AuthPage title="Se connecter" description="Accède à ton espace Nexora.">
      <LoginForm />
    </AuthPage>
  );
}

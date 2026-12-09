import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/modules/identity/presentation/auth-layout";
import { LoginForm } from "@/modules/identity/presentation/login-form";

import { loginReturnPath } from "@/modules/identity/schemas/login-return";

export const metadata: Metadata = {
  title: "Connexion — Nexora",
  robots: { index: false },
};

async function LoginWithReturn({
  searchParams,
}: Pick<PageProps<"/connexion">, "searchParams">) {
  const { retour } = await searchParams;
  return <LoginForm returnTo={loginReturnPath(retour)} />;
}

export default function LoginPage({ searchParams }: PageProps<"/connexion">) {
  return (
    <AuthLayout
      title="Bon retour parmi nous"
      description="Connectez-vous à votre espace Nexora."
      backTo="/"
    >
      <Suspense fallback={<p role="status">Chargement du formulaire…</p>}>
        <LoginWithReturn searchParams={searchParams} />
      </Suspense>
    </AuthLayout>
  );
}

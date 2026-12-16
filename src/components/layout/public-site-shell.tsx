import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { brandConfig } from "@/config/brand";
import { hasConfirmedPublicAccount } from "@/modules/identity/application/public-account";
import { AuthLogo } from "@/modules/identity/presentation/auth-logo";
import { PublicNavigation } from "./public-navigation";

function BrandLink() {
  return (
    <Link
      href="/"
      aria-label="Nexora — accueil"
      className="shrink-0 rounded-sm"
    >
      <AuthLogo onLight className="w-28 sm:w-32" />
    </Link>
  );
}

async function AccountNavigation() {
  return <PublicNavigation connected={await hasConfirmedPublicAccount()} />;
}

export function PublicSiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-white shadow-sm">
        <Container className="flex min-h-16 items-center justify-between gap-4">
          <BrandLink />
          <Suspense fallback={null}>
            <AccountNavigation />
          </Suspense>
        </Container>
      </header>
      {children}
      <footer className="border-t border-border bg-card">
        <Container className="flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-3">
            <BrandLink />
            <p className="text-sm text-muted-foreground">
              {brandConfig.tagline}
            </p>
          </div>
          <nav
            aria-label="Pied de page"
            className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium text-primary"
          >
            <Link href="/jobs" className="hover:underline">
              Emplois
            </Link>
            <Link href="/stages" className="hover:underline">
              Stages
            </Link>
            <Link href="/services" className="hover:underline">
              Services
            </Link>
            <Link href="/entreprises" className="hover:underline">
              Entreprises
            </Link>
            <Link href="/#a-propos" className="hover:underline">
              À propos de Nexora
            </Link>
            <Link href="/connexion" className="hover:underline">
              Connexion
            </Link>
          </nav>
        </Container>
      </footer>
    </>
  );
}

import type { Metadata } from "next";
import {
  ArrowRight,
  Bookmark,
  ClipboardList,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { primaryNavigation } from "@/config/brand";
import { AuthPage } from "@/modules/identity/presentation/auth-page";
import { requireSession } from "@/modules/identity/application/session";
import { SignOutButton } from "@/modules/identity/presentation/sign-out-button";
import { getAccountRoles } from "@/modules/identity/application/access";

export const metadata: Metadata = {
  title: "Mon espace — Nexora",
  robots: { index: false },
};

async function AccountOverview() {
  const session = await requireSession({ readOnly: true });
  const roles = await getAccountRoles(session);
  return (
    <div className="grid gap-5">
      <Card className="border-primary/15 bg-primary/5 py-4">
        <CardContent>
          <p className="text-sm text-muted-foreground">Compte connecté</p>
          <p className="mt-1 break-all font-heading font-semibold">
            {session.user.email}
          </p>
        </CardContent>
      </Card>
      <nav aria-label="Mon compte" className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/profil"
          className="group flex min-h-20 items-center gap-3 rounded-xl border border-border bg-background p-4 transition-all hover:border-primary/40 hover:shadow-sm"
        >
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <UserRound aria-hidden="true" className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block font-heading font-semibold">Mon profil</span>
            <span className="text-sm text-muted-foreground">
              Informations et compétences
            </span>
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1"
          />
        </Link>
        <Link
          href="/parametres"
          className="group flex min-h-20 items-center gap-3 rounded-xl border border-border bg-background p-4 transition-all hover:border-primary/40 hover:shadow-sm"
        >
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Settings aria-hidden="true" className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block font-heading font-semibold">Paramètres</span>
            <span className="text-sm text-muted-foreground">
              Sécurité et compte
            </span>
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1"
          />
        </Link>
        <Link
          href="/favoris"
          className="group flex min-h-20 items-center gap-3 rounded-xl border border-border bg-background p-4 transition-all hover:border-primary/40 hover:shadow-sm"
        >
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Bookmark aria-hidden="true" className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block font-heading font-semibold">
              Mes favoris
            </span>
            <span className="text-sm text-muted-foreground">
              Offres enregistrées
            </span>
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1"
          />
        </Link>
        {roles.includes("CLIENT") && (
          <Link
            href="/espace/mes-demandes"
            className="group flex min-h-20 items-center gap-3 rounded-xl border border-border bg-background p-4 transition-all hover:border-primary/40 hover:shadow-sm"
          >
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ClipboardList aria-hidden="true" className="size-5" />
            </span>
            <span className="flex-1">
              <span className="block font-heading font-semibold">
                Mes demandes
              </span>
              <span className="text-sm text-muted-foreground">
                Brouillons et suivi des prestations
              </span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1"
            />
          </Link>
        )}
        {roles.includes("ADMIN") && (
          <Link
            href="/admin"
            className="group flex min-h-20 items-center gap-3 rounded-xl border border-border bg-background p-4 transition-all hover:border-primary/40 hover:shadow-sm sm:col-span-2"
          >
            <span className="flex size-10 items-center justify-center rounded-lg bg-secondary/25 text-primary">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
            <span className="flex-1">
              <span className="block font-heading font-semibold">
                Administration
              </span>
              <span className="text-sm text-muted-foreground">
                Accès sécurisé à l’équipe
              </span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1"
            />
          </Link>
        )}
      </nav>
      <Card className="py-0">
        <CardHeader>
          <CardTitle>Univers Nexora</CardTitle>
        </CardHeader>
        <CardContent>
          <ul
            className="grid gap-2 text-muted-foreground"
            aria-label="Modules métier"
          >
            {primaryNavigation.map(({ label, href }) => (
              <li
                key={href}
                className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-3"
              >
                <Link
                  href={href}
                  className="font-medium text-primary underline underline-offset-4"
                >
                  {label}
                </Link>
                <span>
                  {label === "Services" ? "Demandes clients" : "À venir"}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <SignOutButton />
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <AuthPage title="Mon espace" description="Retrouve ton compte Nexora.">
      <Suspense fallback={<LoadingState label="Chargement de ton espace…" />}>
        <AccountOverview />
      </Suspense>
    </AuthPage>
  );
}

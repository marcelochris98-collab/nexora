import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BriefcaseBusiness,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutList,
  Send,
  Settings,
  ShieldCheck,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { Card, CardContent } from "@/components/ui/card";
import { careerPassportPath } from "@/modules/career/domain/passport";
import { careerProfilePath } from "@/modules/career/domain/profile";
import { getAccountRoles } from "@/modules/identity/application/access";
import { requireSession } from "@/modules/identity/application/session";
import { AuthPage } from "@/modules/identity/presentation/auth-page";
import { SignOutButton } from "@/modules/identity/presentation/sign-out-button";
import { missionsPath } from "@/modules/services/domain/catalog";
import {
  assignedMissionsPath,
  proposalsPath,
} from "@/modules/services/domain/proposal";
import {
  clientRequestsPath,
  newRequestPath,
} from "@/modules/services/domain/request";

export const metadata: Metadata = {
  title: "Mon espace — Nexora",
  robots: { index: false },
};

type WorkspaceLink = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

const accountLinks: WorkspaceLink[] = [
  {
    href: "/profil",
    label: "Mon profil",
    description: "Informations et compétences",
    icon: UserRound,
  },
  {
    href: careerProfilePath,
    label: "Mon profil professionnel",
    description: "Compétences, parcours, portfolio et documents",
    icon: GraduationCap,
  },
  {
    href: careerPassportPath,
    label: "Mon passeport professionnel",
    description: "Synthèse, réalisations et références",
    icon: BadgeCheck,
  },
  {
    href: "/parametres",
    label: "Paramètres",
    description: "Sécurité et compte",
    icon: Settings,
  },
];

const candidateLinks: WorkspaceLink[] = [
  {
    href: "/jobs",
    label: "Emplois",
    description: "Offres d’emploi publiées",
    icon: BriefcaseBusiness,
  },
  {
    href: "/stages",
    label: "Stages",
    description: "Stages disponibles",
    icon: GraduationCap,
  },
  {
    href: "/favoris",
    label: "Mes favoris",
    description: "Offres enregistrées",
    icon: Bookmark,
  },
];

const providerLinks: WorkspaceLink[] = [
  {
    href: missionsPath,
    label: "Missions disponibles",
    description: "Catalogue des missions ouvertes",
    icon: Wrench,
  },
  {
    href: proposalsPath,
    label: "Mes propositions",
    description: "Envois, statuts et retraits",
    icon: Send,
  },
  {
    href: assignedMissionsPath,
    label: "Mes missions",
    description: "Prestations qui vous sont attribuées",
    icon: BriefcaseBusiness,
  },
  {
    href: "/profil#profil-professionnel",
    label: "Profil professionnel",
    description: "Présentation, compétences et disponibilité",
    icon: FileText,
  },
];

const clientLinks: WorkspaceLink[] = [
  {
    href: newRequestPath,
    label: "Déposer une demande",
    description: "Décrire une nouvelle prestation",
    icon: ClipboardList,
  },
  {
    href: clientRequestsPath,
    label: "Mes demandes",
    description: "Brouillons et suivi des prestations",
    icon: FileText,
  },
  {
    href: `${clientRequestsPath}?statut=attribuees`,
    label: "Missions attribuées",
    description: "Suivi de vos demandes attribuées",
    icon: LayoutList,
  },
];

const adminLink: WorkspaceLink = {
  href: "/admin",
  label: "Administration",
  description: "Accès sécurisé à l’équipe",
  icon: ShieldCheck,
};

function WorkspaceLinks({
  id,
  title,
  links,
}: {
  id: string;
  title: string;
  links: WorkspaceLink[];
}) {
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h2 id={id} className="font-heading text-lg font-bold">
        {title}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {links.map(({ href, label, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex min-h-20 items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-heading font-semibold">{label}</span>
              <span className="text-sm text-muted-foreground">
                {description}
              </span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}

async function AccountOverview() {
  const session = await requireSession({ readOnly: true });
  const roles = await getAccountRoles(session);
  return (
    <div className="grid gap-6">
      <Card className="border-primary/15 bg-primary/5 py-4">
        <CardContent>
          <p className="text-sm text-muted-foreground">Compte connecté</p>
          <p className="mt-1 font-heading font-semibold break-all">
            {session.user.email}
          </p>
        </CardContent>
      </Card>
      {roles.includes("CANDIDATE") && (
        <WorkspaceLinks id="candidat" title="Candidat" links={candidateLinks} />
      )}
      {roles.includes("PROVIDER") && (
        <WorkspaceLinks
          id="prestataire"
          title="Prestataire"
          links={providerLinks}
        />
      )}
      {roles.includes("CLIENT") && (
        <WorkspaceLinks id="client" title="Client" links={clientLinks} />
      )}
      <WorkspaceLinks
        id="compte"
        title="Mon compte"
        links={
          roles.includes("ADMIN") ? [...accountLinks, adminLink] : accountLinks
        }
      />
      <SignOutButton />
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <AuthPage
      title="Mon espace"
      description="Retrouve ton compte Nexora."
      maxWidth="4xl"
    >
      <Suspense fallback={<LoadingState label="Chargement de ton espace…" />}>
        <AccountOverview />
      </Suspense>
    </AuthPage>
  );
}

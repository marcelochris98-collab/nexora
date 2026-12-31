import { BriefcaseBusiness, ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { brandConfig } from "@/config/brand";
import { SignOutButton } from "@/modules/identity/presentation/sign-out-button";
import { jobReferences, type ReferenceKey } from "@/modules/jobs/references";

const serviceSections = {
  commissions: {
    title: "Commissions et règlements",
    href: "/admin/commissions",
  },
  prospects: { title: "Prospection commerciale", href: "/admin/prospects" },
  demandes: {
    title: "Demandes de prestations",
    href: "/admin/services/demandes",
  },
  propositions: {
    title: "Propositions reçues",
    href: "/admin/services/propositions",
  },
  preselections: {
    title: "Présélections",
    href: "/admin/services/preselections",
  },
  missions: {
    title: "Suivi des missions",
    href: "/admin/services/missions",
  },
  attributions: {
    title: "Missions attribuées",
    href: "/admin/services/attributions",
  },
} as const;

type AdminSection =
  ReferenceKey | "offres" | "signalements" | keyof typeof serviceSections;
const sections = {
  offres: { title: "Offres d’emploi" },
  signalements: { title: "Signalements" },
  ...jobReferences,
  ...serviceSections,
};

function AdminNavigation({ current }: { current: AdminSection }) {
  return (
    <nav
      aria-label={
        Object.hasOwn(serviceSections, current)
          ? "Rubriques du back-office"
          : "Référentiels Jobs"
      }
      className="grid gap-1"
    >
      {Object.entries(sections).map(([key, section]) => (
        <Link
          key={key}
          href={"href" in section ? section.href : `/admin/jobs/${key}`}
          aria-current={current === key ? "page" : undefined}
          className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:font-semibold aria-[current=page]:text-primary"
        >
          {section.title}
        </Link>
      ))}
    </nav>
  );
}

export function AdminLayout({
  current,
  children,
}: {
  current: AdminSection;
  children: ReactNode;
}) {
  const sectionTitle =
    current === "prospects" || current === "commissions"
      ? "Administration Business"
      : Object.hasOwn(serviceSections, current)
        ? "Administration Services"
        : "Administration Jobs";
  return (
    <>
      <header className="border-b bg-card">
        <Container className="flex min-h-16 flex-wrap items-center justify-between gap-3 py-2">
          <Link href="/admin" className="font-heading font-bold text-primary">
            {brandConfig.name}{" "}
            <span className="ml-2 text-xs font-medium text-muted-foreground">
              Administration
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/espace"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Mon espace
            </Link>
            <SignOutButton />
          </div>
        </Container>
      </header>
      <main id="main-content" className="py-6 sm:py-10">
        <Container>
          <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
            <aside className="self-start rounded-xl border bg-card p-3 lg:sticky lg:top-6">
              <details className="lg:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md px-3 font-heading text-sm font-semibold">
                  {sectionTitle}{" "}
                  <ChevronDown aria-hidden="true" className="size-4" />
                </summary>
                <AdminNavigation current={current} />
              </details>
              <div className="hidden lg:block">
                <div className="mb-2 flex items-center gap-2 border-b px-3 py-3 font-heading text-sm font-semibold">
                  <BriefcaseBusiness
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />{" "}
                  {sectionTitle}
                </div>
                <AdminNavigation current={current} />
              </div>
            </aside>
            <div className="min-w-0">
              <nav
                aria-label="Fil d’Ariane"
                className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
              >
                <Link
                  href="/admin"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  Administration
                </Link>
                <ChevronRight aria-hidden="true" className="size-3" />
                <span aria-current="page">{sections[current].title}</span>
              </nav>
              {children}
            </div>
          </div>
        </Container>
      </main>
    </>
  );
}

import { ArrowLeft, ClipboardList, Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingState } from "@/components/shared/loading-state";
import { buttonVariants } from "@/components/ui/button";
import { newRequestPath } from "../domain/request";

export function RequestLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main-content" className="bg-background py-7 sm:py-10">
      <Container className="grid gap-6">{children}</Container>
    </main>
  );
}

export function RequestLoading() {
  return (
    <RequestLayout>
      <LoadingState label="Chargement des demandes…" />
    </RequestLayout>
  );
}

export function RequestBackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm text-sm font-semibold text-primary hover:underline"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {children}
    </Link>
  );
}

export function NewRequestLink({
  label = "Déposer une demande",
}: {
  label?: string;
}) {
  return (
    <Link
      href={newRequestPath}
      className={buttonVariants({ className: "min-h-11" })}
    >
      <Plus aria-hidden="true" />
      {label}
    </Link>
  );
}

export function ClientAccessRequired() {
  return (
    <RequestLayout>
      <RequestBackLink href="/#services">
        Retour à Nexora Services
      </RequestBackLink>
      <EmptyState
        title="Accès réservé aux clients"
        description="Pour déposer et suivre vos demandes, utilisez un compte actif avec le rôle Client."
        icon={<ClipboardList />}
        action={
          <Link
            href="/espace"
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11",
            })}
          >
            Mon espace
          </Link>
        }
      />
    </RequestLayout>
  );
}

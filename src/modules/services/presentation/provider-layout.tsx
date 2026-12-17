import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingState } from "@/components/shared/loading-state";
import { buttonVariants } from "@/components/ui/button";
import { RequestBackLink, RequestLayout } from "./request-layout";

export function ProviderAccessRequired() {
  return (
    <RequestLayout>
      <RequestBackLink href="/espace">Mon espace</RequestBackLink>
      <h1 className="sr-only">Espace prestataire</h1>
      <EmptyState
        title="Accès réservé aux prestataires"
        description="Utilisez un compte actif avec le rôle Prestataire pour consulter cet espace."
        action={
          <Link
            href="/espace"
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11",
            })}
          >
            Retour à mon espace
          </Link>
        }
      />
    </RequestLayout>
  );
}

export function ProviderLoading() {
  return (
    <RequestLayout>
      <LoadingState label="Chargement de votre espace prestataire…" />
    </RequestLayout>
  );
}

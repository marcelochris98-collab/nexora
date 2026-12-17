"use client";

import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { RequestLayout } from "./request-layout";

export default function ProviderError({ retry }: { retry: () => void }) {
  return (
    <RequestLayout>
      <h1 className="sr-only">Espace prestataire</h1>
      <ErrorState
        title="Espace momentanément indisponible"
        description="Le chargement a échoué. Réessayez dans un instant."
        action={
          <Button type="button" onClick={retry} className="min-h-11">
            Réessayer
          </Button>
        }
      />
    </RequestLayout>
  );
}

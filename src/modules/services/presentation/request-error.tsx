"use client";

import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { RequestLayout } from "./request-layout";

export default function RequestError({ reset }: { reset: () => void }) {
  return (
    <RequestLayout>
      <ErrorState
        title="Demandes indisponibles"
        description="Le chargement a échoué. Réessayez dans un instant."
        action={
          <Button type="button" onClick={reset} className="min-h-11">
            Réessayer
          </Button>
        }
      />
    </RequestLayout>
  );
}

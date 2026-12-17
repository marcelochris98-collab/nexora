"use client";

import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { RequestLayout } from "@/modules/services/presentation/request-layout";

export default function Error({ retry }: { retry: () => void }) {
  return (
    <RequestLayout>
      <ErrorState
        title="Administration Services indisponible"
        description="Le chargement a échoué."
        action={
          <Button
            type="button"
            className="min-h-11 hover:bg-primary/90"
            onClick={retry}
          >
            Réessayer
          </Button>
        }
      />
    </RequestLayout>
  );
}

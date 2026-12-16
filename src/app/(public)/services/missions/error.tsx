"use client";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/shared/error-state";
import { RequestLayout } from "@/modules/services/presentation/request-layout";

export default function MissionError({ retry }: { retry: () => void }) {
  return (
    <RequestLayout>
      <ErrorState
        title="Missions indisponibles"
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

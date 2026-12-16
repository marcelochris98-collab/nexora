import { LoadingState } from "@/components/shared/loading-state";
import { RequestLayout } from "./request-layout";

export function MissionLoading() {
  return (
    <RequestLayout>
      <LoadingState label="Chargement des missions…" />
    </RequestLayout>
  );
}

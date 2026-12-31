import type { Metadata } from "next";
import { Suspense } from "react";
import { MissionFollowupDetail } from "@/modules/services/presentation/mission-followup";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Suivi de mission — Nexora",
  robots: { index: false },
};

export default function Page(props: PageProps<"/espace/mes-missions/[id]">) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <MissionFollowupDetail {...props} />
    </Suspense>
  );
}

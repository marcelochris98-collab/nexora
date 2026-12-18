import type { Metadata } from "next";
import { Suspense } from "react";
import { MissionFollowupDetail } from "@/modules/services/presentation/mission-followup";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Administration de la mission — Nexora",
  robots: { index: false },
};

export default function Page(
  props: PageProps<"/admin/services/missions/[id]">,
) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <MissionFollowupDetail {...props} admin />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { MissionDetail } from "@/modules/services/presentation/mission-detail";
import { MissionLoading } from "@/modules/services/presentation/mission-states";

export const metadata: Metadata = {
  title: "Détail de la mission — Nexora Services",
};

export default function Page({
  params,
  searchParams,
}: PageProps<"/services/missions/[id]">) {
  return (
    <Suspense fallback={<MissionLoading />}>
      <MissionDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

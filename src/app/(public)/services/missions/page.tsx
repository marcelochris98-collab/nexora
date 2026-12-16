import type { Metadata } from "next";
import { Suspense } from "react";
import { MissionCatalog } from "@/modules/services/presentation/mission-catalog";
import { MissionLoading } from "@/modules/services/presentation/mission-states";

export const metadata: Metadata = {
  title: "Missions disponibles — Nexora Services",
  description:
    "Recherchez les missions ouvertes et filtrez-les par catégorie, ville, mode de travail et budget.",
};

export default function Page({
  searchParams,
}: PageProps<"/services/missions">) {
  return (
    <Suspense fallback={<MissionLoading />}>
      <MissionCatalog searchParams={searchParams} />
    </Suspense>
  );
}

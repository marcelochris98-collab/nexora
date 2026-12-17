import type { Metadata } from "next";
import { Suspense } from "react";
import { ProviderMissions } from "@/modules/services/presentation/provider-missions";
import { ProviderLoading } from "@/modules/services/presentation/provider-layout";

export const metadata: Metadata = {
  title: "Mes missions — Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/espace/mes-missions">) {
  return (
    <Suspense fallback={<ProviderLoading />}>
      <ProviderMissions searchParams={searchParams} />
    </Suspense>
  );
}

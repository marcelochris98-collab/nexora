import type { Metadata } from "next";
import { Suspense } from "react";
import { ProviderProposals } from "@/modules/services/presentation/provider-proposals";
import { ProviderLoading } from "@/modules/services/presentation/provider-layout";

export const metadata: Metadata = {
  title: "Mes propositions — Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/espace/mes-propositions">) {
  return (
    <Suspense fallback={<ProviderLoading />}>
      <ProviderProposals searchParams={searchParams} />
    </Suspense>
  );
}

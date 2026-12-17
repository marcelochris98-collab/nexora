import type { Metadata } from "next";
import { Suspense } from "react";
import { ProviderProposalDetail } from "@/modules/services/presentation/provider-proposals";
import { ProviderLoading } from "@/modules/services/presentation/provider-layout";

export const metadata: Metadata = {
  title: "Détail de la proposition — Nexora",
  robots: { index: false },
};

export default function Page({
  params,
  searchParams,
}: PageProps<"/espace/mes-propositions/[id]">) {
  return (
    <Suspense fallback={<ProviderLoading />}>
      <ProviderProposalDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

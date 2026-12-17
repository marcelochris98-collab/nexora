import type { Metadata } from "next";
import { Suspense } from "react";
import { ProposalFormPage } from "@/modules/services/presentation/proposal-form-page";
import { ProviderLoading } from "@/modules/services/presentation/provider-layout";

export const metadata: Metadata = {
  title: "Proposer vos services — Nexora",
  robots: { index: false },
};

export default function Page({
  params,
}: PageProps<"/services/missions/[id]/proposition">) {
  return (
    <Suspense fallback={<ProviderLoading />}>
      <ProposalFormPage params={params} />
    </Suspense>
  );
}

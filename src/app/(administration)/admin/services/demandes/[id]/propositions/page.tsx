import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminServiceComparison } from "@/modules/services/presentation/admin-selection";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Comparer les propositions — Nexora",
  robots: { index: false },
};

export default function Page({
  params,
  searchParams,
}: PageProps<"/admin/services/demandes/[id]/propositions">) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <AdminServiceComparison params={params} searchParams={searchParams} />
    </Suspense>
  );
}

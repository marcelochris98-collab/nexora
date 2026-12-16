import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestDetailPage } from "@/modules/services/presentation/request-detail-page";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Modération d’une demande — Nexora",
  robots: { index: false },
};

export default function Page({
  params,
  searchParams,
}: PageProps<"/admin/services/demandes/[id]">) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <RequestDetailPage params={params} searchParams={searchParams} admin />
    </Suspense>
  );
}

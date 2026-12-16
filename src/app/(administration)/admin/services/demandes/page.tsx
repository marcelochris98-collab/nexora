import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminRequestsPage } from "@/modules/services/presentation/admin-requests-page";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Demandes de prestations — Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/admin/services/demandes">) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <AdminRequestsPage searchParams={searchParams} />
    </Suspense>
  );
}

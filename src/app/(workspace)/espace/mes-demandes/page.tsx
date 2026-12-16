import type { Metadata } from "next";
import { Suspense } from "react";
import { ClientRequestsPage } from "@/modules/services/presentation/client-requests-page";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Mes demandes — Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/espace/mes-demandes">) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <ClientRequestsPage searchParams={searchParams} />
    </Suspense>
  );
}

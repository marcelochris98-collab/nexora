import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminServiceProposals } from "@/modules/services/presentation/admin-selection";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Présélections — Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/admin/services/preselections">) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <AdminServiceProposals searchParams={searchParams} shortlisted />
    </Suspense>
  );
}

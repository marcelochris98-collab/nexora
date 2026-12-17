import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminServiceAssignments } from "@/modules/services/presentation/admin-selection";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Missions attribuées — Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/admin/services/attributions">) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <AdminServiceAssignments searchParams={searchParams} />
    </Suspense>
  );
}

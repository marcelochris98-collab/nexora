import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminMissionFollowup } from "@/modules/services/presentation/mission-followup";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Suivi des missions — Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/admin/services/missions">) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <AdminMissionFollowup searchParams={searchParams} />
    </Suspense>
  );
}

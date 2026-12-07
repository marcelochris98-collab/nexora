import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { JobReportsAdminPage } from "@/modules/jobs/presentation/job-reports-admin-page";

export const metadata: Metadata = {
  title: "Signalements Jobs — Administration Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/admin/jobs/signalements">) {
  return (
    <Suspense
      fallback={
        <main id="main-content">
          <LoadingState label="Chargement des signalements…" />
        </main>
      }
    >
      <JobReportsAdminPage searchParams={searchParams} />
    </Suspense>
  );
}

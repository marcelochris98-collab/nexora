import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { JobOffersAdminPage } from "@/modules/jobs/presentation/job-offers-admin-page";

export const metadata: Metadata = {
  title: "Offres d’emploi — Administration Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/admin/jobs/offres">) {
  return (
    <Suspense
      fallback={
        <main id="main-content">
          <LoadingState label="Chargement des offres…" />
        </main>
      }
    >
      <JobOffersAdminPage searchParams={searchParams} />
    </Suspense>
  );
}

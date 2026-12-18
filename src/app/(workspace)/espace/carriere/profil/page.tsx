import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { CareerProfile } from "@/modules/career/presentation/career-profile";

export const metadata: Metadata = {
  title: "Mon profil professionnel — Nexora",
  robots: { index: false },
};

export default function Page({
  searchParams,
}: PageProps<"/espace/carriere/profil">) {
  return (
    <Suspense
      fallback={
        <main id="main-content">
          <LoadingState label="Chargement du profil professionnel…" />
        </main>
      }
    >
      <CareerProfile searchParams={searchParams} />
    </Suspense>
  );
}

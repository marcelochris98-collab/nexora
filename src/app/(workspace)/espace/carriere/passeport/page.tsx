import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { CareerPassport } from "@/modules/career/presentation/career-passport";

export const metadata: Metadata = {
  title: "Mon passeport professionnel — Nexora",
  robots: { index: false },
};

export default function Page(props: PageProps<"/espace/carriere/passeport">) {
  return (
    <Suspense
      fallback={
        <main id="main-content">
          <LoadingState label="Chargement du passeport professionnel…" />
        </main>
      }
    >
      <CareerPassport searchParams={props.searchParams} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { LoadingState } from "@/components/shared/loading-state";
import { JobDetailsPage } from "@/modules/jobs/presentation/job-details-page";

export const metadata: Metadata = { title: "Offre d’emploi — Nexora" };

async function Detail({ params }: Pick<PageProps<"/jobs/[slug]">, "params">) {
  return <JobDetailsPage slug={(await params).slug} />;
}

export default function Page({ params }: PageProps<"/jobs/[slug]">) {
  return (
    <main id="main-content" className="flex-1">
      <Suspense
        fallback={
          <Container className="py-8">
            <LoadingState label="Chargement de l’offre…" />
          </Container>
        }
      >
        <Detail params={params} />
      </Suspense>
    </main>
  );
}

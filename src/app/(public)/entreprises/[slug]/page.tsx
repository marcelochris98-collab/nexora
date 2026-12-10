import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { LoadingState } from "@/components/shared/loading-state";
import { catalogPage } from "@/modules/jobs/catalog";
import { CompanyDetailsPage } from "@/modules/jobs/presentation/company-details-page";

export const metadata: Metadata = { title: "Entreprise — Nexora" };

async function Details({
  params,
  searchParams,
}: PageProps<"/entreprises/[slug]">) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  return <CompanyDetailsPage slug={slug} page={catalogPage(search.page)} />;
}

export default function Page(props: PageProps<"/entreprises/[slug]">) {
  return (
    <main id="main-content" className="flex-1">
      <Suspense
        fallback={
          <Container className="py-8">
            <LoadingState label="Chargement de la fiche…" />
          </Container>
        }
      >
        <Details {...props} />
      </Suspense>
    </main>
  );
}

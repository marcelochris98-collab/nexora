import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { LoadingState } from "@/components/shared/loading-state";
import { CompanyDirectoryPage } from "@/modules/jobs/presentation/company-directory-page";

export const metadata: Metadata = {
  title: "Annuaire des entreprises — Nexora",
};

async function Directory({
  searchParams,
}: Pick<PageProps<"/entreprises">, "searchParams">) {
  return <CompanyDirectoryPage params={await searchParams} />;
}

export default function Page({ searchParams }: PageProps<"/entreprises">) {
  return (
    <main id="main-content" className="flex-1">
      <Suspense
        fallback={
          <Container className="py-8">
            <LoadingState label="Chargement de l’annuaire…" />
          </Container>
        }
      >
        <Directory searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

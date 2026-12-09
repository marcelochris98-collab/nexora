import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { LoadingState } from "@/components/shared/loading-state";
import { catalogPage } from "@/modules/jobs/catalog";
import { BookmarksPage } from "@/modules/jobs/presentation/bookmarks-page";

export const metadata: Metadata = {
  title: "Mes favoris — Nexora",
  robots: { index: false },
};

async function Favorites({
  searchParams,
}: Pick<PageProps<"/favoris">, "searchParams">) {
  return <BookmarksPage page={catalogPage((await searchParams).page)} />;
}

export default function Page({ searchParams }: PageProps<"/favoris">) {
  return (
    <main id="main-content" className="flex-1">
      <Suspense
        fallback={
          <Container className="py-8">
            <LoadingState label="Chargement des favoris…" />
          </Container>
        }
      >
        <Favorites searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

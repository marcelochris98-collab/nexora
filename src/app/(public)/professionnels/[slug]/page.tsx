import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { PublicPassport } from "@/modules/career/presentation/public-passport";

export const metadata: Metadata = {
  title: "Passeport professionnel — Nexora",
  robots: { index: true },
};

async function Passport({
  params,
}: Pick<PageProps<"/professionnels/[slug]">, "params">) {
  const { slug } = await params;
  return <PublicPassport slug={slug} />;
}

export default function Page({ params }: PageProps<"/professionnels/[slug]">) {
  return (
    <Suspense
      fallback={
        <main id="main-content">
          <LoadingState label="Chargement du passeport…" />
        </main>
      }
    >
      <Passport params={params} />
    </Suspense>
  );
}

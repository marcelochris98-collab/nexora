import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { AdminReferencePage } from "@/modules/jobs/presentation/admin-reference-page";
import { isReferenceKey } from "@/modules/jobs/references";

export const metadata: Metadata = {
  title: "Référentiels Jobs — Administration Nexora",
  robots: { index: false },
};

async function ReferenceRoute({
  params,
  searchParams,
}: PageProps<"/admin/jobs/[resource]">) {
  const { resource } = await params;
  if (!isReferenceKey(resource)) notFound();
  return <AdminReferencePage current={resource} searchParams={searchParams} />;
}

export default function Page(props: PageProps<"/admin/jobs/[resource]">) {
  return (
    <Suspense
      fallback={
        <main id="main-content">
          <LoadingState label="Chargement du référentiel…" />
        </main>
      }
    >
      <ReferenceRoute {...props} />
    </Suspense>
  );
}

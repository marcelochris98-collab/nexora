import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestFormPage } from "@/modules/services/presentation/request-form-page";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Modifier le brouillon — Nexora",
  robots: { index: false },
};

export default function Page({
  params,
}: PageProps<"/espace/mes-demandes/[id]/modifier">) {
  return (
    <Suspense fallback={<RequestLoading />}>
      <RequestFormPage params={params} />
    </Suspense>
  );
}

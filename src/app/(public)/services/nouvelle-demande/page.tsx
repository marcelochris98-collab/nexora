import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestFormPage } from "@/modules/services/presentation/request-form-page";
import { RequestLoading } from "@/modules/services/presentation/request-layout";

export const metadata: Metadata = {
  title: "Déposer une demande — Nexora",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense fallback={<RequestLoading />}>
      <RequestFormPage />
    </Suspense>
  );
}

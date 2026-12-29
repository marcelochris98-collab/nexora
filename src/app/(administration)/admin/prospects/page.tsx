import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { Prospects } from "@/modules/business/admin-prospects";
export const metadata = {
  title: "Prospection commerciale — Nexora",
  robots: { index: false },
};
export default function Page({ searchParams }: PageProps<"/admin/prospects">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <Prospects searchParams={searchParams} />
    </Suspense>
  );
}

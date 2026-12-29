import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { Commissions } from "@/modules/business/admin-commissions";
export const metadata = {
  title: "Commissions et règlements — Nexora",
  robots: { index: false },
};
export default function Page({
  searchParams,
}: PageProps<"/admin/commissions">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <Commissions searchParams={searchParams} />
    </Suspense>
  );
}

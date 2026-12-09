import type { Metadata } from "next";
import { JobCatalogPage } from "@/modules/jobs/presentation/job-catalog-page";

export const metadata: Metadata = {
  title: "Emplois et stages — Nexora",
  description:
    "Consultez les offres publiées sur Nexora et accédez à leur canal officiel de candidature.",
};

export default function Page({ searchParams }: PageProps<"/jobs">) {
  return <JobCatalogPage path="/jobs" searchParams={searchParams} />;
}

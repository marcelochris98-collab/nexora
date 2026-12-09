import type { Metadata } from "next";
import { JobCatalogPage } from "@/modules/jobs/presentation/job-catalog-page";

export const metadata: Metadata = {
  title: "Stages — Nexora",
  description:
    "Découvrez les offres de stage ouvertes et leurs canaux officiels de candidature.",
};

export default function Page({ searchParams }: PageProps<"/stages">) {
  return <JobCatalogPage path="/stages" searchParams={searchParams} />;
}

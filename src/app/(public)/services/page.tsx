import type { Metadata } from "next";
import { ServicesHome } from "@/modules/services/presentation/services-home";

export const metadata: Metadata = {
  title: "Nexora Services — Missions et prestations",
  description:
    "Trouvez des missions adaptées à votre expertise ou confiez vos projets à des professionnels.",
};

export default function Page() {
  return <ServicesHome />;
}

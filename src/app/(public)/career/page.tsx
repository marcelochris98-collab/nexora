import type { Metadata } from "next";
import { CareerHome } from "@/modules/career/presentation/career-home";

export const metadata: Metadata = {
  title: "Nexora Career — Votre passeport professionnel",
  description:
    "Valorisez vos compétences, vos expériences et vos réalisations grâce à votre passeport professionnel Nexora.",
};

export default function Page() {
  return <CareerHome />;
}

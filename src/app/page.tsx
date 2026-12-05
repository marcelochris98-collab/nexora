import {
  ArrowRight,
  BriefcaseBusiness,
  GraduationCap,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { brandConfig } from "@/config/brand";

const pillars = [
  {
    id: "jobs",
    title: "Jobs",
    description: "L’emploi et les opportunités professionnelles.",
    icon: BriefcaseBusiness,
  },
  {
    id: "services",
    title: "Services",
    description: "Les compétences et les prestations de services.",
    icon: Wrench,
  },
  {
    id: "career",
    title: "Career",
    description: "L’apprentissage et l’évolution professionnelle.",
    icon: GraduationCap,
  },
] as const;

export default function HomePage() {
  return (
    <main id="main-content" className="flex-1">
      <section className="relative isolate overflow-hidden bg-[#102820] py-20 sm:py-28">
        <Image
          alt=""
          className="object-cover"
          fill
          preload
          sizes="100vw"
          src={brandConfig.assets.homeHero}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-[#102820]/65" />
        <Container className="relative">
          <div className="max-w-3xl">
            <p className="mb-5 inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1 text-sm font-semibold text-white">
              Jobs <span className="mx-2 text-white/60">·</span> Services
              <span className="mx-2 text-white/60">·</span> Career
            </p>
            <h1 className="font-heading text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Ton talent mérite une opportunité.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/85">
              Nexora réunit l’emploi, les services professionnels et l’évolution
              de carrière dans une même vision.
            </p>
            <a
              className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-lg bg-secondary px-5 py-3 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-secondary/90"
              href="#jobs"
            >
              Découvrir les univers
              <ArrowRight aria-hidden="true" className="size-4" />
            </a>
          </div>
        </Container>
      </section>

      <section aria-labelledby="pillars-heading" className="py-16 sm:py-20">
        <Container>
          <SectionHeading
            description="Trois piliers complémentaires pour accompagner les talents et les organisations."
            eyebrow="La vision Nexora"
            title="Des voies pour avancer"
            headingId="pillars-heading"
          />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {pillars.map(({ description, icon: Icon, id, title }) => (
              <Card
                className="h-full transition-shadow hover:shadow-md"
                id={id}
                key={id}
              >
                <CardHeader>
                  <div
                    aria-hidden="true"
                    className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"
                  >
                    <Icon className="size-5" />
                  </div>
                  <CardTitle className="font-heading text-xl font-semibold">
                    {title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </Container>
      </section>
    </main>
  );
}

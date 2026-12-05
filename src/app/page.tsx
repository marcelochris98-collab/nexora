import {
  ArrowRight,
  BriefcaseBusiness,
  GraduationCap,
  Wrench,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/shared/section-heading";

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
      <section className="relative overflow-hidden border-b border-border bg-background py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="absolute -right-32 -top-32 size-96 rounded-full bg-primary/10 blur-3xl"
        />
        <Container className="relative">
          <div className="max-w-3xl">
            <p className="mb-5 inline-flex rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-sm font-semibold text-primary">
              Jobs <span className="mx-2 text-muted-foreground">·</span>{" "}
              Services
              <span className="mx-2 text-muted-foreground">·</span> Career
            </p>
            <h1 className="font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Ton talent mérite une opportunité.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
              Nexora réunit l’emploi, les services professionnels et l’évolution
              de carrière dans une même vision.
            </p>
            <a
              className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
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

import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  FolderKanban,
  GraduationCap,
  LayoutGrid,
  Link2,
  Sparkles,
  UserRoundPlus,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { pageBackgrounds } from "@/config/brand";
import { careerPassportPath } from "../domain/passport";
import { missionsPath } from "@/modules/services/domain/catalog";

const jobsPath = "/jobs";

const benefits = [
  {
    icon: Sparkles,
    title: "Valorisation des compétences",
    text: "Présente un profil clair et structuré qui met en avant tes savoir-faire.",
  },
  {
    icon: FolderKanban,
    title: "Présentation des expériences",
    text: "Raconte ton parcours et tes projets dans une chronologie lisible.",
  },
  {
    icon: LayoutGrid,
    title: "Construction d’un portfolio",
    text: "Rassemble tes réalisations et partage ton lien personnel.",
  },
  {
    icon: BadgeCheck,
    title: "Références confirmées",
    text: "Fais reconnaître tes missions réalisées par leurs clients, puis validées par Nexora.",
  },
  {
    icon: Link2,
    title: "Visibilité contrôlée",
    text: "Décide quand ton passeport est public et retire-le à tout moment.",
  },
] as const;

const steps = [
  "Créer son profil professionnel.",
  "Ajouter ses compétences et expériences.",
  "Réaliser des missions via Nexora Services.",
  "Obtenir des références confirmées.",
  "Partager son passeport professionnel.",
] as const;

export function CareerHome() {
  const showPhoto =
    process.env.NODE_ENV === "development" &&
    process.env.NEXORA_LOCAL_CAREER_PHOTO === "1";
  return (
    <main id="main-content">
      <section className="relative isolate overflow-hidden bg-[#102820] py-14 text-white sm:py-19 lg:py-24">
        {showPhoto && (
          <Image
            src={pageBackgrounds.career}
            alt=""
            fill
            sizes="100vw"
            className="-z-20 object-cover object-center"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(108deg,#102820fa_12%,#124533dc_64%,#14523fa3)]"
        />
        <Container>
          <p className="mb-4 text-sm font-semibold text-[#E7B65C]">
            Nexora Career
          </p>
          <h1 className="max-w-3xl font-heading text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Construisez votre avenir professionnel.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-white/95 sm:text-lg">
            Valorisez vos compétences, vos expériences et vos réalisations grâce
            à votre passeport professionnel Nexora.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={careerPassportPath}
              className={buttonVariants({
                variant: "secondary",
                className: "min-h-12 px-4",
              })}
            >
              <UserRoundPlus aria-hidden="true" />
              Créer mon passeport professionnel
            </Link>
            <Link
              href={missionsPath}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/55 px-4 text-sm font-semibold text-white hover:border-white hover:bg-white/10"
            >
              <BriefcaseBusiness aria-hidden="true" className="size-4" />
              Découvrir les missions
            </Link>
          </div>
        </Container>
      </section>

      <section aria-labelledby="career-benefits" className="py-10 sm:py-14">
        <Container className="grid gap-5">
          <SectionHeading
            headingId="career-benefits"
            title="Les avantages de Nexora Career"
          />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-2xl border bg-card p-5 sm:p-6">
                <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-4 font-heading text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {text}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section
        aria-labelledby="career-process"
        className="border-y bg-white/70 py-10 sm:py-14"
      >
        <Container className="grid gap-5">
          <SectionHeading
            headingId="career-process"
            title="Comment ça marche ?"
          />
          <ol className="grid gap-3 md:grid-cols-5">
            {steps.map((step, index) => (
              <li key={step} className="rounded-2xl border bg-card p-5">
                <span className="grid size-8 place-items-center rounded-full bg-primary text-sm font-bold text-white">
                  {index + 1}
                </span>
                <p className="mt-3 text-sm leading-6">{step}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section
        aria-labelledby="career-opportunities"
        className="py-10 sm:py-14"
      >
        <Container className="grid gap-5">
          <SectionHeading
            headingId="career-opportunities"
            title="Découvrir les opportunités"
          />
          <div className="grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border bg-card p-5 sm:p-7">
              <h3 className="flex items-center gap-3 font-heading text-lg font-bold">
                <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <BriefcaseBusiness aria-hidden="true" className="size-5" />
                </span>
                Nexora Jobs
              </h3>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Explore les offres d’emploi et les entreprises du Cameroun.
              </p>
              <Link
                href={jobsPath}
                className={buttonVariants({
                  variant: "outline",
                  className: "mt-4 min-h-11 text-primary",
                })}
              >
                Voir les offres <ArrowRight aria-hidden="true" />
              </Link>
            </article>
            <article className="rounded-2xl border bg-card p-5 sm:p-7">
              <h3 className="flex items-center gap-3 font-heading text-lg font-bold">
                <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <GraduationCap aria-hidden="true" className="size-5" />
                </span>
                Nexora Services
              </h3>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Réponds à des missions et développe ton activité de prestataire.
              </p>
              <Link
                href={missionsPath}
                className={buttonVariants({
                  variant: "outline",
                  className: "mt-4 min-h-11 text-primary",
                })}
              >
                Voir les missions <ArrowRight aria-hidden="true" />
              </Link>
            </article>
          </div>
        </Container>
      </section>

      <section aria-labelledby="join-career" className="pb-10 sm:pb-14">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#102820] p-6 text-white sm:p-8">
            <div>
              <h2 id="join-career" className="font-heading text-2xl font-bold">
                Rejoindre Nexora
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/90">
                Crée ton compte et commence à construire ton passeport
                professionnel.
              </p>
            </div>
            <Link
              href="/inscription"
              className={buttonVariants({
                variant: "secondary",
                className: "min-h-11 px-4",
              })}
            >
              <UserRoundPlus aria-hidden="true" />
              Créer un compte <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </Container>
      </section>
    </main>
  );
}

import {
  ArrowRight,
  BriefcaseBusiness,
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  Code2,
  GraduationCap,
  Megaphone,
  Palette,
  Search,
  Users,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { pageBackgrounds } from "@/config/brand";
import { missionsPath } from "../domain/catalog";
import { newRequestPath } from "../domain/request";
import {
  listMissionCategories,
  listPublicMissions,
} from "../infrastructure/public-missions";
import { missionFilters } from "../schemas/catalog";
import { MissionCard } from "./mission-card";

function categoryIcon(slug: string) {
  if (/(^|-)it($|-)|informatique|developp|web/.test(slug)) return Code2;
  if (/design|creati|graph/.test(slug)) return Palette;
  if (/marketing|communic/.test(slug)) return Megaphone;
  if (/compta|gestion/.test(slug)) return ChartNoAxesColumnIncreasing;
  if (/formati|enseignement/.test(slug)) return GraduationCap;
  return BriefcaseBusiness;
}

async function Categories() {
  let categories;
  try {
    categories = await listMissionCategories();
  } catch {
    return (
      <ErrorState
        title="Catégories indisponibles"
        description="Actualisez la page pour réessayer."
      />
    );
  }
  if (!categories.length)
    return (
      <EmptyState
        title="Aucune catégorie affichée"
        description="Les catégories apparaîtront à mesure de leur ouverture."
      />
    );
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map(({ name, slug }) => {
        const Icon = categoryIcon(slug);
        return (
          <li key={slug}>
            <Link
              href={{ pathname: missionsPath, query: { categorie: slug } }}
              className="group flex h-full min-h-22 items-center gap-3 rounded-2xl border bg-card p-4 font-heading text-sm font-bold transition-colors hover:border-primary hover:text-primary sm:text-base"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="flex-1 wrap-anywhere">{name}</span>
              <ArrowRight
                aria-hidden="true"
                className="size-4 shrink-0 text-primary"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

async function RecentMissions() {
  let missions;
  try {
    ({ missions } = await listPublicMissions(missionFilters({}), 6));
  } catch {
    return (
      <ErrorState
        title="Missions récentes indisponibles"
        description="Ouvrez le catalogue pour réessayer."
      />
    );
  }
  if (!missions.length)
    return (
      <EmptyState
        icon={<BriefcaseBusiness className="size-5" />}
        title="Aucune mission ouverte pour le moment"
        description="Les prochaines demandes publiées apparaîtront ici."
      />
    );
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {missions.map((mission) => (
        <MissionCard key={mission.id} mission={mission} />
      ))}
    </div>
  );
}

const paths = [
  {
    label: "Vous cherchez un prestataire",
    icon: ClipboardList,
    steps: [
      "Déposez votre besoin.",
      "Attendez la validation de votre demande.",
      "Suivez la sélection.",
      "Retrouvez votre mission attribuée.",
    ],
  },
  {
    label: "Vous proposez vos services",
    icon: Wrench,
    steps: [
      "Explorez les missions ouvertes.",
      "Envoyez une proposition.",
      "Attendez la sélection.",
      "Retrouvez votre mission attribuée.",
    ],
  },
];

export function ServicesHome() {
  const showPhoto =
    process.env.NODE_ENV === "development" &&
    process.env.NEXORA_LOCAL_SERVICES_PHOTO === "1";
  return (
    <main id="main-content">
      <section className="relative isolate overflow-hidden bg-[#102820] py-14 text-white sm:py-19 lg:py-24">
        {showPhoto && (
          <Image
            src={pageBackgrounds.services}
            alt=""
            fill
            sizes="100vw"
            className="-z-20 object-cover object-center"
          />
        )}
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(108deg,#102820fa_12%,#124533dc_64%,#14523fa3)]"
          aria-hidden="true"
        />
        <Container>
          <p className="mb-4 text-sm font-semibold text-[#E7B65C]">
            Nexora Services
          </p>
          <h1 className="max-w-3xl font-heading text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Vos compétences créent des opportunités.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-white/95 sm:text-lg">
            Trouvez des missions adaptées à votre expertise ou confiez vos
            projets à des professionnels.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={missionsPath}
              className={buttonVariants({
                variant: "secondary",
                className: "min-h-12 px-4",
              })}
            >
              <Search aria-hidden="true" />
              Trouver une mission
            </Link>
            <Link
              href={newRequestPath}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/55 px-4 text-sm font-semibold text-white hover:border-white hover:bg-white/10"
            >
              <ClipboardList aria-hidden="true" className="size-4" />
              Déposer une demande
            </Link>
          </div>
        </Container>
      </section>
      <section aria-labelledby="mission-categories" className="py-10 sm:py-14">
        <Container className="grid gap-5">
          <SectionHeading
            headingId="mission-categories"
            title="Explorer par catégorie"
          />
          <Suspense
            fallback={<LoadingState label="Chargement des catégories…" />}
          >
            <Categories />
          </Suspense>
        </Container>
      </section>
      <section
        aria-labelledby="recent-missions"
        className="border-y bg-white/70 py-10 sm:py-14"
      >
        <Container className="grid gap-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SectionHeading
              headingId="recent-missions"
              title="Missions récentes"
            />
            <Link
              href={missionsPath}
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11 text-primary",
              })}
            >
              Voir toutes les missions <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <Suspense
            fallback={
              <LoadingState label="Chargement des missions récentes…" />
            }
          >
            <RecentMissions />
          </Suspense>
        </Container>
      </section>
      <section aria-labelledby="mission-process" className="py-10 sm:py-14">
        <Container className="grid gap-5">
          <SectionHeading
            headingId="mission-process"
            title="Comment ça marche ?"
          />
          <div className="grid gap-4 md:grid-cols-2">
            {paths.map(({ label, icon: Icon, steps }) => (
              <article
                key={label}
                className="rounded-2xl border bg-card p-5 sm:p-7"
              >
                <h3 className="flex items-center gap-3 font-heading text-lg font-bold">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  {label}
                </h3>
                <ol className="mt-4 list-decimal space-y-2 pl-6 text-sm leading-6 marker:font-semibold marker:text-primary">
                  {steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Le dépôt de demandes et la consultation des missions sont
            disponibles. L’envoi des propositions et le suivi des attributions
            ouvriront prochainement.
          </p>
        </Container>
      </section>
      <section aria-labelledby="join-services" className="pb-10 sm:pb-14">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#102820] p-6 text-white sm:p-8">
            <div>
              <h2
                id="join-services"
                className="font-heading text-2xl font-bold"
              >
                Rejoindre Nexora Services
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/90">
                À l’inscription, choisissez un profil client, prestataire ou les
                deux.
              </p>
            </div>
            <Link
              href="/inscription"
              className={buttonVariants({
                variant: "secondary",
                className: "min-h-11 px-4",
              })}
            >
              <Users aria-hidden="true" />
              Créer un compte <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </Container>
      </section>
    </main>
  );
}

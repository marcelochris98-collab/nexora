import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Compass,
  GraduationCap,
  Layers3,
  MapPin,
  Search,
  Sparkles,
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
import { brandConfig, pageBackgrounds } from "@/config/brand";
import {
  listCatalogReferences,
  listPublicJobs,
} from "@/modules/jobs/application/public-catalog";
import { getCatalogFilters } from "@/modules/jobs/catalog";
import { bookmarkState } from "@/modules/jobs/application/bookmarks";
import { JobCard } from "@/modules/jobs/presentation/job-card";
import { JobSearch } from "@/modules/jobs/presentation/job-search";

const quickLinks = [
  {
    title: "Trouver un emploi",
    description:
      "Explorez les offres publiées et accédez à leur canal officiel.",
    href: "/jobs",
    icon: BriefcaseBusiness,
    action: "Voir les emplois",
  },
  {
    title: "Trouver un stage",
    description:
      "Découvrez les stages ouverts et les premières expériences professionnelles.",
    href: "/stages",
    icon: GraduationCap,
    action: "Voir les stages",
  },
  {
    title: "Réaliser des missions",
    description:
      "Explorez les missions ouvertes et trouvez celles qui vous correspondent.",
    href: "/services/missions",
    icon: Wrench,
    action: "Voir les missions",
  },
  {
    title: "Trouver un prestataire",
    description: "Décrivez votre projet pour le confier à un professionnel.",
    href: "/services/nouvelle-demande",
    icon: Search,
    action: "Déposer une demande",
  },
];

const pillars = [
  {
    id: "jobs",
    name: "Jobs",
    description:
      "Consultez les offres d’emploi et de stage, puis postulez auprès de la source officielle.",
    icon: BriefcaseBusiness,
    href: "/jobs",
    action: "Accéder à Jobs",
  },
  {
    id: "services",
    name: "Services",
    description:
      "Décrivez une prestation et suivez votre demande depuis votre espace client.",
    icon: Wrench,
    href: "/services",
    action: "Accéder à Nexora Services",
  },
  {
    id: "career",
    name: "Career",
    description:
      "Un espace en préparation pour accompagner l’évolution professionnelle.",
    icon: Compass,
  },
];

async function LatestJobs() {
  let jobs;
  try {
    ({ jobs } = await listPublicJobs(getCatalogFilters({}), false, 6));
  } catch {
    return (
      <ErrorState
        title="Offres momentanément indisponibles"
        description="Ouvrez le catalogue pour réessayer."
        action={
          <Link
            href="/jobs"
            className="text-sm font-semibold text-primary underline"
          >
            Ouvrir le catalogue Jobs
          </Link>
        }
      />
    );
  }
  if (!jobs.length)
    return (
      <EmptyState
        title="Aucune offre publiée pour le moment"
        description="Retrouvez les nouvelles annonces dans le catalogue Jobs."
        icon={<BriefcaseBusiness className="size-5" />}
      />
    );
  const bookmarks = await bookmarkState(jobs.map(({ id }) => id));
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {jobs.map((job) => (
        <JobCard
          key={job.id}
          job={job}
          bookmark={
            bookmarks
              ? {
                  connected: bookmarks.connected,
                  saved: bookmarks.ids.has(job.id),
                  returnTo: "/",
                }
              : undefined
          }
        />
      ))}
    </div>
  );
}

async function DiscoverJobs() {
  let references;
  try {
    references = await listCatalogReferences();
  } catch {
    return (
      <ErrorState
        title="Référentiels indisponibles"
        description="Les domaines et villes seront affichés dès leur chargement."
      />
    );
  }

  return (
    <div className="grid gap-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <section
        aria-labelledby="domaine"
        className="rounded-2xl border bg-white p-5 sm:p-7"
      >
        <SectionHeading
          title="Explorer par domaine"
          headingId="domaine"
          className="[&_h2]:text-2xl"
        />
        {references.categories.length ? (
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {references.categories.slice(0, 8).map(({ id, name, slug }) => (
              <li key={id}>
                <Link
                  href={`/jobs?categorie=${encodeURIComponent(slug)}`}
                  className="flex min-h-12 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
                >
                  <Layers3
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />{" "}
                  <span className="min-w-0 flex-1 break-words">{name}</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            Aucun domaine actif pour le moment.
          </p>
        )}
      </section>
      <section
        aria-labelledby="villes"
        className="rounded-2xl border bg-white p-5 sm:p-7"
      >
        <SectionHeading
          title="Explorer par ville"
          headingId="villes"
          className="[&_h2]:text-2xl"
        />
        {references.cities.length ? (
          <ul className="mt-5 flex flex-wrap gap-2">
            {references.cities.slice(0, 10).map(({ id, name }) => (
              <li key={id}>
                <Link
                  href={`/jobs?localite=${id}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
                >
                  <MapPin
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />{" "}
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            Aucune ville dans le référentiel.
          </p>
        )}
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <main id="main-content" className="flex-1">
      <section className="relative isolate flex min-h-[34rem] items-center overflow-hidden bg-foreground py-14 text-white sm:py-16 lg:min-h-[34rem]">
        <Image
          src={pageBackgrounds.home}
          alt=""
          fill
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
          className="-z-20 object-cover object-[58%_center] lg:object-[50%_43%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#102820f2_0%,#102820db_39%,#10282057_100%),linear-gradient(0deg,#10282096,transparent_72%)]"
        />
        <Container>
          <div className="max-w-2xl">
            <h1 className="max-w-[15ch] font-heading text-[2.2rem] font-bold leading-[1.1] tracking-tight text-balance sm:text-5xl lg:text-[3.5rem]">
              {brandConfig.tagline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white sm:text-lg sm:leading-8">
              Trouvez un emploi ou un stage et découvrez les espaces de services
              et de carrière de Nexora.
            </p>
          </div>
          <div className="mt-7">
            <JobSearch action="/jobs" />
          </div>
        </Container>
      </section>

      <section aria-labelledby="acces-rapides" className="py-10 sm:py-14">
        <Container>
          <SectionHeading
            headingId="acces-rapides"
            title="Que cherchez-vous ?"
          />
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {quickLinks.map(
              ({ title, description, href, icon: Icon, action }) => (
                <article
                  key={title}
                  className="flex min-w-0 flex-col rounded-2xl border bg-white p-5 shadow-sm"
                >
                  <div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon aria-hidden="true" className="size-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-bold">
                    {title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">
                    {description}
                  </p>
                  <Link
                    href={href}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
                  >
                    {action}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </article>
              ),
            )}
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="dernieres-offres"
        className="border-y border-border bg-white/65 py-10 sm:py-14"
      >
        <Container>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              headingId="dernieres-offres"
              title="Dernières opportunités"
            />
            <Link
              href="/jobs"
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11 px-4 text-primary",
              })}
            >
              Voir toutes les offres <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <Suspense
            fallback={<LoadingState label="Chargement des dernières offres…" />}
          >
            <LatestJobs />
          </Suspense>
        </Container>
      </section>

      <div className="py-10 sm:py-14">
        <Container>
          <Suspense
            fallback={
              <LoadingState label="Chargement des domaines et villes…" />
            }
          >
            <DiscoverJobs />
          </Suspense>
        </Container>
      </div>

      <section
        id="a-propos"
        aria-labelledby="presentation-nexora"
        className="scroll-mt-20 border-t border-border bg-white/65 py-10 sm:py-14"
      >
        <Container>
          <SectionHeading
            headingId="presentation-nexora"
            title="Trois espaces pour avancer"
            description="Nexora réunit l’emploi, les services professionnels et l’évolution de carrière."
          />
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {pillars.map(
              ({ id, name, description, icon: Icon, href, action }) => (
                <article
                  key={id}
                  id={id}
                  className="scroll-mt-20 rounded-xl border bg-white p-5"
                >
                  <Icon
                    aria-hidden="true"
                    className="mb-3 size-6 text-primary"
                  />
                  <h3 className="font-heading text-xl font-bold">{name}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {description}
                  </p>
                  {href && (
                    <Link
                      href={href}
                      className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
                    >
                      {action}{" "}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  )}
                </article>
              ),
            )}
          </div>
          <div
            id="entreprises"
            className="mt-5 flex scroll-mt-20 flex-wrap items-center gap-3 rounded-xl border bg-background p-4"
          >
            <Building2 aria-hidden="true" className="size-6 text-primary" />
            <div>
              <h3 className="font-heading font-bold">Entreprises</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Retrouvez les entreprises et leurs canaux officiels de
                candidature.
              </p>
              <Link
                href="/entreprises"
                className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline"
              >
                Explorer l’annuaire
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="rejoindre"
        className="bg-primary py-10 text-white sm:py-14"
      >
        <Container className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="rejoindre"
              className="font-heading text-2xl font-bold sm:text-3xl"
            >
              Rejoignez Nexora
            </h2>
            <p className="mt-2 text-sm text-white sm:text-base">
              Créez votre compte et choisissez les rôles qui vous correspondent.
            </p>
          </div>
          <Link
            href="/inscription"
            className={buttonVariants({
              variant: "secondary",
              className: "min-h-11 px-4",
            })}
          >
            <Sparkles aria-hidden="true" /> Créer un compte
          </Link>
        </Container>
      </section>
    </main>
  );
}

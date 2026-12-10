import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Flag,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { ErrorState } from "@/components/shared/error-state";
import { buttonVariants } from "@/components/ui/button";
import { hasConfirmedPublicAccount } from "@/modules/identity/application/public-account";
import { bookmarkState } from "../application/bookmarks";
import { getPublicJob } from "../application/public-catalog";
import { reportJob } from "../application/report-job";
import {
  catalogDate,
  httpUrl,
  jobContractLabel,
  jobSalary,
  jobWorkModeLabel,
} from "../catalog";
import { jobExperienceLabel } from "../offers";
import { BookmarkForm } from "./bookmark-form";
import { JobReportForm } from "./job-report-form";

function BackToJobs() {
  return (
    <Link
      href="/jobs"
      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Retour aux offres
    </Link>
  );
}

export async function JobDetailsPage({ slug }: { slug: string }) {
  let job;
  try {
    job = await getPublicJob(slug);
  } catch {
    return (
      <Container className="py-8">
        <BackToJobs />
        <ErrorState
          title="Offre momentanément indisponible"
          description="Rechargez la page ou revenez au catalogue."
        />
      </Container>
    );
  }
  if (!job) notFound();
  const [connected, bookmarks] = await Promise.all([
    hasConfirmedPublicAccount(),
    bookmarkState([job.id]),
  ]);
  const salary = jobSalary(job);
  const sourceUrl = httpUrl(job.source_url);
  const details = [
    ["Contrat", jobContractLabel(job.contract_type)],
    ["Mode de travail", jobWorkModeLabel(job.work_mode)],
    [
      "Expérience",
      job.experience_level === "UNKNOWN" && job.experience_min_months === null
        ? null
        : [
            job.experience_level !== "UNKNOWN"
              ? jobExperienceLabel(job.experience_level)
              : null,
            job.experience_min_months !== null
              ? `${job.experience_min_months} mois minimum`
              : null,
          ]
            .filter(Boolean)
            .join(" · "),
    ],
    ["Niveau d’études", job.education_level],
    ["Rémunération", salary],
  ].filter(([, value]) => value);

  return (
    <Container className="py-6 sm:py-9">
      <BackToJobs />
      <nav
        aria-label="Fil d’Ariane"
        className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
      >
        <Link href="/" className="text-primary hover:underline">
          Accueil
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/jobs" className="text-primary hover:underline">
          Jobs
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="break-words">
          {job.title}
        </span>
      </nav>
      <header className="mt-5 rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
        <div className="flex min-w-0 items-start gap-4">
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"
          >
            <BriefcaseBusiness className="size-6" />
          </span>
          <div className="min-w-0">
            <h1 className="break-words font-heading text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {job.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-muted-foreground">
              {job.company && (
                <span className="break-words">{job.company}</span>
              )}
              {job.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="size-4" />{" "}
                  {job.location.name}
                </span>
              )}
              {job.category && (
                <Link
                  href={`/jobs?categorie=${encodeURIComponent(job.category.slug)}`}
                  className="break-words text-primary underline-offset-4 hover:underline"
                >
                  {job.category.name}
                </Link>
              )}
            </div>
          </div>
        </div>
        <dl className="mt-5 flex flex-wrap gap-2">
          {details.map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg border bg-background px-3 py-2 text-sm"
            >
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <article className="min-w-0 rounded-2xl border bg-white p-5 sm:p-7">
          <h2 className="font-heading text-xl font-bold">
            Description et missions
          </h2>
          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground sm:text-base">
            {job.description}
          </p>
          {job.requirements && (
            <section className="mt-6 border-t pt-5">
              <h2 className="font-heading text-xl font-bold">
                Compétences et exigences
              </h2>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground sm:text-base">
                {job.requirements}
              </p>
            </section>
          )}
        </article>

        <aside className="grid min-w-0 content-start gap-4 lg:sticky lg:top-20 lg:self-start">
          <section
            aria-labelledby="postuler-heading"
            className="rounded-2xl border bg-white p-5 shadow-sm"
          >
            <h2
              id="postuler-heading"
              className="font-heading text-xl font-bold"
            >
              Candidature
            </h2>
            <dl className="mt-4 grid gap-3 text-sm">
              {job.source && (
                <div>
                  <dt className="font-semibold">Source</dt>
                  <dd className="mt-1 break-words text-muted-foreground">
                    {job.source.name}
                  </dd>
                </div>
              )}
              {job.published_at && (
                <div>
                  <dt className="font-semibold">Publication</dt>
                  <dd className="mt-1 text-muted-foreground">
                    {catalogDate(job.published_at)}
                  </dd>
                </div>
              )}
              {job.verified_at && (
                <div>
                  <dt className="font-semibold">Vérification</dt>
                  <dd className="mt-1 text-muted-foreground">
                    {catalogDate(job.verified_at)}
                  </dd>
                </div>
              )}
              {job.expires_at && (
                <div>
                  <dt className="font-semibold">Date limite</dt>
                  <dd className="mt-1 text-muted-foreground">
                    {catalogDate(job.expires_at)}
                  </dd>
                </div>
              )}
            </dl>
            {job.canApply ? (
              <>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  La candidature est externe et gratuite pour les candidats.
                </p>
                <a
                  href={`/jobs/${job.slug}/postuler`}
                  rel="noreferrer"
                  className={buttonVariants({
                    className: "mt-3 min-h-12 w-full px-3 hover:bg-[#125941]",
                  })}
                >
                  Postuler sur le site officiel{" "}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </>
            ) : (
              <p className="mt-4 rounded-lg bg-muted p-3 text-sm leading-6 text-foreground">
                Le canal de candidature est actuellement indisponible.
              </p>
            )}
            {sourceUrl && (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4"
              >
                Consulter la source{" "}
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </a>
            )}
          </section>

          <section
            aria-label="Actions sur l’offre"
            className="rounded-2xl border bg-white p-5"
          >
            {bookmarks && (
              <div className="mb-3">
                <BookmarkForm
                  jobId={job.id}
                  connected={connected}
                  saved={bookmarks.ids.has(job.id)}
                  returnTo={`/jobs/${job.slug}`}
                />
              </div>
            )}
            {connected ? (
              <details className="border-t pt-3">
                <summary className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold text-primary">
                  <Flag aria-hidden="true" className="size-4" /> Signaler
                  l’offre
                </summary>
                <JobReportForm action={reportJob.bind(null, job.slug)} />
              </details>
            ) : (
              <Link
                href="/connexion"
                className="mt-2 flex min-h-11 items-center gap-2 border-t text-sm font-semibold text-primary underline underline-offset-4"
              >
                <Flag aria-hidden="true" className="size-4" /> Se connecter pour
                signaler
              </Link>
            )}
          </section>
        </aside>
      </div>
    </Container>
  );
}

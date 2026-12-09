import {
  ArrowRight,
  Bookmark,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  catalogDate,
  jobContractLabel,
  jobSalary,
  jobWorkModeLabel,
  type JobCardData,
} from "../catalog";
import { jobExperienceLabel } from "../offers";

export function JobCard({ job }: { job: JobCardData }) {
  const initials = job.company
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0]?.toLocaleUpperCase("fr"))
    .join("");
  const salary = jobSalary(job);
  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 font-heading text-sm font-bold text-primary"
        >
          {initials || <BriefcaseBusiness className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-heading text-lg font-bold leading-snug text-foreground">
            <Link
              href={`/jobs/${job.slug}`}
              className="hover:text-primary hover:underline"
            >
              {job.title}
            </Link>
          </h3>
          {job.company && (
            <p className="mt-1 break-words text-sm text-muted-foreground">
              {job.company}
            </p>
          )}
        </div>
        <button
          type="button"
          disabled
          aria-label="Favoris bientôt disponibles"
          title="Favoris bientôt disponibles"
          className="grid size-9 shrink-0 place-items-center rounded-lg border text-muted-foreground"
        >
          <Bookmark aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5 text-xs font-medium">
        <span className="rounded-md bg-primary/10 px-2 py-1 text-primary">
          {jobContractLabel(job.contract_type)}
        </span>
        <span className="rounded-md bg-muted px-2 py-1 text-foreground">
          {jobExperienceLabel(job.experience_level)}
        </span>
        <span className="rounded-md bg-muted px-2 py-1 text-foreground">
          {jobWorkModeLabel(job.work_mode)}
        </span>
      </div>
      <div className="mt-4 grid gap-1.5 text-sm text-muted-foreground">
        {job.location && (
          <p className="flex items-start gap-2">
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {job.location.name}
          </p>
        )}
        {job.published_at && (
          <p className="flex items-start gap-2">
            <CalendarDays
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            Publiée le {catalogDate(job.published_at)}
          </p>
        )}
        {job.expires_at && (
          <p className="flex items-start gap-2">
            <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Date limite : {catalogDate(job.expires_at)}
          </p>
        )}
        {salary && <p className="font-semibold text-foreground">{salary}</p>}
      </div>
      <div className="mt-auto pt-4">
        <Link
          href={`/jobs/${job.slug}`}
          aria-label={`Voir l’offre : ${job.title}`}
          className={buttonVariants({
            variant: "outline",
            className: "min-h-11 w-full justify-between px-3 text-primary",
          })}
        >
          Voir l’offre <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

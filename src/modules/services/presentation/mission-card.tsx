import { ArrowRight, CalendarDays, MapPin, Wallet } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { missionsPath } from "../domain/catalog";
import { formatBudget, formatDate, workModeLabel } from "../domain/request";
import type { MissionCardData } from "../infrastructure/public-missions";

export function MissionCard({ mission }: { mission: MissionCardData }) {
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border bg-card p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        {mission.category_name && (
          <p className="text-sm font-semibold text-primary wrap-anywhere">
            {mission.category_name}
          </p>
        )}
        {mission.beginner_accepted != null && (
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
            {mission.beginner_accepted
              ? "Débutants acceptés"
              : "Débutants non acceptés"}
          </span>
        )}
      </div>
      <h3 className="font-heading text-lg font-bold leading-snug wrap-anywhere">
        {mission.title}
      </h3>
      <p className="mt-2 line-clamp-3 text-sm leading-6 wrap-anywhere text-muted-foreground">
        {mission.summary}
      </p>
      <dl className="mt-4 grid gap-2 text-sm leading-6">
        <div className="flex items-start gap-2">
          <MapPin
            aria-hidden="true"
            className="mt-1 size-4 shrink-0 text-primary"
          />
          <dt className="sr-only">Localisation et mode</dt>
          <dd>
            {[
              mission.location_name,
              mission.work_mode && workModeLabel(mission.work_mode),
            ]
              .filter(Boolean)
              .join(" · ") || "Localisation non renseignée"}
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <Wallet
            aria-hidden="true"
            className="mt-1 size-4 shrink-0 text-primary"
          />
          <dt className="sr-only">Budget</dt>
          <dd className="font-semibold">
            {mission.budget_min === null && mission.budget_max === null
              ? "Budget non renseigné"
              : formatBudget(mission.budget_min, mission.budget_max)}
          </dd>
        </div>
        {mission.deadline && (
          <div className="flex items-start gap-2">
            <CalendarDays
              aria-hidden="true"
              className="mt-1 size-4 shrink-0 text-primary"
            />
            <dt className="sr-only">Date limite</dt>
            <dd>
              Échéance le{" "}
              <time dateTime={mission.deadline}>
                {formatDate(mission.deadline)}
              </time>
            </dd>
          </div>
        )}
      </dl>
      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          {mission.published_at && (
            <p className="text-xs text-muted-foreground">
              Publiée le{" "}
              <time dateTime={mission.published_at}>
                {formatDate(mission.published_at)}
              </time>
            </p>
          )}
          <Link
            href={`${missionsPath}/${mission.id}`}
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11 text-primary",
            })}
          >
            Voir la mission<span className="sr-only"> {mission.title}</span>
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

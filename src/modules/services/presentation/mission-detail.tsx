import { notFound } from "next/navigation";
import { z } from "zod";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/shared/page-header";
import { missionsPath } from "../domain/catalog";
import { formatBudget, formatDate, workModeLabel } from "../domain/request";
import { getPublicMission } from "../infrastructure/public-missions";
import { MissionProposalAccess } from "./proposal-access";
import { RequestBackLink } from "./request-layout";

export async function MissionDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  if (!z.guid().safeParse(id).success) notFound();
  const mission = await getPublicMission(id);
  if (!mission) notFound();
  const requested = (await searchParams).proposition === "1";
  const details = [
    ["Budget", formatBudget(mission.budget_min, mission.budget_max)],
    ["Localisation", mission.location_name ?? "Non renseignée"],
    [
      "Mode de travail",
      mission.work_mode ? workModeLabel(mission.work_mode) : "Non renseigné",
    ],
    [
      "Date limite",
      mission.deadline ? formatDate(mission.deadline) : "Non renseignée",
    ],
    [
      "Date de publication",
      mission.published_at && formatDate(mission.published_at),
    ],
    [
      "Accessibilité aux débutants",
      mission.beginner_accepted == null
        ? null
        : mission.beginner_accepted
          ? "Débutants acceptés"
          : "Débutants non acceptés",
    ],
  ];
  return (
    <main id="main-content" className="py-7 sm:py-10">
      <Container className="grid gap-6">
        <RequestBackLink href={missionsPath}>
          Retour aux missions
        </RequestBackLink>
        <PageHeader
          className="wrap-anywhere"
          title={mission.title}
          description={mission.category_name ?? undefined}
        />
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
          <aside
            className="min-w-0 rounded-2xl border bg-card p-5 sm:p-6 lg:sticky lg:top-22 lg:col-start-2 lg:row-start-1"
            aria-labelledby="mission-information"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="mission-information"
                className="font-heading text-xl font-bold"
              >
                Informations
              </h2>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                Mission ouverte
              </span>
            </div>
            <dl className="my-4 grid gap-3 text-sm">
              {details.map(
                ([label, value]) =>
                  value && (
                    <div key={label} className="grid gap-1 border-b pb-2">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="font-semibold wrap-anywhere">{value}</dd>
                    </div>
                  ),
              )}
            </dl>
            <MissionProposalAccess id={id} requested={requested} />
          </aside>
          <section className="min-w-0 rounded-2xl border bg-card p-5 sm:p-7 lg:col-start-1 lg:row-start-1">
            <h2 className="font-heading text-xl font-bold">
              Description de la mission
            </h2>
            <p className="mt-3 leading-7 wrap-anywhere whitespace-pre-wrap">
              {mission.description}
            </p>
            {mission.expected_deliverables && (
              <>
                <h3 className="mt-6 font-heading text-lg font-bold">
                  Livrables attendus
                </h3>
                <p className="mt-3 leading-7 wrap-anywhere whitespace-pre-wrap">
                  {mission.expected_deliverables}
                </p>
              </>
            )}
          </section>
        </div>
      </Container>
    </main>
  );
}

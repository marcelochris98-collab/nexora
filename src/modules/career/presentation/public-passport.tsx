import {
  Award,
  BadgeCheck,
  BriefcaseBusiness,
  GraduationCap,
  MapPin,
} from "lucide-react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import {
  readPublicPassportContent,
  readPublicPassportIdentity,
} from "../infrastructure/public-passport";
import { ProfileSection } from "./profile-sections";

const dateFormat = new Intl.DateTimeFormat("fr-CM", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function showDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return <time dateTime={value}>{dateFormat.format(date)}</time>;
}

export async function PublicPassport({ slug }: { slug: string }) {
  const identity = await readPublicPassportIdentity(slug);
  if (!identity) notFound();
  const content = await readPublicPassportContent(identity.profileId);

  return (
    <main id="main-content" className="bg-muted/35 py-6 sm:py-10">
      <Container className="grid gap-5 sm:gap-7">
        <PageHeader
          title={identity.fullName}
          description={identity.headline}
          actions={
            <Link
              href="/career"
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11",
              })}
            >
              Créer mon passeport professionnel
            </Link>
          }
        />

        <ProfileSection id="identite" title="Identité professionnelle">
          <div className="grid gap-2">
            <p className="font-semibold text-primary">{identity.headline}</p>
            {identity.locationName && (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin aria-hidden="true" className="size-4" />
                {identity.locationName}
              </p>
            )}
            {identity.portfolioUrl && (
              <a
                href={identity.portfolioUrl}
                className="w-fit text-sm font-semibold text-primary underline"
              >
                Portfolio en ligne
              </a>
            )}
          </div>
          {identity.bio && (
            <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">
              {identity.bio}
            </p>
          )}
        </ProfileSection>

        {content.skills.length > 0 && (
          <ProfileSection id="competences" title="Compétences">
            <ul className="flex flex-wrap gap-2">
              {content.skills.map(({ id, name }) => (
                <li
                  key={id}
                  className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary"
                >
                  {name}
                </li>
              ))}
            </ul>
          </ProfileSection>
        )}

        {content.educations.length > 0 && (
          <ProfileSection id="formations" title="Formations">
            <ul className="grid gap-3">
              {content.educations.map((record, index) => (
                <li key={index} className="grid gap-1 rounded-xl border p-4">
                  <h3 className="font-heading font-semibold wrap-anywhere">
                    {record.degree}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {record.institution}
                    {record.field_of_study && ` · ${record.field_of_study}`}
                  </p>
                </li>
              ))}
            </ul>
          </ProfileSection>
        )}

        {content.experiences.length > 0 && (
          <ProfileSection id="experiences" title="Expériences">
            <ul className="grid gap-3">
              {content.experiences.map((record, index) => (
                <li
                  key={index}
                  className="grid gap-1 rounded-xl border border-l-4 border-l-primary/40 p-4"
                >
                  <h3 className="font-heading font-semibold wrap-anywhere">
                    {record.position}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {record.organization_name} · {showDate(record.started_on)} →{" "}
                    {record.ended_on
                      ? showDate(record.ended_on)
                      : "Aujourd’hui"}
                  </p>
                </li>
              ))}
            </ul>
          </ProfileSection>
        )}

        {content.portfolio.length > 0 && (
          <ProfileSection id="portfolio" title="Portfolio">
            <ul className="grid gap-3 sm:grid-cols-2">
              {content.portfolio.map((record, index) => (
                <li key={index} className="grid gap-1 rounded-xl border p-4">
                  <h3 className="font-heading font-semibold wrap-anywhere">
                    {record.title}
                  </h3>
                  {record.completed_on && (
                    <p className="text-sm text-muted-foreground">
                      {showDate(record.completed_on)}
                    </p>
                  )}
                  {record.project_url && (
                    <a
                      href={record.project_url}
                      className="w-fit text-sm font-semibold text-primary underline"
                    >
                      Ouvrir le projet
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </ProfileSection>
        )}

        <ProfileSection id="missions" title="Missions réalisées">
          {content.missions.length ? (
            <ul className="grid gap-3">
              {content.missions.map((mission) => (
                <li
                  key={mission.assignmentId}
                  className="grid gap-2 rounded-xl border p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-semibold wrap-anywhere">
                      {mission.title}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                      <BadgeCheck aria-hidden="true" className="size-3.5" />
                      Réalisation confirmée
                    </span>
                  </div>
                  {mission.categoryName && (
                    <p className="text-sm text-muted-foreground">
                      {mission.categoryName}
                    </p>
                  )}
                  {(mission.startedAt || mission.completedAt) && (
                    <p className="text-sm text-muted-foreground">
                      {mission.startedAt && (
                        <>Début {showDate(mission.startedAt)} </>
                      )}
                      {mission.completedAt && (
                        <>· Fin {showDate(mission.completedAt)}</>
                      )}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucune mission réalisée pour le moment.
            </p>
          )}
        </ProfileSection>

        <ProfileSection id="references" title="Références professionnelles">
          {content.missions.some((mission) => mission.reference) ? (
            <ul className="grid gap-3">
              {content.missions
                .filter((mission) => mission.reference)
                .map((mission) => {
                  const reference = mission.reference!;
                  return (
                    <li
                      key={mission.assignmentId}
                      className="grid gap-2 rounded-xl border p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-heading font-semibold wrap-anywhere">
                          {mission.title}
                        </h3>
                        <Award
                          aria-hidden="true"
                          className="size-5 shrink-0 text-primary"
                        />
                      </div>
                      <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">
                        « {reference.content} »
                      </p>
                      <p className="text-sm text-muted-foreground">
                        — {reference.author}
                        {reference.confirmedAt &&
                          ` · ${dateFormat.format(new Date(reference.confirmedAt))}`}
                      </p>
                    </li>
                  );
                })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucune référence publique pour le moment.
            </p>
          )}
        </ProfileSection>

        <div className="flex items-center justify-center gap-2 py-2 text-sm text-muted-foreground">
          <GraduationCap aria-hidden="true" className="size-4" />
          <BriefcaseBusiness aria-hidden="true" className="size-4" />
          Passeport généré depuis les informations publiques de Nexora.
        </div>
      </Container>
    </main>
  );
}

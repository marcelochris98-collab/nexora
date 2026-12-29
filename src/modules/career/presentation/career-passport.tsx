import {
  Award,
  BriefcaseBusiness,
  ExternalLink,
  GraduationCap,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireSession } from "@/modules/identity/application/session";
import { setPassportVisibility } from "../application/passport-actions";
import {
  createReference,
  setReferenceVisibility,
} from "../application/reference-actions";
import {
  careerPassportPath,
  professionalPassportPath,
  referenceStatuses,
  referenceVisibilities,
  type ReferenceStatus,
} from "../domain/passport";
import { careerProfilePath } from "../domain/profile";
import {
  locationName,
  readOwnPassport,
  type OwnMission,
  type ReferenceableMission,
} from "../infrastructure/passport";
import { CareerForm } from "./career-form";
import { CopyProfileLink } from "./copy-link";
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

function statusClass(status: string) {
  if (status === "REVOKED")
    return "rounded-md bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive";
  if (status === "CONFIRMED")
    return "rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary";
  return "rounded-md bg-secondary/40 px-2.5 py-1 text-xs font-semibold text-secondary-foreground";
}

function ReferenceBadge({ status }: { status: string }) {
  return (
    <span className={statusClass(status)}>
      {referenceStatuses[status as ReferenceStatus] ?? status}
    </span>
  );
}

function MissionList({ missions }: { missions: OwnMission[] }) {
  if (!missions.length)
    return (
      <p className="text-sm text-muted-foreground">
        Aucune mission réalisée pour le moment.
      </p>
    );
  return (
    <ul className="grid gap-3">
      {missions.map((mission) => (
        <li
          key={mission.assignmentId}
          className="grid gap-2 rounded-xl border p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading font-semibold wrap-anywhere">
              {mission.title}
            </h3>
            <span className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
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
              {mission.startedAt && <>Début {showDate(mission.startedAt)} </>}
              {mission.completedAt && (
                <>· Fin {showDate(mission.completedAt)}</>
              )}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

function ReferenceList({ missions }: { missions: OwnMission[] }) {
  const referenced = missions.filter((mission) => mission.reference);
  if (!referenced.length)
    return (
      <p className="text-sm text-muted-foreground">
        Aucune référence professionnelle pour le moment.
      </p>
    );
  return (
    <ul className="grid gap-3">
      {referenced.map(({ title, reference }) => {
        const ref = reference!;
        return (
          <li key={ref.id} className="grid gap-3 rounded-xl border p-4">
            <div className="grid gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading font-semibold wrap-anywhere">
                  {title}
                </h3>
                <ReferenceBadge status={ref.status} />
              </div>
              {ref.confirmedAt && (
                <p className="text-sm text-muted-foreground">
                  Confirmée le {showDate(ref.confirmedAt)}
                </p>
              )}
            </div>
            <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">
              « {ref.content} »
            </p>
            {ref.status === "CONFIRMED" && (
              <CareerForm
                action={setReferenceVisibility.bind(null, ref.id)}
                label="Enregistrer la visibilité"
                compact
              >
                <select
                  name="visibility"
                  className="min-h-11 w-full max-w-xs rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  defaultValue={ref.visibility}
                  aria-label="Visibilité de la référence"
                >
                  {Object.entries(referenceVisibilities).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </select>
              </CareerForm>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ReferenceableList({ missions }: { missions: ReferenceableMission[] }) {
  if (!missions.length) return null;
  return (
    <ProfileSection id="referencer" title="Laisser une référence">
      <p className="text-sm text-muted-foreground">
        Tu as confirmé la réalisation de ces missions. Ton appréciation
        professionnelle enrichira le passeport du prestataire retenu, après
        validation par l’équipe Nexora.
      </p>
      <ul className="grid gap-3">
        {missions.map((mission) => (
          <li
            key={mission.assignmentId}
            className="grid gap-3 rounded-xl border p-4"
          >
            <div className="grid gap-1">
              <h3 className="font-heading font-semibold wrap-anywhere">
                {mission.title}
              </h3>
              {mission.categoryName && (
                <p className="text-sm text-muted-foreground">
                  {mission.categoryName}
                </p>
              )}
            </div>
            <CareerForm
              action={createReference.bind(null, mission.assignmentId)}
              label="Envoyer ma référence"
            >
              <label className="grid gap-2 text-sm font-medium">
                Appréciation professionnelle
                <textarea
                  name="content"
                  rows={4}
                  maxLength={2000}
                  required
                  className="min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-ring"
                />
              </label>
            </CareerForm>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
}

export async function CareerPassport({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string }>;
}) {
  const session = await requireSession({
    returnTo: careerPassportPath,
    readOnly: true,
  });
  const params = await searchParams;
  const data = await readOwnPassport(session);
  const { profile, avatar, slug, fullName, locations, locationId } = data;
  const publicUrl =
    slug && profile?.visibility === "PUBLIC"
      ? professionalPassportPath(slug)
      : null;

  return (
    <main id="main-content" className="bg-muted/35 py-6 sm:py-10">
      <Container className="grid gap-5 sm:gap-7">
        <Link
          href="/espace"
          className="w-fit py-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Retour à mon espace
        </Link>
        {params.reference === "1" && (
          <p
            role="status"
            className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm font-medium text-primary"
          >
            Référence envoyée pour confirmation.
          </p>
        )}
        <PageHeader
          title="Mon passeport professionnel"
          description="La synthèse de ton parcours, de tes réalisations et de tes références."
          actions={
            <Link
              href={careerProfilePath}
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11",
              })}
            >
              Gérer mon parcours
            </Link>
          }
        />

        <ProfileSection id="visibilite" title="Visibilité du passeport">
          <div className="grid gap-4">
            <p className="text-sm leading-6 text-muted-foreground">
              Ton passeport est{" "}
              <span className="font-semibold text-foreground">
                {profile?.visibility === "PUBLIC" ? "public" : "privé"}
              </span>
              . En le rendant public, ton nom, ton titre, ta présentation, tes
              compétences, ton parcours, tes projets, tes missions confirmées et
              tes références publiques deviennent consultables par tous. Ta
              photo, tes coordonnées, tes documents et tes objectifs restent
              privés.
            </p>
            {profile && (
              <CareerForm
                action={setPassportVisibility}
                label={
                  profile.visibility === "PUBLIC"
                    ? "Rendre mon passeport privé"
                    : "Rendre mon passeport public"
                }
              >
                <input
                  type="hidden"
                  name="visibility"
                  value={profile.visibility === "PUBLIC" ? "PRIVATE" : "PUBLIC"}
                />
              </CareerForm>
            )}
            {publicUrl && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
                <div className="grid min-w-0 gap-1 text-sm">
                  <span className="font-semibold">Lien public</span>
                  <span className="truncate text-muted-foreground">
                    {publicUrl}
                  </span>
                </div>
                <div className="ml-auto flex flex-wrap gap-2">
                  <CopyProfileLink url={publicUrl} />
                  <Link
                    href={publicUrl}
                    className={buttonVariants({
                      variant: "secondary",
                      className: "min-h-11",
                    })}
                  >
                    <ExternalLink aria-hidden="true" className="size-4" />
                    Voir mon profil public
                  </Link>
                </div>
              </div>
            )}
          </div>
        </ProfileSection>

        <ProfileSection id="identite" title="Identité professionnelle">
          <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
            {avatar && (
              <Image
                src={avatar}
                alt="Ta photo de profil"
                width={80}
                height={80}
                unoptimized
                className="size-20 rounded-full object-cover"
              />
            )}
            <div className="grid gap-1">
              {fullName && (
                <h3 className="font-heading text-lg font-semibold">
                  {fullName}
                </h3>
              )}
              <p className="font-medium text-primary">{profile?.headline}</p>
              {locationName(locations, locationId) && (
                <p className="text-sm text-muted-foreground">
                  {locationName(locations, locationId)}
                </p>
              )}
              {profile?.portfolio_url && (
                <a
                  href={profile.portfolio_url}
                  className="w-fit text-sm font-semibold text-primary underline"
                >
                  Portfolio en ligne{" "}
                  <ExternalLink aria-hidden="true" className="inline size-3" />
                </a>
              )}
            </div>
          </div>
          {profile?.bio && (
            <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">
              {profile.bio}
            </p>
          )}
        </ProfileSection>

        {profile && data.skills ? (
          <>
            <ProfileSection id="competences" title="Compétences">
              {data.skills.skills.length ? (
                <ul className="flex flex-wrap gap-2">
                  {data.skills.skills.map(({ id, name }) => (
                    <li
                      key={id}
                      className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary"
                    >
                      {name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucune compétence renseignée.
                </p>
              )}
            </ProfileSection>

            <ProfileSection id="formations" title="Formations">
              {data.entries!.educations.length ? (
                <ul className="grid gap-3">
                  {data.entries!.educations.map((record) => (
                    <li
                      key={record.id}
                      className="grid gap-1 rounded-xl border p-4"
                    >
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
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucune formation renseignée.
                </p>
              )}
            </ProfileSection>

            <ProfileSection id="experiences" title="Expériences">
              {data.entries!.experiences.length ? (
                <ul className="grid gap-3">
                  {data.entries!.experiences.map((record) => (
                    <li
                      key={record.id}
                      className="grid gap-1 rounded-xl border border-l-4 border-l-primary/40 p-4"
                    >
                      <h3 className="font-heading font-semibold wrap-anywhere">
                        {record.position}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {record.organization_name} ·{" "}
                        {showDate(record.started_on)} →{" "}
                        {record.ended_on
                          ? showDate(record.ended_on)
                          : "Aujourd’hui"}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucune expérience renseignée.
                </p>
              )}
            </ProfileSection>

            <ProfileSection id="portfolio" title="Portfolio">
              {data.entries!.portfolio.length ? (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {data.entries!.portfolio.map((record) => (
                    <li
                      key={record.id}
                      className="grid gap-1 rounded-xl border p-4"
                    >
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
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucun projet ajouté.
                </p>
              )}
            </ProfileSection>

            <ProfileSection id="missions" title="Missions réalisées">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <ShieldCheck aria-hidden="true" className="size-4" /> Issu de
                Nexora Services, avec confirmation du client
              </p>
              <MissionList missions={data.missions} />
            </ProfileSection>

            <ProfileSection id="references" title="Références professionnelles">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Award aria-hidden="true" className="size-4" /> Confirmées par
                l’équipe Nexora
              </p>
              <ReferenceList missions={data.missions} />
            </ProfileSection>
          </>
        ) : (
          <div className="flex items-center gap-3 rounded-xl border bg-card p-5 text-sm text-muted-foreground">
            <LockKeyhole aria-hidden="true" className="size-5 shrink-0" />
            <p>
              Enregistre d’abord tes informations professionnelles pour composer
              ton passeport.
            </p>
            <Link
              href={careerProfilePath}
              className="ml-auto shrink-0 text-sm font-semibold text-primary underline"
            >
              <Sparkles aria-hidden="true" className="inline size-4" /> Gérer
              mon profil
            </Link>
          </div>
        )}

        <ReferenceableList missions={data.referenceable} />

        <div className="flex items-center justify-center gap-2 py-2 text-sm text-muted-foreground">
          <GraduationCap aria-hidden="true" className="size-4" />
          <BriefcaseBusiness aria-hidden="true" className="size-4" />
          Ton passeport valorise des informations déclarées et des réalisations
          vérifiées.
        </div>
      </Container>
    </main>
  );
}

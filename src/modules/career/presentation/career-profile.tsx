import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/shared/page-header";
import { updateAvatar } from "@/modules/identity/application/profile-actions";
import { requireSession } from "@/modules/identity/application/session";
import { saveCareerInformation } from "../application/profile-actions";
import { careerProfilePath, entrySections } from "../domain/profile";
import {
  readCareerEntries,
  readCareerInformation,
  readCareerSkills,
} from "../infrastructure/profile";
import { CareerForm } from "./career-form";
import {
  CareerDescription,
  CareerInput,
  profileControl,
} from "./profile-fields";
import {
  CareerEntries,
  ProfileSection,
  SkillsSection,
} from "./profile-sections";

const informationSection = {
  anchor: "informations",
  title: "Informations professionnelles",
};
const profileSections = [
  informationSection,
  { anchor: "competences", title: "Compétences" },
  ...Object.values(entrySections),
  { anchor: "documents", title: "Documents professionnels" },
];

export async function CareerProfile({
  searchParams,
}: {
  searchParams: Promise<{ competence?: string | string[] }>;
}) {
  const session = await requireSession({
    returnTo: careerProfilePath,
    readOnly: true,
  });
  const { competence } = await searchParams;
  const search =
    typeof competence === "string" ? competence.trim().slice(0, 100) : "";
  const { profile, domain, avatar, locationId, locations } =
    await readCareerInformation(session);
  const [skills, entries] = profile
    ? await Promise.all([
        readCareerSkills(session.supabase, profile.id, search),
        readCareerEntries(session, profile.id),
      ])
    : [null, null];

  return (
    <main id="main-content" className="bg-muted/35 py-6 sm:py-10">
      <Container className="grid gap-5 sm:gap-7">
        <Link
          href="/espace"
          className="w-fit py-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Retour à mon espace
        </Link>
        <PageHeader
          title="Mon profil professionnel"
          description="Présente tes compétences, ton parcours et tes projets."
        />
        <div className="grid gap-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav
            aria-label="Sections du profil"
            className="grid grid-cols-2 content-start gap-1 rounded-xl border bg-card p-2 lg:sticky lg:top-6 lg:grid-cols-1 lg:self-start"
          >
            {(profile ? profileSections : [informationSection]).map(
              ({ anchor, title }) => (
                <a
                  key={anchor}
                  href={`#${anchor}`}
                  className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-primary/10 hover:text-primary"
                >
                  {title}
                </a>
              ),
            )}
          </nav>
          <div className="grid min-w-0 gap-5">
            <ProfileSection
              id={informationSection.anchor}
              title={informationSection.title}
            >
              <div className="grid gap-4 border-b pb-5 sm:grid-cols-[auto_1fr] sm:items-start">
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
                <CareerForm
                  action={updateAvatar}
                  label="Enregistrer ma photo"
                  reset
                >
                  <CareerInput
                    name="avatar"
                    type="file"
                    label="Photo privée (JPEG, PNG ou WebP, 750 Kio max.)"
                    accept="image/jpeg,image/png,image/webp"
                    required
                  />
                </CareerForm>
              </div>
              <CareerForm
                action={saveCareerInformation}
                label="Enregistrer mon profil"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <CareerInput
                    label="Titre professionnel"
                    name="headline"
                    defaultValue={profile?.headline ?? ""}
                    maxLength={150}
                    required
                  />
                  <CareerInput
                    label="Domaine professionnel"
                    name="domain"
                    defaultValue={domain ?? ""}
                    maxLength={150}
                  />
                </div>
                <CareerDescription
                  label="Présentation"
                  name="bio"
                  value={profile?.bio}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm font-medium">
                    Localité
                    <select
                      name="locationId"
                      className={profileControl}
                      defaultValue={locationId ?? ""}
                    >
                      <option value="">Non renseignée</option>
                      {locations.map(({ id, name }) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <CareerInput
                    label="Disponibilité professionnelle"
                    name="availability"
                    defaultValue={profile?.availability ?? ""}
                    maxLength={30}
                    required
                  />
                </div>
                <CareerInput
                  label="Lien vers ton portfolio"
                  name="portfolioUrl"
                  type="url"
                  maxLength={2048}
                  defaultValue={profile?.portfolio_url ?? ""}
                />
                <label className="grid gap-2 text-sm font-medium">
                  Visibilité du profil
                  <select
                    name="visibility"
                    className={profileControl}
                    defaultValue={
                      profile?.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE"
                    }
                    aria-describedby="career-visibility-help"
                  >
                    <option value="PRIVATE">Privé</option>
                    <option value="PUBLIC">Public</option>
                  </select>
                </label>
                <p
                  id="career-visibility-help"
                  className="text-sm text-muted-foreground"
                >
                  La visibilité publique s’applique aussi aux compétences et aux
                  informations déclarées sur les formations, expériences et
                  projets. La photo, le domaine, les coordonnées, les
                  illustrations, les objectifs et les documents restent privés.
                </p>
              </CareerForm>
            </ProfileSection>
            {skills && entries ? (
              <>
                <SkillsSection search={search} results={skills} />
                <CareerEntries entries={entries} />
              </>
            ) : (
              <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
                Enregistre ton profil pour ajouter tes compétences, ton parcours
                et tes documents.
              </p>
            )}
          </div>
        </div>
      </Container>
    </main>
  );
}

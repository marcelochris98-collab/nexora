import Image from "next/image";
import type { ReactNode } from "react";
import { ChevronDown, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  addCareerDocument,
  changeCareerSkill,
  removeCareerDocument,
  removeCareerEntry,
  saveCareerEntry,
} from "../application/profile-actions";
import {
  careerProfilePath,
  documentTypes,
  entrySections,
  goalStatuses,
  type EntrySection,
} from "../domain/profile";
import type {
  readCareerEntries,
  readCareerSkills,
} from "../infrastructure/profile";
import { CareerForm } from "./career-form";
import {
  CareerInput,
  profileControl,
  EducationFields,
  ExperienceFields,
  GoalFields,
  ProjectFields,
} from "./profile-fields";

const dateFormat = new Intl.DateTimeFormat("fr-CM", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function showDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : (
    <time dateTime={value}>{dateFormat.format(date)}</time>
  );
}

const disclosureClass =
  "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg bg-primary/5 px-3 py-2 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2";

export function ProfileSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titre`}
      className="grid min-w-0 scroll-mt-6 gap-4 rounded-xl border bg-card p-4 sm:p-6"
    >
      <h2 id={`${id}-titre`} className="font-heading text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function EditDisclosure({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <details className="group">
      <summary className={disclosureClass}>
        {label}
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 group-open:rotate-180"
        />
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}

function EntryGroup({
  section,
  children,
  create,
}: {
  section: EntrySection;
  children: ReactNode[];
  create: ReactNode;
}) {
  const definition = entrySections[section];
  return (
    <ProfileSection id={definition.anchor} title={definition.title}>
      {section === "career_goals" && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LockKeyhole aria-hidden="true" className="size-4" /> Privés
        </p>
      )}
      {children.length ? (
        <ul className="grid gap-3">{children}</ul>
      ) : (
        <p className="text-sm text-muted-foreground">{definition.empty}</p>
      )}
      <EditDisclosure label={`Ajouter ${definition.entry}`}>
        <CareerForm
          label="Ajouter"
          action={saveCareerEntry.bind(null, section, null)}
          reset
        >
          {create}
        </CareerForm>
      </EditDisclosure>
    </ProfileSection>
  );
}

function EntryCard({
  id,
  section,
  title,
  subtitle,
  extra,
  fields,
}: {
  id: string;
  section: EntrySection;
  title: string;
  subtitle?: ReactNode;
  extra?: ReactNode;
  fields: ReactNode;
}) {
  return (
    <li
      className={`grid min-w-0 gap-3 rounded-xl border p-4 ${section === "professional_experiences" ? "border-l-4 border-l-primary/40" : ""}`}
    >
      <div className="grid gap-1 wrap-anywhere">
        <h3 className="font-heading font-semibold">{title}</h3>
        {subtitle && (
          <div className="text-sm text-muted-foreground">{subtitle}</div>
        )}
      </div>
      {extra}
      <EditDisclosure label={`Modifier · ${title}`}>
        <CareerForm
          label="Enregistrer"
          action={saveCareerEntry.bind(null, section, id)}
        >
          {fields}
        </CareerForm>
        <details className="mt-4">
          <summary className="w-fit cursor-pointer py-2 text-sm font-semibold text-destructive">
            Supprimer cette fiche
          </summary>
          <p className="mb-3 text-sm text-muted-foreground">
            Cette fiche sera retirée de ton profil.
          </p>
          <CareerForm
            label="Confirmer la suppression"
            action={removeCareerEntry.bind(null, section, id)}
            compact
          />
        </details>
      </EditDisclosure>
    </li>
  );
}

function Narrative({ value }: { value: string | null }) {
  return value ? (
    <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">
      {value}
    </p>
  ) : null;
}

export function SkillsSection({
  search,
  results,
}: {
  search: string;
  results: Awaited<ReturnType<typeof readCareerSkills>>;
}) {
  return (
    <ProfileSection id="competences" title="Compétences">
      {results.skills.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {results.skills.map(({ id, name }) => (
            <li key={id} className="grid min-w-0 gap-3 rounded-lg border p-3">
              <span className="font-semibold wrap-anywhere">{name}</span>
              <CareerForm
                action={changeCareerSkill.bind(null, "remove")}
                label={`Retirer ${name}`}
                compact
              >
                <input type="hidden" name="skillId" value={id} />
              </CareerForm>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Aucune compétence ajoutée.
        </p>
      )}
      <form
        action={`${careerProfilePath}#competences`}
        className="grid items-end gap-3 sm:grid-cols-[1fr_auto]"
        role="search"
        aria-label="Catalogue de compétences"
      >
        <CareerInput
          label="Rechercher une compétence"
          name="competence"
          maxLength={100}
          defaultValue={search}
          required
        />
        <Button type="submit" className="min-h-11" variant="outline">
          Rechercher
        </Button>
      </form>
      {search &&
        (results.matches.length ? (
          <ul className="grid gap-2">
            {results.matches.map(({ id, name }) => (
              <li key={id}>
                <CareerForm
                  action={changeCareerSkill.bind(null, "add")}
                  label={`Ajouter ${name}`}
                  compact
                >
                  <input type="hidden" name="skillId" value={id} />
                </CareerForm>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Aucune compétence à ajouter pour cette recherche.
          </p>
        ))}
    </ProfileSection>
  );
}

export function CareerEntries({
  entries,
}: {
  entries: Awaited<ReturnType<typeof readCareerEntries>>;
}) {
  return (
    <>
      <EntryGroup section="educations" create={<EducationFields />}>
        {entries.educations.map((record) => (
          <EntryCard
            key={record.id}
            id={record.id}
            section="educations"
            title={record.degree}
            fields={<EducationFields record={record} />}
            subtitle={
              <>
                {record.institution}
                {record.field_of_study && ` · ${record.field_of_study}`}
              </>
            }
            extra={
              <>
                {(record.started_on || record.completed_on) && (
                  <p className="text-sm text-muted-foreground">
                    {record.started_on && (
                      <>Début {showDate(record.started_on)} </>
                    )}
                    {record.completed_on && (
                      <>· Fin {showDate(record.completed_on)}</>
                    )}
                  </p>
                )}
                <Narrative value={record.description} />
              </>
            }
          />
        ))}
      </EntryGroup>
      <EntryGroup
        section="professional_experiences"
        create={<ExperienceFields />}
      >
        {entries.experiences.map((record) => (
          <EntryCard
            key={record.id}
            id={record.id}
            section="professional_experiences"
            title={record.position}
            fields={<ExperienceFields record={record} />}
            subtitle={
              <>
                {record.organization_name} · {showDate(record.started_on)} →{" "}
                {record.ended_on ? showDate(record.ended_on) : "Aujourd’hui"}
              </>
            }
            extra={<Narrative value={record.description} />}
          />
        ))}
      </EntryGroup>
      <EntryGroup section="portfolio_projects" create={<ProjectFields />}>
        {entries.portfolio.map((record) => (
          <EntryCard
            key={record.id}
            id={record.id}
            section="portfolio_projects"
            title={record.title}
            fields={<ProjectFields record={record} />}
            subtitle={record.completed_on && showDate(record.completed_on)}
            extra={
              <>
                {record.image && (
                  <Image
                    src={record.image}
                    alt="Illustration du projet"
                    width={520}
                    height={292}
                    unoptimized
                    className="aspect-video w-full max-w-lg rounded-lg object-cover"
                  />
                )}
                <Narrative value={record.description} />
                {record.project_url &&
                  /^https?:\/\//i.test(record.project_url) && (
                    <a
                      href={record.project_url}
                      className="w-fit text-sm font-semibold text-primary underline"
                    >
                      Ouvrir le projet
                    </a>
                  )}
              </>
            }
          />
        ))}
      </EntryGroup>
      <EntryGroup section="career_goals" create={<GoalFields />}>
        {entries.goals.map((record) => (
          <EntryCard
            key={record.id}
            id={record.id}
            section="career_goals"
            title={record.title}
            fields={<GoalFields record={record} />}
            subtitle={
              <>
                {goalStatuses[record.status as keyof typeof goalStatuses] ??
                  record.status}
                {record.target_date && (
                  <> · Date cible {showDate(record.target_date)}</>
                )}
              </>
            }
            extra={<Narrative value={record.description} />}
          />
        ))}
      </EntryGroup>
      <ProfileSection id="documents" title="Documents professionnels">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LockKeyhole aria-hidden="true" className="size-4" /> Accès réservé à
          ton compte
        </p>
        {entries.files.length ? (
          <ul className="grid gap-3">
            {entries.files.map((file) => (
              <li key={file.id} className="grid gap-2 rounded-xl border p-4">
                <h3 className="text-sm font-semibold wrap-anywhere">
                  {file.original_name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {documentTypes[
                    file.document_type as keyof typeof documentTypes
                  ] ?? file.document_type}{" "}
                  · {showDate(file.created_at)}
                </p>
                {file.url ? (
                  <a
                    className="w-fit py-2 text-sm font-semibold text-primary underline"
                    href={file.url}
                  >
                    Télécharger {file.original_name}
                  </a>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Fichier indisponible. Recharge la page pour réessayer.
                  </p>
                )}
                <details>
                  <summary className="w-fit cursor-pointer py-2 text-sm font-semibold text-destructive">
                    Supprimer {file.original_name}
                  </summary>
                  <CareerForm
                    label="Confirmer la suppression"
                    action={removeCareerDocument.bind(null, file.id)}
                    compact
                  />
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Aucun document ajouté.
          </p>
        )}
        <EditDisclosure label="Ajouter un document">
          <CareerForm
            action={addCareerDocument}
            label="Ajouter le document"
            reset
          >
            <label className="grid gap-2 text-sm font-medium">
              Type de document
              <select name="documentType" className={profileControl}>
                {Object.entries(documentTypes).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <CareerInput
              label="Fichier PDF (750 Kio max.)"
              name="document"
              type="file"
              accept="application/pdf"
              required
            />
          </CareerForm>
        </EditDisclosure>
      </ProfileSection>
    </>
  );
}

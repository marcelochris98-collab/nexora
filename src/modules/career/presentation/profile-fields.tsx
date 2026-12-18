import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { goalStatuses } from "../domain/profile";

export const profileControl =
  "min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-ring";

export function CareerInput({
  label,
  ...props
}: ComponentProps<typeof Input> & { label: string }) {
  return (
    <label className="grid min-w-0 gap-2 text-sm font-medium">
      {label}
      <Input {...props} className="min-h-11" />
    </label>
  );
}

export function CareerDescription({
  label = "Description",
  name = "description",
  value,
}: {
  label?: string;
  name?: string;
  value?: string | null;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <textarea
        className={profileControl}
        name={name}
        rows={4}
        maxLength={4000}
        defaultValue={value ?? ""}
      />
    </label>
  );
}

type Education = {
  institution: string;
  degree: string;
  field_of_study: string | null;
  description: string | null;
  started_on: string | null;
  completed_on: string | null;
};

export function EducationFields({ record }: { record?: Education }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <CareerInput
          label="Établissement"
          name="institution"
          maxLength={200}
          defaultValue={record?.institution}
          required
        />
        <CareerInput
          label="Diplôme"
          name="degree"
          maxLength={200}
          defaultValue={record?.degree}
          required
        />
      </div>
      <CareerInput
        label="Domaine d’études"
        name="field_of_study"
        maxLength={200}
        defaultValue={record?.field_of_study ?? ""}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CareerInput
          label="Date de début"
          name="started_on"
          type="date"
          defaultValue={record?.started_on ?? ""}
        />
        <CareerInput
          label="Date de fin"
          name="completed_on"
          type="date"
          defaultValue={record?.completed_on ?? ""}
        />
      </div>
      <CareerDescription value={record?.description} />
    </>
  );
}

type Experience = {
  organization_name: string;
  position: string;
  description: string | null;
  started_on: string;
  ended_on: string | null;
};

export function ExperienceFields({ record }: { record?: Experience }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <CareerInput
          label="Organisation"
          name="organization_name"
          maxLength={200}
          defaultValue={record?.organization_name}
          required
        />
        <CareerInput
          label="Poste occupé"
          name="position"
          maxLength={200}
          defaultValue={record?.position}
          required
        />
      </div>
      <CareerDescription value={record?.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CareerInput
          label="Date de début"
          name="started_on"
          type="date"
          defaultValue={record?.started_on}
          required
        />
        <CareerInput
          label="Date de fin"
          name="ended_on"
          type="date"
          defaultValue={record?.ended_on ?? ""}
        />
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
        <input
          className="size-4 shrink-0 accent-primary"
          name="current"
          type="checkbox"
          defaultChecked={record?.ended_on === null}
        />
        Poste actuel (laisse la date de fin vide)
      </label>
    </>
  );
}

type Project = {
  title: string;
  description: string | null;
  project_url: string | null;
  completed_on: string | null;
  hasImage: boolean;
};

export function ProjectFields({ record }: { record?: Project }) {
  return (
    <>
      <CareerInput
        label="Nom du projet"
        name="title"
        maxLength={200}
        defaultValue={record?.title}
        required
      />
      <CareerDescription value={record?.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CareerInput
          label="Lien du projet"
          name="project_url"
          type="url"
          maxLength={2048}
          defaultValue={record?.project_url ?? ""}
        />
        <CareerInput
          label="Date de réalisation"
          name="completed_on"
          type="date"
          defaultValue={record?.completed_on ?? ""}
        />
      </div>
      <CareerInput
        label="Illustration (JPEG, PNG ou WebP, 750 Kio max.)"
        type="file"
        name="illustration"
        accept="image/jpeg,image/png,image/webp"
      />
      <p className="text-sm text-muted-foreground">
        Choisis une image que tu as le droit d’utiliser.
      </p>
      {record?.hasImage && (
        <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
          <input
            className="size-4 accent-primary"
            name="removeIllustration"
            type="checkbox"
          />
          Retirer l’illustration actuelle
        </label>
      )}
    </>
  );
}

type Goal = {
  title: string;
  description: string | null;
  target_date: string | null;
  status: string;
};

export function GoalFields({ record }: { record?: Goal }) {
  return (
    <>
      <CareerInput
        label="Intitulé de l’objectif"
        name="title"
        maxLength={200}
        defaultValue={record?.title}
        required
      />
      <CareerDescription value={record?.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CareerInput
          label="Date cible"
          type="date"
          name="target_date"
          defaultValue={record?.target_date ?? ""}
        />
        <label className="grid gap-2 text-sm font-medium">
          Statut
          <select
            name="status"
            className={profileControl}
            defaultValue={
              Object.hasOwn(goalStatuses, record?.status ?? "")
                ? record?.status
                : "PLANNED"
            }
          >
            {Object.entries(goalStatuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </>
  );
}

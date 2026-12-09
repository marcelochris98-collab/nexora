import { z } from "zod";
import {
  code,
  optional,
  reference,
  slug,
  text,
  url,
  type Field,
} from "./references";

export const jobStatus = {
  DRAFT: "Brouillon",
  PENDING_REVIEW: "À vérifier",
  PUBLISHED: "Publiée",
  REJECTED: "Rejetée",
  SUSPENDED: "Suspendue",
  EXPIRED: "Expirée",
  ARCHIVED: "Archivée",
} as const;

export const experienceLevels = {
  NO_EXPERIENCE: "Sans expérience",
  JUNIOR: "Junior",
  INTERMEDIATE: "Intermédiaire",
  SENIOR: "Senior",
  UNKNOWN: "Non renseignée",
} as const;

export function jobExperienceLabel(level: string) {
  return Object.hasOwn(experienceLevels, level)
    ? experienceLevels[level as keyof typeof experienceLevels]
    : level;
}

const candidate = "Profil recherché";
const conditions = "Conditions et rémunération";
const official = "Source et candidature";
const amount = (maximum: number) =>
  z.union([
    z.literal("").transform(() => null),
    z
      .string()
      .regex(/^\d+$/, "Saisissez un nombre entier positif ou nul.")
      .transform(Number)
      .pipe(z.number().int().nonnegative().max(maximum)),
  ]);
const expiration = z.union([
  z.literal("").transform(() => null),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/)
    .refine(
      (value) => z.iso.date().safeParse(value.slice(0, 10)).success,
      "Date invalide.",
    )
    .transform((value) => new Date(value + "+01:00").toISOString()),
]);

export const jobOfferFields: readonly Field[] = [
  { name: "title", label: "Intitulé", schema: text(250), required: true },
  {
    name: "slug",
    label: "Identifiant d’URL",
    schema: slug(280),
    required: true,
  },
  {
    name: "description",
    label: "Description et missions",
    schema: text(20000),
    kind: "textarea",
    required: true,
  },
  reference("company_id", "Entreprise", "companies"),
  reference("category_id", "Domaine", "categories", true),
  reference("location_id", "Localité", "locations"),
  {
    name: "experience_level",
    label: "Niveau d’expérience",
    schema: z.enum(Object.keys(experienceLevels)),
    options: experienceLevels,
    kind: "choice",
    required: true,
    group: candidate,
  },
  {
    name: "experience_min_months",
    label: "Expérience minimale (mois)",
    schema: amount(2147483647),
    kind: "number",
    group: candidate,
  },
  {
    name: "education_level",
    label: "Niveau d’études",
    schema: optional(text(30)),
    group: candidate,
  },
  {
    name: "requirements",
    label: "Compétences et exigences",
    schema: optional(text(15000)),
    kind: "textarea",
    group: candidate,
  },
  {
    name: "contract_type",
    label: "Type de contrat",
    schema: code,
    required: true,
    group: conditions,
    help: "Saisissez le code du contrat, par exemple CDI ou CDD.",
  },
  {
    name: "work_mode",
    label: "Mode de travail",
    schema: code,
    required: true,
    group: conditions,
    help: "Saisissez le code du mode de travail, par exemple REMOTE.",
  },
  {
    name: "salary_min",
    label: "Rémunération minimale (FCFA)",
    schema: amount(99999999999999),
    kind: "number",
    group: conditions,
  },
  {
    name: "salary_max",
    label: "Rémunération maximale (FCFA)",
    schema: amount(99999999999999),
    kind: "number",
    group: conditions,
  },
  {
    name: "salary_period",
    label: "Période de rémunération",
    schema: optional(text(30)),
    group: conditions,
  },
  { ...reference("source_id", "Source", "job_sources"), group: official },
  {
    name: "source_url",
    label: "URL de la source",
    schema: url,
    kind: "url",
    group: official,
  },
  {
    name: "application_url",
    label: "Lien officiel de candidature",
    schema: url,
    kind: "url",
    group: official,
  },
  {
    name: "expires_at",
    label: "Expiration",
    schema: expiration,
    kind: "datetime-local",
    group: official,
    help: "Heure de Douala (UTC+1). La date de publication est déterminée lors de la publication.",
  },
];

export const jobOperations = {
  SUBMIT: {
    label: "Soumettre à vérification",
    description: "Place l’offre dans la file de vérification.",
  },
  VERIFY: {
    label: "Confirmer la vérification",
    description:
      "Confirmez avoir contrôlé la source et le lien officiel de candidature.",
  },
  PUBLISH: {
    label: "Publier l’offre",
    description:
      "L’offre vérifiée devient consultable et son lien officiel de candidature est disponible.",
  },
  REJECT: {
    label: "Rejeter l’offre",
    description: "Le motif du rejet sera enregistré dans l’historique.",
    requiresReason: true,
  },
  SUSPEND: {
    label: "Suspendre l’offre",
    description: "L’offre sera retirée de la consultation publique.",
  },
  EXPIRE: {
    label: "Constater l’expiration",
    description:
      "Enregistre l’expiration d’une offre dont la date limite est dépassée.",
  },
  ARCHIVE: {
    label: "Archiver l’offre",
    description: "Clôt définitivement cette fiche et conserve son historique.",
  },
} as const;

export type JobOperation = keyof typeof jobOperations;

export function offerStatus(
  offer: { status: string; expires_at: string | null },
  now = Date.now(),
) {
  return offer.status === "PUBLISHED" &&
    offer.expires_at &&
    Date.parse(offer.expires_at) <= now
    ? "EXPIRED"
    : offer.status;
}

export function availableJobOperations(offer: {
  status: string;
  expires_at: string | null;
  verified_at: string | null;
}): JobOperation[] {
  switch (offer.status) {
    case "PENDING_REVIEW":
      return offer.verified_at
        ? ["VERIFY", "PUBLISH", "REJECT", "ARCHIVE"]
        : ["VERIFY", "REJECT", "ARCHIVE"];
    case "PUBLISHED":
      return offerStatus(offer) === "EXPIRED" ? ["EXPIRE"] : ["SUSPEND"];
    case "DRAFT":
    case "REJECTED":
    case "SUSPENDED":
    case "EXPIRED":
      return ["SUBMIT", "ARCHIVE"];
    default:
      return [];
  }
}

export function jobStatusLabel(status: string) {
  return Object.hasOwn(jobStatus, status)
    ? jobStatus[status as keyof typeof jobStatus]
    : status;
}

export function formatJobTime(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("fr-CM", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Douala",
      }).format(new Date(value))
    : "—";
}

export function jobFormTime(value: string | null) {
  if (!value) return "";
  return new Date(Date.parse(value) + 3600000).toISOString().slice(0, 16);
}

import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";

type Table = keyof Database["public"]["Tables"];
type Options = Readonly<Record<string, string>>;
type Field = {
  name: string;
  label: string;
  schema: z.ZodType;
  kind?:
    | "text"
    | "textarea"
    | "checkbox"
    | "choice"
    | "reference"
    | "url"
    | "email"
    | "number"
    | "datetime-local";
  options?: Options;
  table?: "categories" | "locations" | "companies" | "profiles" | "job_sources";
  group?: string;
  required?: boolean;
  help?: string;
};
type Reference = {
  table: Table;
  title: string;
  singular: string;
  description: string;
  name: string;
  status: string;
  filterLabel: string;
  filterOptions?: Options;
  columns: readonly string[];
  fields: readonly Field[];
};

const text = (max: number) =>
  z.string().trim().min(1, "Champ obligatoire.").max(max);
const optional = (value: z.ZodType<string>) =>
  z.union([value, z.literal("")]).transform((input) => input || null);
const url = optional(z.url({ protocol: /^https?$/ }).max(2000));
const code = text(30).regex(
  /^[A-Z][A-Z0-9_]*$/,
  "Utilisez un code en majuscules.",
);
const uuid = z.guid();
const flag = z.literal("on").optional().transform(Boolean);
const slug = (max: number) =>
  text(max).regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Utilisez des lettres minuscules, des chiffres et des tirets.",
  );

const activity = { active: "Actif", inactive: "Inactif" };
const confirmation = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  REJECTED: "Rejetée",
  DISPUTED: "Contestée",
};
const acceptance = {
  UNKNOWN: "Non confirmée",
  ACCEPTED: "Acceptée",
  NOT_ACCEPTED: "Non acceptée",
};
const locationTypes = { CITY: "Ville", REGION: "Région" };

function reference(
  name: string,
  label: string,
  table: Field["table"],
  required = false,
): Field {
  return {
    name,
    label,
    table,
    required,
    kind: "reference",
    schema: required ? uuid : optional(uuid),
    group: "Rattachements",
  };
}

export const jobReferences = {
  entreprises: {
    table: "companies",
    title: "Entreprises",
    singular: "une entreprise",
    description: "Gérez les fiches et suivez la vérification des entreprises.",
    name: "name",
    status: "verification_status",
    filterLabel: "Vérification",
    filterOptions: confirmation,
    columns: ["name", "website_url", "verification_status"],
    fields: [
      { name: "name", label: "Nom", schema: text(200), required: true },
      {
        name: "slug",
        label: "Identifiant d’URL",
        schema: slug(220),
        required: true,
      },
      { name: "website_url", label: "Site officiel", schema: url, kind: "url" },
      {
        name: "description",
        label: "Description",
        schema: optional(text(10000)),
        kind: "textarea",
      },
      reference("category_id", "Catégorie", "categories"),
      reference("location_id", "Localité", "locations"),
      {
        name: "verification_status",
        label: "Vérification",
        schema: code,
        kind: "choice",
        options: confirmation,
        group: "Vérification",
        required: true,
      },
    ],
  },
  categories: {
    table: "categories",
    title: "Catégories",
    singular: "une catégorie",
    description:
      "Organisez les domaines professionnels et leurs sous-catégories.",
    name: "name",
    status: "is_active",
    filterLabel: "Statut",
    filterOptions: activity,
    columns: ["name", "slug", "is_active"],
    fields: [
      { name: "name", label: "Nom", schema: text(100), required: true },
      {
        name: "slug",
        label: "Identifiant d’URL",
        schema: slug(120),
        required: true,
      },
      {
        name: "is_active",
        label: "Catégorie active",
        schema: flag,
        kind: "checkbox",
      },
      reference("parent_id", "Catégorie parente", "categories"),
    ],
  },
  localites: {
    table: "locations",
    title: "Villes et régions",
    singular: "une localité",
    description:
      "Gérez les localités utilisées dans les profils et les offres.",
    name: "name",
    status: "type",
    filterLabel: "Type",
    filterOptions: locationTypes,
    columns: ["name", "country_code", "type"],
    fields: [
      { name: "name", label: "Nom", schema: text(100), required: true },
      {
        name: "type",
        label: "Type",
        schema: code,
        options: locationTypes,
        kind: "choice",
        required: true,
      },
      {
        name: "country_code",
        label: "Code pays",
        schema: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z]{2}$/),
        required: true,
      },
      reference("parent_id", "Localité parente", "locations"),
    ],
  },
  sources: {
    table: "job_sources",
    title: "Sources d’emploi",
    singular: "une source",
    description:
      "Documentez l’origine des offres et l’autorisation d’utiliser chaque source.",
    name: "name",
    status: "is_active",
    filterLabel: "Statut",
    filterOptions: activity,
    columns: ["name", "authorization_status", "is_active"],
    fields: [
      { name: "name", label: "Nom", schema: text(150), required: true },
      { name: "base_url", label: "URL de référence", schema: url, kind: "url" },
      {
        name: "source_type",
        label: "Type de source",
        schema: code,
        required: true,
        help: "Code du référentiel existant, par exemple MANUAL pour une saisie manuelle.",
      },
      {
        name: "authorization_status",
        label: "Statut de l’autorisation",
        schema: code,
        group: "Vérification",
        required: true,
        help: "Renseignez le statut constaté. AUTHORIZED désigne une source autorisée.",
      },
      {
        name: "is_active",
        label: "Source active",
        schema: flag,
        kind: "checkbox",
        group: "Vérification",
      },
    ],
  },
  canaux: {
    table: "company_application_channels",
    title: "Canaux de candidature",
    singular: "un canal",
    description:
      "Consignez les canaux officiels et leur preuve de vérification.",
    name: "channel_type",
    status: "acceptance_status",
    filterLabel: "Candidatures spontanées",
    filterOptions: acceptance,
    columns: ["channel_type", "official_url", "acceptance_status"],
    fields: [
      {
        name: "channel_type",
        label: "Type de canal",
        schema: code,
        required: true,
      },
      {
        name: "official_url",
        label: "URL officielle",
        schema: url,
        kind: "url",
      },
      {
        name: "contact_email",
        label: "Adresse e-mail du canal",
        schema: optional(z.email().max(254)),
        kind: "email",
      },
      reference("company_id", "Entreprise", "companies", true),
      {
        name: "acceptance_status",
        label: "Candidatures spontanées",
        schema: z.enum(["UNKNOWN", "ACCEPTED", "NOT_ACCEPTED"]),
        kind: "choice",
        options: acceptance,
        group: "Vérification",
        required: true,
      },
      {
        name: "source_url",
        label: "URL de la preuve",
        schema: url,
        kind: "url",
        group: "Vérification",
      },
      {
        name: "verified_at",
        label: "Confirmer la vérification du canal",
        schema: flag,
        kind: "checkbox",
        group: "Vérification",
        help: "La confirmation nécessite une preuve et une URL officielle ou une adresse e-mail. Une modification non confirmée retire la date de vérification.",
      },
    ],
  },
  membres: {
    table: "company_members",
    title: "Membres des entreprises",
    singular: "un membre",
    description:
      "Consignez les rattachements des comptes existants aux entreprises.",
    name: "membership_role",
    status: "status",
    filterLabel: "Statut",
    columns: ["membership_role", "company_id", "status"],
    fields: [
      reference("company_id", "Entreprise", "companies", true),
      reference("user_id", "Compte", "profiles", true),
      {
        name: "membership_role",
        label: "Rôle dans l’entreprise",
        schema: code,
        required: true,
      },
      { name: "status", label: "Statut", schema: code, required: true },
    ],
  },
} satisfies Record<string, Reference>;

export type ReferenceKey = keyof typeof jobReferences;
export { code, optional, reference, slug, text, url };
export type { Field, Reference };

export function isReferenceKey(value: string): value is ReferenceKey {
  return Object.hasOwn(jobReferences, value);
}

export function recordId(value: Record<string, unknown>) {
  return String(value.id ?? `${value.company_id}:${value.user_id}`);
}

import { z } from "zod";
import { documentTypes, goalStatuses } from "../domain/profile";
import { professionalProfileSchema } from "@/modules/identity/schemas/profile";

const optionalText = (limit: number) =>
  z
    .string()
    .trim()
    .max(limit)
    .transform((value) => value || null);
const title = z.string().trim().min(1).max(200);
const date = z.iso.date();
const optionalDate = z
  .union([date, z.literal("")])
  .transform((value) => value || null);
const description = optionalText(4000);
const url = z
  .string()
  .trim()
  .max(2048)
  .pipe(
    z.union([
      z.url({ protocol: /^https?$/ }).refine((value) => {
        const parsed = URL.parse(value);
        return Boolean(parsed && !parsed.username && !parsed.password);
      }),
      z.literal(""),
    ]),
  )
  .transform((value) => value || null);

export const careerInformationSchema = professionalProfileSchema
  .omit({ skillIds: true })
  .extend({
    portfolioUrl: url,
    domain: optionalText(150),
    locationId: z.union([z.guid(), z.literal("")]),
  });

export const entrySchemas = {
  educations: z
    .object({
      institution: title,
      degree: title,
      field_of_study: optionalText(200),
      description,
      started_on: optionalDate,
      completed_on: optionalDate,
    })
    .refine(
      ({ started_on, completed_on }) =>
        !started_on || !completed_on || completed_on >= started_on,
      "La fin de la formation doit être après son début.",
    ),
  professional_experiences: z
    .object({
      organization_name: title,
      position: title,
      description,
      started_on: date,
      ended_on: optionalDate,
      current: z.boolean(),
    })
    .refine(
      ({ started_on, ended_on, current }) =>
        current ? !ended_on : Boolean(ended_on && ended_on >= started_on),
      "Précise une date de fin cohérente ou indique que l’expérience est en cours.",
    )
    .transform(
      ({ organization_name, position, description, started_on, ended_on }) => ({
        organization_name,
        position,
        description,
        started_on,
        ended_on,
      }),
    ),
  portfolio_projects: z.object({
    title,
    description,
    project_url: url,
    completed_on: optionalDate,
  }),
  career_goals: z.object({
    title,
    description,
    target_date: optionalDate,
    status: z.enum([
      "PLANNED",
      "ACTIVE",
      "COMPLETED",
    ] satisfies (keyof typeof goalStatuses)[]),
  }),
};

export const documentTypeSchema = z.enum([
  "CV",
  "DIPLOMA",
  "CERTIFICATE",
  "OTHER",
] satisfies (keyof typeof documentTypes)[]);

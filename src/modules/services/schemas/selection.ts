import { z } from "zod";

const date = z.union([z.iso.date(), z.literal("")]);
const party = z.enum(["CLIENT", "PROVIDER"]);

export const assignmentSchema = z
  .object({
    amount: z
      .string()
      .trim()
      .regex(/^\d{1,14}$/)
      .transform(Number),
    planned_start: date,
    planned_end: date,
  })
  .refine(
    ({ planned_start, planned_end }) =>
      !planned_start || !planned_end || planned_start <= planned_end,
  );

export const agreementSchema = z.object({
  signatory: party,
  payer: party,
  rate: z
    .string()
    .trim()
    .regex(/^\d{1,3}(?:[.,]\d{1,2})?$/)
    .transform((value) => Number(value.replace(",", ".")))
    .pipe(z.number().max(100)),
  signed_date: z.iso.date(),
  signed_time: z.iso.time({ precision: -1 }),
  version: z.string().trim().min(1).max(30),
  verified: z.literal("on"),
});

export const serviceExperienceSchema = z.array(
  z.object({
    position: z.string(),
    organization: z.string(),
    started_on: z.iso.date(),
    ended_on: z.iso.date().nullable(),
    description: z.string().nullable(),
  }),
);

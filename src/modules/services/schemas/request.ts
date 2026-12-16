import { z } from "zod";
import { workModes } from "../domain/request";

const identifier = z.guid("Sélectionnez une valeur valide.");
const amount = z.union([
  z.literal("").transform(() => null),
  z
    .string()
    .regex(/^\d{1,14}$/, "Saisissez un montant entier positif ou nul en FCFA.")
    .transform(Number),
]);

export const requestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Indiquez un intitulé.")
      .max(250, "Limitez l’intitulé à 250 caractères."),
    category_id: identifier,
    description: z.string().trim().min(1, "Décrivez la prestation."),
    expected_deliverables: z
      .string()
      .trim()
      .transform((value) => value || null),
    budget_min: amount,
    budget_max: amount,
    location_id: z.union([z.literal("").transform(() => null), identifier]),
    work_mode: z.enum(
      Object.keys(workModes) as (keyof typeof workModes)[],
      "Sélectionnez un mode de travail.",
    ),
    deadline: z.union([
      z.literal("").transform(() => null),
      z.iso.date("Indiquez une date valide."),
    ]),
    beginner_accepted: z
      .enum(["", "yes", "no"])
      .transform((value) => (value === "" ? null : value === "yes")),
    company_id: z.union([z.literal("").transform(() => null), identifier]),
  })
  .superRefine(({ budget_min, budget_max }, ctx) => {
    if (budget_min !== null && budget_max !== null && budget_min > budget_max) {
      ctx.addIssue({
        code: "custom",
        path: ["budget_max"],
        message: "Le maximum doit être supérieur ou égal au minimum.",
      });
    }
  });

export type RequestValues = z.input<typeof requestSchema>;
export type RequestState = {
  message?: string;
  errors?: Partial<Record<keyof RequestValues, string[]>>;
};

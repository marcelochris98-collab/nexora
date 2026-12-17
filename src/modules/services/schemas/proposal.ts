import { z } from "zod";

const amount = z
  .string()
  .regex(
    /^\d{0,14}$/,
    "Indiquez un montant entier en FCFA, positif ou nul, de 14 chiffres au maximum.",
  )
  .transform((value) => (value === "" ? null : Number(value)));

const duration = z
  .string()
  .regex(/^\d{0,10}$/, "Indiquez un nombre entier de jours, positif ou nul.")
  .refine((value) => Number(value) <= 2147483647, "La durée est trop élevée.")
  .transform((value) => (value === "" ? null : Number(value)));

export const proposalSchema = z.object({
  message: z.string().trim().min(1, "Saisissez votre message de présentation."),
  proposed_amount: amount,
  estimated_duration_days: duration,
});

export type ProposalValues = z.input<typeof proposalSchema>;
export type ProposalState = {
  message?: string;
  errors?: Partial<Record<keyof ProposalValues, string[]>>;
};

import { z } from "zod";

export const registrationRoles = ["CANDIDATE", "PROVIDER", "CLIENT"] as const;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "L’adresse e-mail est trop longue.")
  .pipe(z.email("Saisis une adresse e-mail valide."));

function name(label: string) {
  return z
    .string()
    .trim()
    .min(1, `Saisis ton ${label}.`)
    .max(100, `Ton ${label} doit contenir au maximum 100 caractères.`);
}

export const newPasswordSchema = z
  .string()
  .min(8, "Utilise au moins 8 caractères.")
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    "Le mot de passe est trop long.",
  );

const confirmPassword = ({
  password,
  confirmPassword,
}: {
  password: string;
  confirmPassword: string;
}) => password === confirmPassword;
const confirmationError = {
  path: ["confirmPassword"],
  message: "Les mots de passe ne correspondent pas.",
};

export const registrationSchema = z
  .object({
    firstName: name("prénom"),
    lastName: name("nom"),
    email,
    password: newPasswordSchema,
    confirmPassword: z.string(),
    roles: z
      .array(z.enum(registrationRoles, "Choisis un rôle proposé."))
      .min(1, "Choisis au moins un rôle.")
      .max(registrationRoles.length)
      .refine(
        (roles) => new Set(roles).size === roles.length,
        "Chaque rôle ne peut être choisi qu’une fois.",
      ),
    acceptTerms: z
      .boolean()
      .refine(Boolean, "Accepte les conditions du test pour continuer."),
  })
  .refine(confirmPassword, confirmationError);

export const resendVerificationSchema = z.object({ email });

export const loginSchema = resendVerificationSchema.extend({
  password: z.string().min(1, "Saisis ton mot de passe.").max(4096),
});

export const verificationSchema = resendVerificationSchema.extend({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Saisis le code à 6 chiffres."),
});

export const recoveryPasswordSchema = z.object({
  password: newPasswordSchema,
  confirmPassword: z.string(),
});
export const recoveryFormSchema = recoveryPasswordSchema.refine(
  confirmPassword,
  confirmationError,
);
export const completeRecoverySchema = recoveryPasswordSchema
  .extend({
    tokenHash: z.string().regex(/^[a-z0-9_-]{32,128}$/i),
  })
  .refine(confirmPassword, confirmationError);

export type RegistrationValues = z.infer<typeof registrationSchema>;
export type VerificationValues = z.infer<typeof verificationSchema>;
export type LoginValues = z.infer<typeof loginSchema>;

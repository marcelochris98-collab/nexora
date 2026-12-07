"use server";

import { z } from "zod";
import { requireAdministratorAccount } from "./access";

export async function enrollAdministratorFactor() {
  const { supabase } = await requireAdministratorAccount();
  const factors = await supabase.auth.mfa.listFactors();
  if (factors.error || factors.data.totp.length)
    return { error: "Recharge la page pour vérifier ton authentification." };

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    issuer: "Nexora",
  });
  if (error)
    return { error: "L’activation a échoué. Réessaie dans un instant." };
  return { id: data.id, secret: data.totp.secret };
}

const challengeSchema = z.object({
  factorId: z.uuid(),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/),
});

export async function verifyAdministratorFactor(input: unknown) {
  const { supabase } = await requireAdministratorAccount();
  const parsed = challengeSchema.safeParse(input);
  if (!parsed.success)
    return { error: "Saisis le code à six chiffres de ton application." };

  const { error } = await supabase.auth.mfa.challengeAndVerify(parsed.data);
  return {
    error: error
      ? "Ce code est invalide ou expiré. Réessaie avec le code actuel."
      : null,
  };
}

"use server";

import { createClient } from "@supabase/supabase-js";
import {
  completeRecoverySchema,
  resendVerificationSchema,
} from "../schemas/registration";
import { getLocalEmailEnv } from "./local-email-env";

function getRecoveryClient() {
  const env = getLocalEmailEnv();
  if (!env) return null;
  return createClient(env.url, env.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export async function requestPasswordRecovery(input: unknown) {
  const parsed = resendVerificationSchema.safeParse(input);
  if (!parsed.success) return { error: "Saisis une adresse e-mail valide." };
  const supabase = getRecoveryClient();
  if (!supabase)
    return {
      error:
        "La récupération est disponible uniquement dans l’environnement de test local.",
    };

  try {
    await supabase.auth.resetPasswordForEmail(parsed.data.email);
  } catch {
    // Keep the same response for every syntactically valid address.
  }
  return { error: null };
}

export async function completePasswordRecovery(input: unknown) {
  const parsed = completeRecoverySchema.safeParse(input);
  if (!parsed.success)
    return { error: "Vérifie le lien et le nouveau mot de passe." };
  const supabase = getRecoveryClient();
  if (!supabase)
    return {
      error:
        "La récupération est disponible uniquement dans l’environnement de test local.",
    };

  const { data, error } = await supabase.auth.verifyOtp({
    type: "recovery",
    token_hash: parsed.data.tokenHash,
  });
  if (error || !data.session)
    return {
      error:
        "Ce lien est invalide, expiré ou a déjà été utilisé. Demande un nouveau lien.",
    };

  try {
    const update = await supabase.auth.updateUser({
      password: parsed.data.password,
    });
    if (update.error?.code === "same_password") {
      return {
        error:
          "Choisis un mot de passe différent. Demande d’abord un nouveau lien.",
      };
    }
    if (update.error)
      return {
        error: "Le mot de passe n’a pas été modifié. Demande un nouveau lien.",
      };
    return { error: null };
  } finally {
    await supabase.auth.signOut({ scope: "local" });
  }
}

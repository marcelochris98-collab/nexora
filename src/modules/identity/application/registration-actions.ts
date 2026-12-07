"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import {
  registrationSchema,
  resendVerificationSchema,
  verificationSchema,
} from "../schemas/registration";

type Result = { ok: true } | { ok: false; message: string };

const unavailable: Result = {
  ok: false,
  message:
    "L’inscription est disponible uniquement dans l’environnement de test local.",
};

async function getRegistrationClient() {
  try {
    const { hostname, protocol } = new URL(getSupabasePublicEnv().url);
    if (
      protocol !== "http:" ||
      !["localhost", "127.0.0.1", "[::1]"].includes(hostname)
    ) {
      return null;
    }

    return await createSupabaseServerClient();
  } catch {
    return null;
  }
}

export async function registerAccount(input: unknown): Promise<Result> {
  const parsed = registrationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Vérifie les informations du formulaire." };
  }

  const supabase = await getRegistrationClient();
  if (!supabase) return unavailable;

  const { firstName, lastName, email, password, roles, acceptTerms } =
    parsed.data;
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        registration: {
          first_name: firstName,
          last_name: lastName,
          roles,
          terms_accepted: acceptTerms,
          terms_version: "local-test-v1",
        },
      },
    },
  });

  if (
    !error ||
    error.code === "user_already_exists" ||
    error.code === "email_exists"
  ) {
    return { ok: true };
  }

  return {
    ok: false,
    message: "L’inscription n’a pas abouti. Réessaie dans un instant.",
  };
}

export async function verifyRegistrationEmail(input: unknown): Promise<Result> {
  const parsed = verificationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Vérifie l’adresse e-mail et le code à 6 chiffres.",
    };
  }

  const supabase = await getRegistrationClient();
  if (!supabase) return unavailable;

  const { email, code } = parsed.data;
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: "email",
  });

  if (!error && data.user?.email_confirmed_at) return { ok: true };

  return {
    ok: false,
    message:
      error?.code === "otp_expired" || error?.code === "validation_failed"
        ? "Ce code est invalide ou a expiré. Vérifie le dernier e-mail reçu ou demande un nouveau code."
        : "La vérification n’a pas abouti. Réessaie ou demande un nouveau code.",
  };
}

export async function resendRegistrationEmail(input: unknown): Promise<Result> {
  const parsed = resendVerificationSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, message: "Saisis une adresse e-mail valide." };

  const supabase = await getRegistrationClient();
  if (!supabase) return unavailable;

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
  });
  if (
    !error ||
    error.code === "user_not_found" ||
    error.code === "email_already_confirmed"
  ) {
    return { ok: true };
  }

  return {
    ok: false,
    message:
      "Le code n’a pas pu être renvoyé. Attends un instant avant de réessayer.",
  };
}

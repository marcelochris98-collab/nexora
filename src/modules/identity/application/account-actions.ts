"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import {
  recoveryFormSchema,
  resendVerificationSchema,
} from "../schemas/registration";
import { getLocalEmailEnv } from "./local-email-env";
import { requireSession } from "./session";

export async function requestEmailChange(_state: unknown, data: FormData) {
  const { supabase, user } = await requireSession();
  const parsed = resendVerificationSchema.safeParse({
    email: data.get("email"),
  });
  if (!parsed.success || parsed.data.email === user.email)
    return { error: "Saisis une nouvelle adresse e-mail valide." };
  if (!getLocalEmailEnv())
    return {
      error: "La modification d’adresse est réservée aux essais locaux.",
    };

  const result = await supabase.auth.updateUser({ email: parsed.data.email });
  if (result.error)
    return { error: "La demande de modification d’adresse a échoué." };
  return {
    message:
      "Confirme la demande depuis ton ancienne adresse et ta nouvelle adresse. Les deux messages sont dans Mailpit en test local.",
  };
}

export async function changeAccountPassword(_state: unknown, data: FormData) {
  const { supabase, user } = await requireSession();
  const parsed = recoveryFormSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success)
    return {
      error:
        "Vérifie que le nouveau mot de passe a au moins 8 caractères et que la confirmation correspond.",
    };
  const currentPassword = data.get("currentPassword");
  if (
    typeof currentPassword !== "string" ||
    !currentPassword ||
    currentPassword.length > 4096 ||
    !user.email
  ) {
    return { error: "Saisis ton mot de passe actuel." };
  }

  const { url, publishableKey } = getSupabasePublicEnv();
  const credentialCheck = createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const verified = await credentialCheck.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (verified.error || verified.data.user?.id !== user.id)
    return {
      error:
        "Le mot de passe actuel est incorrect ou la connexion est indisponible.",
    };

  try {
    const result = await supabase.auth.updateUser({
      password: parsed.data.password,
    });
    if (result.error)
      return {
        error:
          "Le mot de passe n’a pas été modifié. Essaie un mot de passe différent ou reconnecte-toi.",
      };
    return { message: "Mot de passe modifié." };
  } finally {
    await credentialCheck.auth.signOut({ scope: "local" });
  }
}

export async function requestAccountDeletion(_state: unknown, data: FormData) {
  const { supabase, user } = await requireSession();
  if (data.get("confirm") !== "on")
    return { error: "Confirme la demande avant de l’envoyer." };

  const result = await supabase
    .from("account_deletion_requests")
    .insert({ user_id: user.id });
  if (result.error && result.error.code !== "23505")
    return { error: "La demande n’a pas été enregistrée." };

  revalidatePath("/parametres");
  return { message: "Ta demande de suppression est enregistrée." };
}

"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loginReturnPath } from "../schemas/login-return";
import { loginSchema } from "../schemas/registration";
import { getAccountRoles, isActiveAccount } from "./access";

export async function signIn(
  input: unknown,
  returnTo?: unknown,
): Promise<{ message: string }> {
  const result = loginSchema.safeParse(input);
  if (!result.success)
    return { message: "Vérifie les informations du formulaire." };

  const requestedPath = loginReturnPath(returnTo);
  let landing = "/espace";
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword(result.data);
    if (error) {
      if (error.code === "email_not_confirmed") {
        return { message: "Vérifie ton adresse e-mail avant de te connecter." };
      }
      if (error.code === "invalid_credentials") {
        return { message: "Adresse e-mail ou mot de passe incorrect." };
      }
      return {
        message: "La connexion n’a pas abouti. Réessaie dans un instant.",
      };
    }
    if (!requestedPath && data.user?.email_confirmed_at) {
      const session = { supabase, user: data.user };
      const roles = await getAccountRoles(session).catch((): string[] => []);
      if (
        roles.includes("ADMIN") &&
        (await isActiveAccount(session).catch(() => false))
      )
        landing = "/admin";
    }
  } catch {
    return { message: "La connexion est temporairement indisponible." };
  }

  redirect(requestedPath ?? landing);
}

export async function signOut(): Promise<string | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) return "La déconnexion a échoué. Réessaie dans un instant.";
  } catch {
    return "La déconnexion a échoué. Réessaie dans un instant.";
  }
  redirect("/connexion");
}

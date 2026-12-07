import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import {
  changeAccountPassword,
  requestAccountDeletion,
  requestEmailChange,
} from "@/modules/identity/application/account-actions";
import { requireSession } from "@/modules/identity/application/session";
import { AuthField } from "@/modules/identity/presentation/auth-field";
import { AuthPage } from "@/modules/identity/presentation/auth-page";
import { SettingsForm } from "@/modules/identity/presentation/settings-form";

export const metadata: Metadata = {
  title: "Paramètres du compte — Nexora",
  robots: { index: false },
};

async function AccountSettings() {
  const { supabase, user } = await requireSession({ readOnly: true });
  const deletion = await supabase
    .from("account_deletion_requests")
    .select("requested_at")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <div className="grid gap-6">
      <Link
        href="/espace"
        className="text-sm font-medium text-primary underline underline-offset-4"
      >
        Retour à mon espace
      </Link>

      <SettingsForm
        title="Adresse e-mail"
        submitLabel="Demander la modification"
        action={requestEmailChange}
      >
        <p>
          Adresse actuelle <strong className="break-all">{user.email}</strong>
        </p>
        <AuthField
          id="new-account-email"
          name="email"
          label="Nouvelle adresse e-mail"
          type="email"
          autoComplete="email"
          required
        />
      </SettingsForm>

      <SettingsForm
        title="Mot de passe"
        submitLabel="Modifier mon mot de passe"
        action={changeAccountPassword}
      >
        <AuthField
          id="account-current-password"
          name="currentPassword"
          label="Mot de passe actuel"
          autoComplete="current-password"
          type="password"
          required
        />
        <AuthField
          id="account-new-password"
          name="password"
          label="Nouveau mot de passe (8 caractères minimum)"
          autoComplete="new-password"
          type="password"
          required
        />
        <AuthField
          id="account-confirm-password"
          name="confirmPassword"
          label="Confirmer le nouveau mot de passe"
          autoComplete="new-password"
          type="password"
          required
        />
      </SettingsForm>

      {deletion.error ? (
        <p role="alert">
          Impossible de charger l’état de la demande de suppression.
        </p>
      ) : deletion.data ? (
        <div className="border-t border-border pt-5">
          <h2 className="font-heading text-lg font-semibold">
            Suppression du compte
          </h2>
          <p className="mt-2">
            Ta demande de suppression est déjà enregistrée.
          </p>
        </div>
      ) : (
        <SettingsForm
          title="Suppression du compte"
          submitLabel="Envoyer ma demande"
          action={requestAccountDeletion}
        >
          <p>
            La demande est enregistrée pour traitement. Ton compte et tes
            données restent accessibles en attendant.
          </p>
          <label className="flex min-h-10 cursor-pointer items-center gap-2 font-medium">
            <input
              name="confirm"
              type="checkbox"
              required
              className="size-4 accent-primary"
            />
            Je confirme ma demande de suppression.
          </label>
        </SettingsForm>
      )}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AuthPage
      title="Paramètres du compte"
      description="Gère ton adresse e-mail, ton mot de passe et tes demandes."
      maxWidth="2xl"
    >
      <Suspense fallback={<LoadingState label="Chargement des paramètres…" />}>
        <AccountSettings />
      </Suspense>
    </AuthPage>
  );
}

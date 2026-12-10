"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  enrollAdministratorFactor,
  verifyAdministratorFactor,
} from "../application/mfa-actions";
import { AuthField } from "./auth-field";

export function AdminMfaForm({
  existingFactorId,
}: {
  existingFactorId?: string;
}) {
  const router = useRouter();
  const [factor, setFactor] = useState<{ id: string; secret: string }>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const factorId = existingFactorId ?? factor?.id;

  function enroll() {
    setError(undefined);
    startTransition(async () => {
      const result = await enrollAdministratorFactor();
      if ("error" in result) setError(result.error);
      else setFactor(result);
    });
  }

  return (
    <div className="grid gap-4" aria-busy={pending}>
      <p>
        L’accès à l’administration exige un code généré par ton application
        d’authentification.
      </p>
      {factor && (
        <div className="grid gap-2 rounded-lg border border-border p-4">
          <p>
            Ajoute un compte Nexora dans ton application et saisis cette clé de
            configuration :
          </p>
          <code id="mfa-setup-key" className="break-all font-mono text-sm">
            {factor.secret}
          </code>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {factorId ? (
        <form
          className="grid gap-3"
          action={(data) => {
            setError(undefined);
            startTransition(async () => {
              const result = await verifyAdministratorFactor({
                factorId,
                code: data.get("code"),
              });
              if (result.error) setError(result.error);
              else {
                setFactor(undefined);
                router.refresh();
              }
            });
          }}
        >
          <AuthField
            id="mfa-code"
            name="code"
            label="Code de l’application"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            disabled={pending}
          />
          <Button type="submit" className="min-h-11" disabled={pending}>
            {pending ? "Vérification en cours…" : "Confirmer le code"}
          </Button>
        </form>
      ) : (
        <Button
          type="button"
          className="min-h-11"
          onClick={enroll}
          disabled={pending}
        >
          {pending
            ? "Activation en cours…"
            : "Configurer la double authentification"}
        </Button>
      )}
    </div>
  );
}

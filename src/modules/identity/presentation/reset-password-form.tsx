"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { completePasswordRecovery } from "../application/recovery-actions";
import { recoveryFormSchema } from "../schemas/registration";
import { AuthField } from "./auth-field";
import { authInputClassName, authSubmitClassName } from "./auth-form-styles";

export function ResetPasswordForm() {
  const router = useRouter();
  const [result, setResult] = useState<{ error: string | null }>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ password: string; confirmPassword: string }>({
    resolver: zodResolver(recoveryFormSchema),
  });

  const succeeded = result?.error === null;
  useEffect(() => {
    if (!succeeded) return;
    const timeout = window.setTimeout(() => router.replace("/connexion"), 3000);
    return () => window.clearTimeout(timeout);
  }, [router, succeeded]);

  if (succeeded) {
    return (
      <div className="grid gap-3">
        <p role="status" className="font-medium text-primary">
          Ton mot de passe a été modifié. Retour à la connexion dans un instant.
        </p>
        <Link
          href="/connexion"
          replace
          className="text-sm font-medium text-primary underline underline-offset-4"
        >
          Me connecter
        </Link>
      </div>
    );
  }

  return (
    <form
      noValidate
      aria-busy={isSubmitting}
      className="grid gap-4"
      onSubmit={handleSubmit(async (input) => {
        setResult(undefined);
        const tokenHash = new URLSearchParams(
          window.location.hash.slice(1),
        ).get("token_hash");
        if (!tokenHash) {
          setResult({
            error: "Ce lien est incomplet. Demande un nouveau lien.",
          });
          return;
        }
        try {
          const response = await completePasswordRecovery({
            ...input,
            tokenHash,
          });
          if (!response.error)
            window.history.replaceState(null, "", "/reinitialisation");
          setResult(response);
        } catch {
          setResult({
            error: "La réinitialisation a échoué. Demande un nouveau lien.",
          });
        }
      })}
    >
      <AuthField
        {...register("password")}
        id="reset-password"
        label="Nouveau mot de passe (8 caractères minimum)"
        type="password"
        autoComplete="new-password"
        className={authInputClassName}
        required
        error={errors.password?.message}
        disabled={isSubmitting}
      />
      <AuthField
        {...register("confirmPassword")}
        id="reset-confirm-password"
        label="Confirmer le nouveau mot de passe"
        type="password"
        autoComplete="new-password"
        className={authInputClassName}
        required
        error={errors.confirmPassword?.message}
        disabled={isSubmitting}
      />
      {result?.error && (
        <p role="alert" className="text-sm text-destructive">
          {result.error}
        </p>
      )}
      <Button
        type="submit"
        className={authSubmitClassName}
        disabled={isSubmitting}
      >
        {isSubmitting ? "Mise à jour…" : "Changer mon mot de passe"}
      </Button>
      <Link
        href="/mot-de-passe-oublie"
        className="text-sm font-medium text-primary underline underline-offset-4"
      >
        Demander un nouveau lien
      </Link>
    </form>
  );
}

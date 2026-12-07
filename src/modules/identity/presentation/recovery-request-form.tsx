"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { requestPasswordRecovery } from "../application/recovery-actions";
import { resendVerificationSchema } from "../schemas/registration";
import { AuthField } from "./auth-field";
import { authInputClassName, authSubmitClassName } from "./auth-form-styles";

export function RecoveryRequestForm() {
  const [result, setResult] = useState<{ error: string | null }>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(resendVerificationSchema),
  });

  return (
    <form
      noValidate
      aria-busy={isSubmitting}
      className="grid gap-4"
      onSubmit={handleSubmit(async (input) => {
        setResult(undefined);
        try {
          setResult(await requestPasswordRecovery(input));
        } catch {
          setResult({ error: "L’envoi est temporairement indisponible." });
        }
      })}
    >
      <AuthField
        {...register("email")}
        id="recovery-email"
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        className={authInputClassName}
        required
        error={errors.email?.message}
        disabled={isSubmitting}
      />
      {result?.error && (
        <p role="alert" className="text-sm text-destructive">
          {result.error}
        </p>
      )}
      {result && !result.error && (
        <p role="status" className="text-sm text-primary">
          Si un compte correspond à cette adresse, un lien de réinitialisation a
          été envoyé.
        </p>
      )}
      <Button
        type="submit"
        className={authSubmitClassName}
        disabled={isSubmitting}
      >
        {isSubmitting ? "Envoi en cours…" : "Envoyer le lien"}
      </Button>
    </form>
  );
}

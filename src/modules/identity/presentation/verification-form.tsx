"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  resendRegistrationEmail,
  verifyRegistrationEmail,
} from "../application/registration-actions";
import {
  verificationSchema,
  type VerificationValues,
} from "../schemas/registration";
import { AuthField } from "./auth-field";
import { authInputClassName, authSubmitClassName } from "./auth-form-styles";

export function VerificationForm() {
  const [verified, setVerified] = useState(false);
  const [resending, setResending] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "error" | "status";
    message: string;
  }>();
  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<VerificationValues>({
    resolver: zodResolver(verificationSchema),
    defaultValues: { email: "", code: "" },
  });
  const pending = isSubmitting || resending;
  const connectionError =
    "La connexion a été interrompue. Réessaie dans un instant.";

  const onSubmit = handleSubmit(async (values) => {
    setFeedback(undefined);
    try {
      const result = await verifyRegistrationEmail(values);
      if (result.ok) setVerified(true);
      else setFeedback({ kind: "error", message: result.message });
    } catch {
      setFeedback({ kind: "error", message: connectionError });
    }
  });

  async function resend() {
    setFeedback(undefined);
    if (!(await trigger("email", { shouldFocus: true }))) return;

    setResending(true);
    try {
      const result = await resendRegistrationEmail({
        email: getValues("email"),
      });
      if (result.ok) {
        setFeedback({
          kind: "status",
          message:
            "Si cette adresse est en attente de confirmation, un nouveau code a été envoyé.",
        });
      } else {
        setFeedback({ kind: "error", message: result.message });
      }
    } catch {
      setFeedback({ kind: "error", message: connectionError });
    } finally {
      setResending(false);
    }
  }

  if (verified) {
    return (
      <div className="grid gap-4">
        <p
          role="status"
          className="flex items-center gap-2 font-medium text-primary"
        >
          <MailCheck aria-hidden="true" className="size-5" />
          Ton adresse e-mail est vérifiée.
        </p>
        <Link
          href="/"
          className={buttonVariants({
            variant: "outline",
            size: "lg",
            className: "min-h-11 justify-self-start",
          })}
        >
          Retour à l’accueil
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-busy={pending}
      className="grid gap-4"
    >
      <AuthField
        {...register("email")}
        id="verification-email"
        label="Adresse e-mail utilisée à l’inscription"
        type="email"
        autoComplete="email"
        className={authInputClassName}
        maxLength={254}
        disabled={pending}
        error={errors.email?.message}
        required
      />
      <AuthField
        {...register("code")}
        id="verification-code"
        label="Code à 6 chiffres"
        inputMode="numeric"
        autoComplete="one-time-code"
        className={authInputClassName}
        disabled={pending}
        error={errors.code?.message}
        required
      />
      {feedback && (
        <p
          role={feedback.kind === "error" ? "alert" : "status"}
          className={
            feedback.kind === "error"
              ? "text-sm text-destructive"
              : "text-sm text-primary"
          }
        >
          {feedback.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className={authSubmitClassName}>
        {isSubmitting ? "Vérification en cours…" : "Vérifier mon adresse"}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={resend}
        className="min-h-11 w-full"
      >
        {resending ? "Envoi en cours…" : "Renvoyer le code"}
      </Button>
      <Link
        className="min-h-8 text-center font-medium text-primary underline underline-offset-4"
        href="/inscription"
      >
        Retour à l’inscription
      </Link>
    </form>
  );
}

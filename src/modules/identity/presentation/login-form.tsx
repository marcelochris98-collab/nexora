"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { signIn } from "../application/session-actions";
import { loginSchema, type LoginValues } from "../schemas/registration";
import { AuthField } from "./auth-field";

export function LoginForm() {
  const [error, setError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  return (
    <form
      noValidate
      className="grid gap-5 lg:gap-6 [&_label]:font-semibold"
      aria-busy={isSubmitting}
      onSubmit={handleSubmit(async (values) => {
        setError(undefined);
        const result = await signIn(values);
        if (result) setError(result.message);
      })}
    >
      <AuthField
        {...register("email")}
        id="login-email"
        label="Adresse e-mail"
        type="email"
        autoComplete="username"
        placeholder="Votre adresse e-mail"
        startIcon={<Mail className="size-5" />}
        className="h-12 rounded-[0.6875rem]"
        required
        error={errors.email?.message}
        disabled={isSubmitting}
      />
      <div className="grid gap-2">
        <AuthField
          {...register("password")}
          id="login-password"
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          placeholder="Votre mot de passe"
          startIcon={<Lock className="size-5" />}
          className="h-12 rounded-[0.6875rem]"
          required
          error={errors.password?.message}
          disabled={isSubmitting}
        />
        <Link
          href="/mot-de-passe-oublie"
          className="inline-flex min-h-8 items-center justify-self-end text-sm font-medium text-primary underline underline-offset-4"
        >
          Mot de passe oublié ?
        </Link>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-12 w-full rounded-[0.6875rem] text-base font-semibold hover:bg-[color-mix(in_oklch,var(--primary),var(--foreground)_15%)]"
      >
        {isSubmitting ? "Connexion en cours…" : "Se connecter"}
      </Button>
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        <span>ou</span>
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </div>
      <div className="grid justify-items-center gap-1 text-center text-sm">
        <p>
          Vous n’avez pas encore de compte ?{" "}
          <Link
            href="/inscription"
            className="inline-flex min-h-8 items-center font-semibold text-primary underline underline-offset-4"
          >
            Créer un compte
          </Link>
        </p>
        <Link
          href="/verification-email"
          className="inline-flex min-h-8 items-center text-muted-foreground underline underline-offset-4 hover:text-primary"
        >
          Vérifier mon adresse
        </Link>
      </div>
    </form>
  );
}

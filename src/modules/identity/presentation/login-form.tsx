"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
      className="grid gap-4"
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
        required
        error={errors.email?.message}
        disabled={isSubmitting}
      />
      <AuthField
        {...register("password")}
        id="login-password"
        label="Mot de passe"
        type="password"
        autoComplete="current-password"
        required
        error={errors.password?.message}
        disabled={isSubmitting}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting} className="min-h-11 w-full">
        {isSubmitting ? "Connexion en cours…" : "Me connecter"}
      </Button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link
          href="/mot-de-passe-oublie"
          className="font-medium text-primary underline underline-offset-4"
        >
          Mot de passe oublié ?
        </Link>
        <Link
          href="/inscription"
          className="font-medium text-primary underline underline-offset-4"
        >
          Créer un compte
        </Link>
        <Link
          href="/verification-email"
          className="font-medium text-primary underline underline-offset-4"
        >
          Vérifier mon adresse
        </Link>
      </div>
    </form>
  );
}

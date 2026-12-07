"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { registerAccount } from "../application/registration-actions";
import {
  registrationRoles,
  registrationSchema,
  type RegistrationValues,
} from "../schemas/registration";
import { AuthField } from "./auth-field";

const roleLabels: Record<(typeof registrationRoles)[number], string> = {
  CANDIDATE: "Candidat",
  PROVIDER: "Prestataire",
  CLIENT: "Client",
};

export function RegistrationForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: { roles: [], acceptTerms: false },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(undefined);
    try {
      const result = await registerAccount(values);
      if (result.ok) {
        router.push("/verification-email");
      } else {
        setError(result.message);
      }
    } catch {
      setError("La connexion a été interrompue. Réessaie dans un instant.");
    }
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="grid gap-5"
    >
      <fieldset disabled={isSubmitting} className="grid gap-4">
        <legend className="sr-only">Informations personnelles</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <AuthField
            {...register("firstName")}
            id="first-name"
            label="Prénom"
            autoComplete="given-name"
            maxLength={100}
            error={errors.firstName?.message}
            required
          />
          <AuthField
            {...register("lastName")}
            id="last-name"
            label="Nom"
            autoComplete="family-name"
            maxLength={100}
            error={errors.lastName?.message}
            required
          />
        </div>
        <AuthField
          {...register("email")}
          id="registration-email"
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          maxLength={254}
          error={errors.email?.message}
          required
        />
        <AuthField
          {...register("password")}
          id="new-password"
          label="Mot de passe (8 caractères minimum)"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          required
        />
        <AuthField
          {...register("confirmPassword")}
          id="confirm-password"
          label="Confirmer le mot de passe"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          required
        />
      </fieldset>

      <fieldset
        disabled={isSubmitting}
        className="rounded-lg border border-border px-4 pb-2"
        aria-describedby={errors.roles ? "registration-roles-error" : undefined}
      >
        <legend className="px-1 text-sm font-medium">
          Choisis un ou plusieurs rôles
        </legend>
        <div className="flex flex-wrap gap-x-5">
          {registrationRoles.map((role) => (
            <label
              key={role}
              className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
            >
              <input
                {...register("roles")}
                type="checkbox"
                value={role}
                className="size-4 accent-primary"
              />
              {roleLabels[role]}
            </label>
          ))}
        </div>
        {errors.roles && (
          <p
            id="registration-roles-error"
            className="pb-2 text-sm text-destructive"
          >
            {errors.roles.message}
          </p>
        )}
      </fieldset>

      <div className="grid gap-2 rounded-lg bg-muted/60 p-4">
        <p id="test-terms" className="text-sm text-muted-foreground">
          Conditions du test local. Utilise des données fictives et récupère le
          code dans Mailpit.
        </p>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
          <input
            {...register("acceptTerms")}
            type="checkbox"
            required
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.acceptTerms)}
            aria-describedby={
              errors.acceptTerms ? "test-terms test-terms-error" : "test-terms"
            }
            className="size-4 accent-primary"
          />
          J’accepte les conditions du test local.
        </label>
        {errors.acceptTerms && (
          <p id="test-terms-error" className="text-sm text-destructive">
            {errors.acceptTerms.message}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting} className="min-h-11 w-full">
        {isSubmitting ? "Inscription en cours…" : "Créer mon compte"}
      </Button>
      <Link
        className="min-h-8 self-start text-center font-medium text-primary underline underline-offset-4"
        href="/verification-email"
      >
        J’ai déjà reçu un code
      </Link>
    </form>
  );
}

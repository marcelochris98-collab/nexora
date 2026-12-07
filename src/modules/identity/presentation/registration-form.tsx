"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  BriefcaseBusiness,
  Building2,
  Check,
  Lock,
  Mail,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { registerAccount } from "../application/registration-actions";
import {
  registrationRoles,
  registrationSchema,
  type RegistrationValues,
} from "../schemas/registration";
import { AuthField } from "./auth-field";
import { authInputClassName, authSubmitClassName } from "./auth-form-styles";

const roleCards = {
  CANDIDATE: {
    label: "Candidat",
    description: "Accédez aux offres et développez votre carrière.",
    icon: UserRound,
  },
  PROVIDER: {
    label: "Prestataire",
    description: "Proposez vos services et trouvez des missions.",
    icon: BriefcaseBusiness,
  },
  CLIENT: {
    label: "Client",
    description: "Trouvez les talents et services qu’il vous faut.",
    icon: Building2,
  },
} as const;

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
      className="grid gap-4 [&_label[data-slot=label]]:font-semibold"
    >
      <fieldset disabled={isSubmitting} className="grid gap-4">
        <legend className="sr-only">Informations personnelles</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <AuthField
            {...register("firstName")}
            id="first-name"
            label="Prénom"
            placeholder="Votre prénom"
            startIcon={<UserRound className="size-5" />}
            className={authInputClassName}
            autoComplete="given-name"
            maxLength={100}
            error={errors.firstName?.message}
            required
          />
          <AuthField
            {...register("lastName")}
            id="last-name"
            label="Nom"
            placeholder="Votre nom"
            startIcon={<UserRound className="size-5" />}
            className={authInputClassName}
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
          placeholder="Votre adresse e-mail"
          startIcon={<Mail className="size-5" />}
          className={authInputClassName}
          type="email"
          autoComplete="email"
          maxLength={254}
          error={errors.email?.message}
          required
        />
        <AuthField
          {...register("password")}
          id="new-password"
          label="Mot de passe"
          placeholder="Minimum 8 caractères"
          startIcon={<Lock className="size-5" />}
          className={authInputClassName}
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          required
        />
        <AuthField
          {...register("confirmPassword")}
          id="confirm-password"
          label="Confirmer le mot de passe"
          placeholder="Répétez le mot de passe"
          startIcon={<Lock className="size-5" />}
          className={authInputClassName}
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          required
        />
      </fieldset>

      <fieldset
        disabled={isSubmitting}
        className="@container grid gap-2"
        aria-describedby={errors.roles ? "registration-roles-error" : undefined}
      >
        <legend className="mb-2 text-sm font-semibold">
          Choisissez un ou plusieurs rôles
        </legend>
        <div className="grid gap-2 @min-[25rem]:grid-cols-3 @min-[25rem]:gap-3">
          {registrationRoles.map((role) => {
            const { label, description, icon: Icon } = roleCards[role];
            const labelId = `registration-role-${role}-label`;
            const descriptionId = `registration-role-${role}-description`;
            return (
              <label
                key={role}
                className="relative flex min-h-15 cursor-pointer items-center gap-3 rounded-xl border border-border bg-white py-2.5 pl-3 pr-8 text-sm transition-colors hover:border-primary/60 hover:bg-primary/5 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:cursor-not-allowed @min-[25rem]:min-h-24 @min-[25rem]:flex-col @min-[25rem]:gap-1.5 @min-[25rem]:px-2 @min-[25rem]:text-center"
              >
                <input
                  {...register("roles")}
                  type="checkbox"
                  value={role}
                  aria-labelledby={labelId}
                  aria-describedby={descriptionId}
                  className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                />
                <Check
                  aria-hidden="true"
                  className="absolute right-2 top-2 size-4 rounded-full bg-primary p-0.5 text-primary-foreground opacity-0 peer-checked:opacity-100"
                />
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
                >
                  <Icon className="size-5" />
                </span>
                <span className="grid gap-0.5">
                  <span id={labelId} className="font-semibold">
                    {label}
                  </span>
                  <span
                    id={descriptionId}
                    className="text-xs leading-4 text-muted-foreground"
                  >
                    {description}
                  </span>
                </span>
              </label>
            );
          })}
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

      <div>
        <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium">
          <input
            {...register("acceptTerms")}
            type="checkbox"
            required
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.acceptTerms)}
            aria-describedby={
              errors.acceptTerms ? "test-terms test-terms-error" : "test-terms"
            }
            className="size-4 shrink-0 accent-primary"
          />
          J’accepte les conditions du test local.
        </label>
        <p
          id="test-terms"
          className="pl-[1.625rem] text-xs leading-5 text-muted-foreground"
        >
          Utilisez des données fictives. Le code de vérification est envoyé dans
          Mailpit.
        </p>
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

      <Button
        type="submit"
        disabled={isSubmitting}
        className={authSubmitClassName}
      >
        {isSubmitting ? "Inscription en cours…" : "S’inscrire"}
      </Button>
      <div className="grid justify-items-center gap-1 text-center text-sm">
        <p>
          Vous avez déjà un compte ?{" "}
          <Link
            href="/connexion"
            className="inline-flex min-h-8 items-center font-semibold text-primary underline underline-offset-4"
          >
            Se connecter
          </Link>
        </p>
        <Link
          href="/verification-email"
          className="inline-flex min-h-8 items-center text-muted-foreground underline underline-offset-4 hover:text-primary"
        >
          J’ai déjà reçu un code
        </Link>
      </div>
    </form>
  );
}

"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthFieldProps = ComponentProps<typeof Input> & {
  id: string;
  label: string;
  error?: string;
};

export function AuthField({ id, label, error, ...input }: AuthFieldProps) {
  const errorId = `${id}-error`;
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPassword = input.type === "password";
  const inputType = isPassword
    ? passwordVisible
      ? "text"
      : "password"
    : input.type;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          {...input}
          type={inputType}
          id={id}
          className={`h-11 ${isPassword ? "pr-12" : ""}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setPasswordVisible((visible) => !visible)}
            aria-label={
              passwordVisible
                ? "Masquer le mot de passe"
                : "Afficher le mot de passe"
            }
            aria-pressed={passwordVisible}
            className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
          >
            {passwordVisible ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        ) : null}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

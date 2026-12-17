"use client";

import { useActionState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type FormResult = { error?: string; message?: string };

export function SettingsForm({
  id,
  title,
  submitLabel,
  action,
  children,
}: {
  id?: string;
  title: string;
  submitLabel: string;
  action: (state: FormResult | null, data: FormData) => Promise<FormResult>;
  children: ReactNode;
}) {
  const [result, submit, pending] = useActionState(action, null);
  return (
    <form
      id={id}
      action={submit}
      aria-busy={pending}
      className="grid scroll-mt-20 gap-4 border-t border-border pt-5"
    >
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      <fieldset disabled={pending} className="grid gap-4">
        {children}
      </fieldset>
      {result?.error && (
        <p role="alert" className="text-sm text-destructive">
          {result.error}
        </p>
      )}
      {result?.message && (
        <p role="status" className="text-sm text-primary">
          {result.message}
        </p>
      )}
      <Button
        type="submit"
        disabled={pending}
        className="min-h-11 justify-self-start"
      >
        {pending ? "En cours…" : submitLabel}
      </Button>
    </form>
  );
}

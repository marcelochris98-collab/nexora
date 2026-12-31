"use client";

import { useActionState, useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type State = { message?: string };

export function ModerationDialog({
  label,
  description,
  confirmationLabel = "Confirmer",
  action,
  requiresReason = false,
  showReason = true,
  primary = false,
  children,
}: {
  label: string;
  description: string;
  confirmationLabel?: string;
  action: (previous: State, form: FormData) => Promise<State>;
  requiresReason?: boolean;
  showReason?: boolean;
  primary?: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [state, submit, pending] = useActionState(action, {});

  return (
    <>
      <Button
        type="button"
        variant={primary ? "default" : "outline"}
        className="min-h-11"
        onClick={() => ref.current?.showModal()}
      >
        {label}
      </Button>
      <dialog
        ref={ref}
        aria-labelledby={id}
        aria-describedby={`${id}-description`}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md rounded-xl border bg-white p-5 text-foreground shadow-lg backdrop:bg-foreground/40 sm:p-6"
      >
        <h3 id={id} className="font-heading text-lg font-semibold">
          {label}
        </h3>
        <p
          id={`${id}-description`}
          className="mt-2 text-sm leading-6 text-muted-foreground"
        >
          {description}
        </p>
        <form action={submit} className="mt-5 grid gap-3" aria-busy={pending}>
          {showReason && (
            <>
              <Label htmlFor={`${id}-reason`}>
                {requiresReason
                  ? "Motif obligatoire"
                  : "Note de modération facultative"}
              </Label>
              <textarea
                id={`${id}-reason`}
                name="reason"
                rows={3}
                maxLength={2000}
                required={requiresReason}
                className="rounded-lg border border-input bg-white px-3 py-2 text-sm"
              />
            </>
          )}
          {children}
          {state.message && (
            <p role="alert" className="text-sm text-destructive">
              {state.message}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={pending}
              onClick={() => ref.current?.close()}
            >
              Annuler
            </Button>
            <Button type="submit" className="min-h-11" disabled={pending}>
              {pending ? "Confirmation…" : confirmationLabel}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

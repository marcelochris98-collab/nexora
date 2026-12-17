"use client";

import { useActionState, useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type State = { message?: string };

export function SelectionDialog({
  title,
  description,
  confirmation,
  action,
  children,
  primary = false,
}: {
  title: string;
  description: string;
  confirmation: string;
  action: (state: State, form: FormData) => Promise<State>;
  children: ReactNode;
  primary?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [state, submit, pending] = useActionState(action, {});

  return (
    <>
      <Button
        type="button"
        className={primary ? "min-h-11 hover:bg-primary/90" : "min-h-11"}
        variant={primary ? "default" : "outline"}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {title}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        aria-describedby={`${id}-description`}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border bg-card p-5 text-foreground shadow-lg backdrop:bg-foreground/40 sm:p-6"
      >
        <h3 id={id} className="font-heading text-lg font-bold">
          {title}
        </h3>
        <p
          id={`${id}-description`}
          className="mt-2 text-sm leading-6 wrap-anywhere text-muted-foreground"
        >
          {description}
        </p>
        <form action={submit} aria-busy={pending} className="mt-4 grid gap-4">
          <fieldset disabled={pending} className="grid min-w-0 gap-3">
            {children}
          </fieldset>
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
              onClick={() => dialog.current?.close()}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              className="min-h-11 hover:bg-primary/90"
              disabled={pending}
            >
              {pending ? "Enregistrement…" : confirmation}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

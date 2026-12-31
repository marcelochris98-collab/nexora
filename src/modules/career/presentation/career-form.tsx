"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "cn";

type Result = { error?: string; message?: string };

export function CareerForm({
  action,
  label,
  children,
  compact = false,
  reset = false,
}: {
  action: (state: Result | null, data: FormData) => Promise<Result>;
  label: string;
  children?: ReactNode;
  compact?: boolean;
  reset?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, submit, pending] = useActionState(action, null);
  useEffect(() => {
    if (reset && state?.message) formRef.current?.reset();
  }, [reset, state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => submit(data));
  }

  return (
    <form
      ref={formRef}
      action={submit}
      onSubmit={handleSubmit}
      aria-busy={pending}
      className={cn("grid min-w-0 gap-3", compact && "gap-1")}
    >
      {children && (
        <fieldset
          className={cn("grid min-w-0 gap-4", compact && "gap-1")}
          disabled={pending}
        >
          {children}
        </fieldset>
      )}
      <Button
        type="submit"
        size={compact ? "sm" : "default"}
        variant={compact ? "outline" : "default"}
        disabled={pending}
        className="min-h-11 w-fit max-w-full whitespace-normal"
      >
        {pending ? "En cours…" : label}
      </Button>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state?.message && (
        <p role="status" className="text-sm text-primary">
          {state.message}
        </p>
      )}
    </form>
  );
}

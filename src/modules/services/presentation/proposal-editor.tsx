"use client";

import { ArrowRight } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { proposalDuration } from "../domain/proposal";
import { formatBudget } from "../domain/request";
import {
  proposalSchema,
  type ProposalState,
  type ProposalValues,
} from "../schemas/proposal";

const inputClass =
  "min-h-11 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-invalid:border-destructive";

export function ProposalEditor({
  action,
}: {
  action: (state: ProposalState, form: FormData) => Promise<ProposalState>;
}) {
  const [values, setValues] = useState<ProposalValues>({
    message: "",
    proposed_amount: "",
    estimated_duration_days: "",
  });
  const [review, setReview] = useState<ReturnType<
    typeof proposalSchema.parse
  > | null>(null);
  const [errors, setErrors] = useState<ProposalState["errors"]>();
  const [state, submit, pending] = useActionState(action, {});
  const reviewHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (review) reviewHeading.current?.focus();
  }, [review]);

  function preview() {
    const parsed = proposalSchema.safeParse(values);
    if (parsed.success) {
      setErrors(undefined);
      setReview(parsed.data);
      return;
    }
    const fields: ProposalState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const name = issue.path[0] as keyof ProposalValues;
      fields[name] ??= [issue.message];
    }
    setErrors(fields);
  }

  function field(name: keyof ProposalValues) {
    return {
      name,
      id: `proposal-${name}`,
      value: values[name],
      onChange(
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) {
        const value = event.target.value;
        setValues((current) => ({ ...current, [name]: value }));
        setErrors((current) =>
          current ? { ...current, [name]: undefined } : undefined,
        );
      },
      className: inputClass,
      "aria-invalid": Boolean(errors?.[name]) || undefined,
      "aria-describedby": errors?.[name] ? `proposal-${name}-error` : undefined,
    };
  }

  function errorMessage(name: keyof ProposalValues) {
    const error = errors?.[name]?.[0];
    return (
      error && (
        <p
          id={`proposal-${name}-error`}
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )
    );
  }

  return (
    <form
      action={submit}
      aria-busy={pending}
      className="grid min-w-0 gap-4 rounded-2xl border bg-card p-5 sm:p-6"
    >
      {review ? (
        <>
          <h2
            ref={reviewHeading}
            tabIndex={-1}
            className="font-heading text-xl font-bold"
          >
            Vérifiez votre proposition
          </h2>
          <dl className="grid gap-3 rounded-xl border bg-background p-4 text-sm">
            <div>
              <dt className="font-semibold">Message de présentation</dt>
              <dd className="mt-1 leading-6 wrap-anywhere whitespace-pre-wrap">
                {review.message}
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Montant proposé</dt>
              <dd>
                {formatBudget(review.proposed_amount, review.proposed_amount)}
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Durée estimée</dt>
              <dd>{proposalDuration(review.estimated_duration_days)}</dd>
            </div>
          </dl>
          {Object.entries(values).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <input type="hidden" name="confirmation" value="envoyer" />
          {state.message && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
            >
              {state.message}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              className="min-h-11 hover:bg-primary/90"
              disabled={pending}
            >
              {pending ? "Envoi…" : "Envoyer ma proposition"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={pending}
              onClick={() => {
                setErrors(state.errors);
                setReview(null);
              }}
            >
              Modifier
            </Button>
          </div>
        </>
      ) : (
        <>
          <h2 className="font-heading text-xl font-bold">Votre proposition</h2>
          <div className="grid gap-1.5">
            <label htmlFor="proposal-message" className="text-sm font-semibold">
              Message de présentation <span aria-hidden="true">*</span>
            </label>
            <textarea {...field("message")} rows={6} required />
            {errorMessage("message")}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid content-start gap-1.5">
              <label
                htmlFor="proposal-proposed_amount"
                className="text-sm font-semibold"
              >
                Montant proposé (FCFA)
              </label>
              <input {...field("proposed_amount")} inputMode="numeric" />
              {errorMessage("proposed_amount")}
            </div>
            <div className="grid content-start gap-1.5">
              <label
                htmlFor="proposal-estimated_duration_days"
                className="text-sm font-semibold"
              >
                Durée estimée (jours)
              </label>
              <input
                {...field("estimated_duration_days")}
                inputMode="numeric"
              />
              {errorMessage("estimated_duration_days")}
            </div>
          </div>
          <Button
            type="button"
            className="min-h-11 w-fit hover:bg-primary/90"
            onClick={preview}
          >
            Vérifier ma proposition <ArrowRight aria-hidden="true" />
          </Button>
        </>
      )}
    </form>
  );
}

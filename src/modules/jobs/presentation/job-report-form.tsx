"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ReportState = { message?: string; success?: boolean };

export function JobReportForm({
  action,
}: {
  action: (previous: ReportState, form: FormData) => Promise<ReportState>;
}) {
  const [state, submit, pending] = useActionState(action, {});
  if (state.success)
    return (
      <p role="status" className="mt-3 text-sm font-medium text-primary">
        {state.message}
      </p>
    );

  return (
    <form action={submit} className="mt-4 grid gap-3" aria-busy={pending}>
      <div className="grid gap-2">
        <Label htmlFor="report-reason">Motif</Label>
        <Input
          id="report-reason"
          name="reason"
          required
          maxLength={100}
          className="min-h-11"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="report-description">Précisions facultatives</Label>
        <textarea
          id="report-description"
          name="description"
          rows={3}
          maxLength={2000}
          className="w-full rounded-lg border border-input bg-white p-3 text-sm"
        />
      </div>
      {state.message && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button
        type="submit"
        disabled={pending}
        className="min-h-11 justify-self-start px-4 hover:bg-[#125941]"
      >
        {pending ? "Envoi en cours…" : "Envoyer le signalement"}
      </Button>
    </form>
  );
}

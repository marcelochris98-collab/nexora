"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Field } from "../references";

export type FormField = Omit<Field, "schema" | "options"> & {
  options?: Readonly<Record<string, string>>;
  suggestions?: { id: string; label: string }[];
};

type SaveState = { message?: string; errors?: Record<string, string> };

const selectStyle =
  "min-h-11 w-full rounded-lg border border-input bg-white px-3 text-sm";

export function ReferenceForm({
  action,
  fields,
  values,
  editingMember = false,
  submitLabel = "Enregistrer",
}: {
  action: (previous: SaveState, form: FormData) => Promise<SaveState>;
  fields: FormField[];
  values: Record<string, unknown>;
  editingMember?: boolean;
  submitLabel?: string;
}) {
  const [state, save, pending] = useActionState(action, {});
  const [draft, setDraft] = useState<Record<string, unknown>>({
    ...values,
    verified_at: false,
  });
  return (
    <form action={save} className="grid gap-6" aria-busy={pending}>
      {state.message && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
        >
          {state.message}
        </p>
      )}
      {Array.from(
        new Set([
          "Informations générales",
          "Rattachements",
          "Vérification",
          ...fields.flatMap(({ group }) => (group ? [group] : [])),
        ]),
      ).map((group) => {
        const grouped = fields.filter(
          (field) => (field.group ?? "Informations générales") === group,
        );
        if (!grouped.length) return null;
        return (
          <fieldset
            key={group}
            disabled={pending}
            className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 sm:p-6"
          >
            <legend className="px-2 font-semibold">{group}</legend>
            {grouped.map((field) => {
              const {
                name,
                label,
                kind,
                options,
                required,
                help,
                suggestions,
              } = field;
              const value = String(draft[name] ?? "");
              const update = (next: string | boolean) =>
                setDraft((current) => ({ ...current, [name]: next }));
              const error = state.errors?.[name];
              const id = `jobs-${name}`;
              const attributes = {
                id,
                name,
                required,
                "aria-invalid": Boolean(error),
                "aria-describedby":
                  [help ? `${id}-help` : "", error ? `${id}-error` : ""]
                    .filter(Boolean)
                    .join(" ") || undefined,
              };
              return (
                <div
                  key={name}
                  className={
                    kind === "textarea"
                      ? "grid gap-2 sm:col-span-2"
                      : "grid content-start gap-2"
                  }
                >
                  {kind === "checkbox" ? (
                    <Label className="min-h-11 cursor-pointer" htmlFor={id}>
                      <input
                        {...attributes}
                        type="checkbox"
                        checked={draft[name] === true}
                        onChange={(event) => update(event.target.checked)}
                        className="size-4 accent-primary"
                      />
                      {label}
                    </Label>
                  ) : (
                    <>
                      <Label htmlFor={id}>{label}</Label>
                      {kind === "textarea" ? (
                        <textarea
                          {...attributes}
                          rows={4}
                          className={selectStyle + " py-2"}
                          value={value}
                          onChange={(event) => update(event.target.value)}
                        />
                      ) : kind === "choice" ? (
                        <select
                          {...attributes}
                          className={selectStyle}
                          value={value}
                          onChange={(event) => update(event.target.value)}
                        >
                          <option value="">Choisir</option>
                          {value &&
                            options &&
                            !Object.hasOwn(options, value) && (
                              <option value={value}>{value}</option>
                            )}
                          {Object.entries(options ?? {}).map(
                            ([code, label]) => (
                              <option key={code} value={code}>
                                {label}
                              </option>
                            ),
                          )}
                        </select>
                      ) : (
                        <Input
                          {...attributes}
                          readOnly={editingMember && kind === "reference"}
                          type={
                            kind === "email" ||
                            kind === "url" ||
                            kind === "number" ||
                            kind === "datetime-local"
                              ? kind
                              : "text"
                          }
                          list={suggestions ? `${id}-options` : undefined}
                          value={value}
                          onChange={(event) => update(event.target.value)}
                          className="min-h-11"
                        />
                      )}
                    </>
                  )}
                  {suggestions && (
                    <datalist id={`${id}-options`}>
                      {suggestions.map(({ id, label }) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </datalist>
                  )}
                  {help && (
                    <p
                      id={`${id}-help`}
                      className="text-xs leading-5 text-muted-foreground"
                    >
                      {help}
                    </p>
                  )}
                  {error && (
                    <p id={`${id}-error`} className="text-sm text-destructive">
                      {error}
                    </p>
                  )}
                </div>
              );
            })}
          </fieldset>
        );
      })}
      <Button
        type="submit"
        disabled={pending}
        className="min-h-11 w-full sm:w-fit"
      >
        {pending ? "Enregistrement…" : submitLabel}
      </Button>
    </form>
  );
}

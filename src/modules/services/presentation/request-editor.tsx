"use client";

import { useActionState, useState, type ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatBudget,
  formatDate,
  workModeLabel,
  workModes,
} from "../domain/request";
import type { RequestOption, ServiceRequest } from "../infrastructure/requests";
import type { RequestState, RequestValues } from "../schemas/request";

const control =
  "min-h-11 w-full min-w-0 rounded-lg border border-input bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-invalid:border-destructive";

function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="min-w-0 rounded-xl border bg-card px-4 pb-5 sm:px-6">
      <legend className="px-2 font-heading text-lg font-semibold">
        {title}
      </legend>
      <div className="grid gap-4 pt-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function initialValues(request: ServiceRequest | null): RequestValues {
  return {
    title: request?.title ?? "",
    category_id: request?.category_id ?? "",
    description: request?.description ?? "",
    expected_deliverables: request?.expected_deliverables ?? "",
    budget_min: request?.budget_min?.toString() ?? "",
    budget_max: request?.budget_max?.toString() ?? "",
    location_id: request?.location_id ?? "",
    work_mode: (request?.work_mode === "ONSITE"
      ? "ON_SITE"
      : (request?.work_mode ?? "")) as RequestValues["work_mode"],
    deadline: request?.deadline ?? "",
    beginner_accepted:
      request?.beginner_accepted == null
        ? ""
        : request.beginner_accepted
          ? "yes"
          : "no",
    company_id: request?.company_id ?? "",
  };
}

export function RequestEditor({
  request,
  categories,
  locations,
  companies,
  action,
}: {
  request: ServiceRequest | null;
  categories: RequestOption[];
  locations: RequestOption[];
  companies: RequestOption[];
  action: (state: RequestState, form: FormData) => Promise<RequestState>;
}) {
  const [values, setValues] = useState(() => {
    const initial = initialValues(request);
    if (!companies.some(({ id }) => id === initial.company_id))
      initial.company_id = "";
    return initial;
  });
  const [state, submit, pending] = useActionState(action, {});
  const category = categories.find(({ id }) => id === values.category_id)?.name;
  const location = locations.find(({ id }) => id === values.location_id)?.name;
  const company = companies.find(({ id }) => id === values.company_id)?.name;
  const budget = (value: string) =>
    /^\d{1,14}$/.test(value) ? Number(value) : null;

  function fieldProps<K extends keyof RequestValues>(name: K) {
    return {
      id: name,
      name,
      value: values[name],
      onChange: (
        event: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => setValues({ ...values, [name]: event.currentTarget.value }),
      className: control,
      "aria-invalid": state.errors?.[name] ? true : undefined,
      "aria-describedby": state.errors?.[name] ? `${name}-error` : undefined,
    };
  }

  function field(
    name: keyof RequestValues,
    label: string,
    input: ReactNode,
    wide = false,
  ) {
    const error = state.errors?.[name]?.[0];
    return (
      <div
        className={
          wide
            ? "grid min-w-0 gap-1.5 sm:col-span-2"
            : "grid min-w-0 content-start gap-1.5"
        }
      >
        <label className="text-sm font-semibold" htmlFor={name}>
          {label}
        </label>
        {input}
        {error && (
          <p id={`${name}-error`} className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      action={submit}
      aria-busy={pending}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]"
    >
      <div className="grid min-w-0 gap-6">
        <p className="text-sm text-muted-foreground">
          Les champs marqués d’un astérisque sont obligatoires.
        </p>
        <FormSection title="Votre besoin">
          {field(
            "title",
            "Intitulé de la prestation *",
            <input {...fieldProps("title")} maxLength={250} required />,
            true,
          )}
          {field(
            "category_id",
            "Catégorie professionnelle *",
            <select {...fieldProps("category_id")} required>
              <option value="">Choisissez une catégorie</option>
              {categories.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>,
            true,
          )}
          {field(
            "description",
            "Description détaillée *",
            <textarea {...fieldProps("description")} rows={5} required />,
            true,
          )}
          {field(
            "expected_deliverables",
            "Livrables attendus",
            <textarea {...fieldProps("expected_deliverables")} rows={3} />,
            true,
          )}
        </FormSection>
        <FormSection title="Budget et organisation">
          {field(
            "budget_min",
            "Budget minimum (FCFA)",
            <input {...fieldProps("budget_min")} inputMode="numeric" />,
          )}
          {field(
            "budget_max",
            "Budget maximum (FCFA)",
            <input {...fieldProps("budget_max")} inputMode="numeric" />,
          )}
          {field(
            "location_id",
            "Localisation",
            <select {...fieldProps("location_id")}>
              <option value="">Non renseignée</option>
              {locations.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>,
          )}
          {field(
            "work_mode",
            "Mode de travail *",
            <select {...fieldProps("work_mode")} required>
              <option value="">Choisissez un mode</option>
              {Object.entries(workModes).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>,
          )}
          {field(
            "deadline",
            "Date limite souhaitée",
            <input {...fieldProps("deadline")} type="date" />,
          )}
        </FormSection>
        <FormSection title="Profil recherché">
          {field(
            "beginner_accepted",
            "Acceptez-vous les débutants ?",
            <select {...fieldProps("beginner_accepted")}>
              <option value="">Non précisé</option>
              <option value="yes">Oui</option>
              <option value="no">Non</option>
            </select>,
          )}
          {companies.length ? (
            field(
              "company_id",
              "Entreprise associée",
              <select {...fieldProps("company_id")}>
                <option value="">Aucune entreprise</option>
                {companies.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>,
            )
          ) : (
            <input type="hidden" name="company_id" value="" />
          )}
          {request?.company_id &&
            !companies.some(({ id }) => id === request.company_id) && (
              <p className="text-sm text-muted-foreground sm:col-span-2">
                Votre ancien rattachement à {request.company_name} a expiré.
                L’enregistrement retirera cette entreprise de la demande.
              </p>
            )}
        </FormSection>
      </div>
      <section
        aria-labelledby="request-summary"
        className="min-w-0 rounded-xl border border-primary/20 bg-primary/5 p-5 sm:p-6 lg:sticky lg:top-6"
      >
        <h2 id="request-summary" className="font-heading text-xl font-semibold">
          Récapitulatif
        </h2>
        <div className="mt-4 grid gap-3 rounded-lg border bg-card p-4 text-sm wrap-anywhere">
          <div>
            <p className="text-xs font-medium text-primary">
              {category ?? "Catégorie à choisir"}
            </p>
            <p className="mt-1 font-heading text-base font-semibold">
              {values.title.trim() || "Intitulé à renseigner"}
            </p>
          </div>
          {values.description.trim() && (
            <p className="line-clamp-3 whitespace-pre-line text-muted-foreground">
              {values.description}
            </p>
          )}
          {values.expected_deliverables.trim() && (
            <p className="line-clamp-2 text-muted-foreground">
              {values.expected_deliverables}
            </p>
          )}
          <dl className="grid gap-2 border-t pt-3">
            <div>
              <dt className="font-medium">Budget</dt>
              <dd>
                {formatBudget(
                  budget(values.budget_min),
                  budget(values.budget_max),
                )}
              </dd>
            </div>
            {(location || values.work_mode) && (
              <div>
                <dt className="font-medium">Organisation</dt>
                <dd>
                  {[
                    location,
                    values.work_mode && workModeLabel(values.work_mode),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </dd>
              </div>
            )}
            {values.deadline && (
              <div>
                <dt className="font-medium">Date limite</dt>
                <dd>{formatDate(values.deadline)}</dd>
              </div>
            )}
            {values.beginner_accepted && (
              <div>
                <dt className="font-medium">Débutants</dt>
                <dd>
                  {values.beginner_accepted === "yes"
                    ? "Acceptés"
                    : "Non acceptés"}
                </dd>
              </div>
            )}
            {company && (
              <div>
                <dt className="font-medium">Entreprise</dt>
                <dd>{company}</dd>
              </div>
            )}
          </dl>
        </div>
        <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-muted-foreground">
          <CheckCircle2
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-primary"
          />
          L’équipe Nexora vérifie votre demande avant sa publication.
        </p>
        {state.message && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-destructive/30 bg-card p-3 text-sm text-destructive"
          >
            {state.message}
          </p>
        )}
        <div className="mt-4 grid gap-2">
          <Button
            type="submit"
            name="intent"
            value="submit"
            className="min-h-11"
            disabled={pending}
          >
            {pending ? "Enregistrement…" : "Soumettre ma demande"}
          </Button>
          <Button
            type="submit"
            name="intent"
            value="draft"
            variant="outline"
            className="min-h-11"
            disabled={pending}
          >
            Enregistrer le brouillon
          </Button>
        </div>
      </section>
    </form>
  );
}

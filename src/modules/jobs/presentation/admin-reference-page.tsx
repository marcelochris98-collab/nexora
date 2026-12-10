import {
  ChevronLeft,
  ChevronRight,
  Database,
  Ellipsis,
  Plus,
  Search,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireJobsAdministrator } from "../application/admin-access";
import { saveReference } from "../application/reference-actions";
import {
  jobReferences,
  recordId,
  type Reference,
  type ReferenceKey,
} from "../references";
import { JobsAdminLayout } from "./admin-layout";
import { ReferenceForm, type FormField } from "./reference-form";

type SearchParams = Record<string, string | string[] | undefined>;
type Row = Record<string, unknown>;

const pageSize = 12;
const selectStyle =
  "min-h-11 w-full rounded-lg border border-input bg-white px-3 text-sm";
const headerLabels: Record<string, string> = {
  name: "Nom",
  slug: "Identifiant d’URL",
  country_code: "Code pays",
  type: "Type",
  website_url: "Site officiel",
  verification_status: "Vérification",
  is_active: "Statut",
  authorization_status: "Autorisation",
  channel_type: "Type de canal",
  official_url: "URL officielle",
  acceptance_status: "Candidatures spontanées",
  membership_role: "Rôle",
  company_id: "Entreprise",
  status: "Statut",
};

function valueFor(value: unknown, resource: Reference, column: string) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Actif" : "Inactif";
  const text = String(value);
  return column === resource.status &&
    resource.filterOptions &&
    Object.hasOwn(resource.filterOptions, text)
    ? resource.filterOptions[text]
    : text;
}

export async function AdminReferencePage({
  current,
  searchParams,
}: {
  current: ReferenceKey;
  searchParams: Promise<SearchParams>;
}) {
  const { supabase } = await requireJobsAdministrator({ readOnly: true });
  const resource: Reference = jobReferences[current];
  const base = `/admin/jobs/${current}`;
  const params = await searchParams;
  const search =
    typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const filter =
    typeof params.statut === "string" ? params.statut.trim().slice(0, 30) : "";
  const pageNumber = z.coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .catch(1)
    .parse(params.page ?? 1);
  const offset = (pageNumber - 1) * pageSize;
  const edit = typeof params.modifier === "string" ? params.modifier : null;
  const creating = params.ajouter === "1" && !edit;
  const identifiers = edit?.split(":") ?? [];
  if (
    edit &&
    (!z.array(z.guid()).safeParse(identifiers).success ||
      identifiers.length !== (current === "membres" ? 2 : 1))
  ) {
    notFound();
  }

  const href = (next = pageNumber, extra: Record<string, string> = {}) => {
    const values = new URLSearchParams(extra);
    if (search) values.set("q", search);
    if (filter) values.set("statut", filter);
    if (next > 1) values.set("page", String(next));
    return values.size ? `${base}?${values}` : base;
  };

  const table = supabase.from(jobReferences[current].table);
  let selected: Row | null = null;
  let fields: FormField[] = [];
  let formError = false;
  if (edit) {
    let record = table.select("*");
    if (current === "membres") {
      record = record
        .filter("company_id", "eq", identifiers[0])
        .filter("user_id", "eq", identifiers[1]);
    } else {
      record = record.filter("id", "eq", identifiers[0]);
    }
    const { data, error } = await record.maybeSingle();
    formError = Boolean(error);
    if (!error && !data) notFound();
    selected = data;
  }

  if ((creating || edit) && !formError) {
    const loaded = await Promise.all(
      resource.fields.map(
        async ({
          name,
          label,
          kind,
          options,
          table,
          group,
          required,
          help,
        }) => {
          const field: FormField = {
            name,
            label,
            kind,
            options,
            table,
            group,
            required,
            help,
          };
          if (!table) return { field, failed: false };
          const referenceHelp =
            "Choisissez une suggestion ou saisissez l’identifiant de la fiche.";
          if (table === "profiles") {
            const { data, error } = await supabase
              .from("profiles")
              .select("id,first_name,last_name")
              .order("last_name")
              .limit(100);
            return {
              failed: Boolean(error),
              field: {
                ...field,
                help: referenceHelp,
                suggestions: data?.map(({ id, first_name, last_name }) => ({
                  id,
                  label: `${first_name} ${last_name}`,
                })),
              },
            };
          }
          const { data, error } = await supabase
            .from(table)
            .select("id,name")
            .order("name")
            .limit(100);
          return {
            failed: Boolean(error),
            field: {
              ...field,
              help: referenceHelp,
              suggestions: data?.map(({ id, name }) => ({ id, label: name })),
            },
          };
        },
      ),
    );
    formError = loaded.some((item) => item.failed);
    fields = loaded.map((item) => item.field);
  }

  let query = table.select("*", { count: "exact" }).order(resource.name);
  query =
    current === "membres"
      ? query.order("company_id").order("user_id")
      : query.order("id");
  if (search)
    query = query.ilike(
      resource.name,
      `%${search.replace(/[\\%_]/g, "\\$&")}%`,
    );
  if (filter) {
    if (resource.status === "is_active") {
      if (filter === "active" || filter === "inactive")
        query = query.filter("is_active", "eq", filter === "active");
    } else {
      query = query.filter(resource.status, "eq", filter);
    }
  }
  const { data, count, error } = await query.range(
    offset,
    offset + pageSize - 1,
  );
  const rows: Row[] = data ?? [];
  const total = count ?? 0;
  const companyIds = Array.from(
    new Set(
      rows.flatMap((row) =>
        typeof row.company_id === "string" ? [row.company_id] : [],
      ),
    ),
  );
  const { data: companies } = companyIds.length
    ? await supabase.from("companies").select("id,name").in("id", companyIds)
    : { data: [] };
  const companyNames = new Map(companies?.map(({ id, name }) => [id, name]));

  return (
    <JobsAdminLayout current={current}>
      <PageHeader
        title={resource.title}
        description={resource.description}
        actions={
          <Link
            href={href(pageNumber, { ajouter: "1" }) + "#fiche"}
            className={buttonVariants({ className: "min-h-11" })}
          >
            <Plus aria-hidden="true" /> Ajouter {resource.singular}
          </Link>
        }
      />
      {params.saved === "1" && (
        <p
          role="status"
          className="mt-5 rounded-lg border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-primary"
        >
          Fiche enregistrée.
        </p>
      )}
      {(creating || edit) && (
        <section
          id="fiche"
          aria-labelledby="jobs-editor"
          className="my-6 scroll-mt-4 rounded-xl border bg-card p-4 sm:p-6"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 id="jobs-editor" className="font-heading text-xl font-semibold">
              {edit ? "Modifier la fiche" : `Ajouter ${resource.singular}`}
            </h2>
            <Link
              href={href()}
              className="text-sm text-primary underline underline-offset-4"
            >
              Fermer le formulaire
            </Link>
          </div>
          {selected?.verified_at ? (
            <p className="mb-4 text-sm text-primary">
              Vérifié le{" "}
              {new Intl.DateTimeFormat("fr-CM", {
                dateStyle: "long",
                timeZone: "Africa/Douala",
              }).format(new Date(String(selected.verified_at)))}
            </p>
          ) : null}
          {formError ? (
            <ErrorState
              title="Formulaire indisponible"
              description="Rechargez la page pour récupérer les informations de la fiche."
            />
          ) : (
            <ReferenceForm
              key={edit ?? "new"}
              action={saveReference.bind(null, current, edit)}
              fields={fields}
              values={selected ?? { is_active: true }}
              editingMember={current === "membres" && Boolean(edit)}
            />
          )}
        </section>
      )}
      <form
        action={base}
        method="get"
        className="mt-6 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,0.65fr)_auto] sm:items-end"
      >
        <div className="grid gap-2">
          <Label htmlFor="jobs-q">Recherche</Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
            />
            <Input
              id="jobs-q"
              name="q"
              type="search"
              defaultValue={search}
              className="min-h-11 pl-9"
            />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="jobs-statut">{resource.filterLabel}</Label>
          {resource.filterOptions ? (
            <select
              id="jobs-statut"
              name="statut"
              defaultValue={filter}
              className={selectStyle}
            >
              <option value="">Tous</option>
              {Object.entries(resource.filterOptions).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          ) : (
            <Input
              id="jobs-statut"
              name="statut"
              defaultValue={filter}
              className="min-h-11"
            />
          )}
        </div>
        <button
          type="submit"
          className={buttonVariants({
            variant: "outline",
            className: "min-h-11",
          })}
        >
          Filtrer
        </button>
        {(search || filter) && (
          <Link
            href={base}
            className="text-sm text-primary underline underline-offset-4"
          >
            Effacer les filtres
          </Link>
        )}
      </form>
      <section
        aria-label={`Liste des ${resource.title.toLowerCase()}`}
        className="mt-5"
      >
        {error ? (
          <ErrorState
            title="Liste indisponible"
            description="Rechargez la page pour réessayer."
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Aucun résultat"
            description={
              search || filter
                ? "Modifiez vos filtres pour élargir la recherche."
                : "Les fiches ajoutées apparaîtront dans cette liste."
            }
            icon={<Database className="size-5" />}
            action={
              pageNumber > 1 ? (
                <Link href={href(1)} className="text-primary underline">
                  Revenir à la première page
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="rounded-xl border bg-card">
            <table className="w-full table-fixed text-left text-sm">
              <caption className="sr-only">{resource.title}</caption>
              <thead className="border-b bg-muted/40 text-muted-foreground">
                <tr>
                  {resource.columns.map((column, index) => (
                    <th
                      key={column}
                      scope="col"
                      className={`px-3 py-3 sm:px-4 ${index === 1 ? "hidden sm:table-cell" : ""}`}
                    >
                      {headerLabels[column]}
                    </th>
                  ))}
                  <th scope="col" className="w-12 px-2 sm:w-20">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const id = recordId(row);
                  const company = companyNames.get(String(row.company_id));
                  return (
                    <tr key={id} className="border-b align-top last:border-0">
                      {resource.columns.map((column, index) => (
                        <td
                          key={column}
                          className={`px-3 py-3 break-words sm:px-4 ${index === 1 ? "hidden sm:table-cell" : ""}`}
                        >
                          {column === resource.status ? (
                            <span
                              className={`inline-block max-w-full rounded-lg px-2 py-1 text-xs font-medium ${[true, "CONFIRMED", "ACCEPTED", "ACTIVE"].includes(row[column] as string | boolean) ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
                            >
                              {valueFor(row[column], resource, column)}
                            </span>
                          ) : column === "company_id" ? (
                            (company ?? valueFor(row[column], resource, column))
                          ) : (
                            <>
                              <span
                                className={
                                  index === 0
                                    ? "font-semibold"
                                    : "text-muted-foreground"
                                }
                              >
                                {valueFor(row[column], resource, column)}
                              </span>
                              {index === 0 && company && (
                                <span className="mt-1 block text-xs text-muted-foreground">
                                  {company}
                                </span>
                              )}
                            </>
                          )}
                          {column === resource.status && row.verified_at ? (
                            <span className="mt-1 block text-xs text-muted-foreground">
                              Vérifié
                            </span>
                          ) : null}
                        </td>
                      ))}
                      <td className="px-2 py-2 text-right">
                        <details className="relative inline-block text-left">
                          <summary
                            className="grid size-9 cursor-pointer list-none place-items-center rounded-md text-primary hover:bg-primary/10"
                            aria-label={`Actions pour ${valueFor(row[resource.name], resource, resource.name)}`}
                          >
                            <Ellipsis aria-hidden="true" className="size-5" />
                          </summary>
                          <div className="absolute right-0 z-10 min-w-28 rounded-lg border bg-white p-1 shadow-md">
                            <Link
                              href={
                                href(pageNumber, { modifier: id }) + "#fiche"
                              }
                              className="block rounded px-3 py-2 font-medium text-primary hover:bg-muted"
                            >
                              Modifier
                            </Link>
                          </div>
                        </details>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
              <p>
                {offset + 1}–{offset + rows.length} sur {total}
              </p>
              <nav aria-label="Pagination" className="flex items-center gap-2">
                {pageNumber > 1 && (
                  <Link
                    href={href(pageNumber - 1)}
                    aria-label="Page précédente"
                    className={buttonVariants({
                      variant: "outline",
                      size: "icon-lg",
                    })}
                  >
                    <ChevronLeft aria-hidden="true" />
                  </Link>
                )}
                {offset + pageSize < total && (
                  <Link
                    href={href(pageNumber + 1)}
                    aria-label="Page suivante"
                    className={buttonVariants({
                      variant: "outline",
                      size: "icon-lg",
                    })}
                  >
                    <ChevronRight aria-hidden="true" />
                  </Link>
                )}
              </nav>
            </div>
          </div>
        )}
      </section>
    </JobsAdminLayout>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminLayout } from "@/components/layout/admin-layout";
import { buttonVariants } from "@/components/ui/button";
import { requireMfaAdministrator } from "@/modules/identity/application/admin-access";
import { ProspectForm } from "./prospect-form";
import { stages, prospectPath } from "./prospects";

const fmt = new Intl.DateTimeFormat("fr-CM", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Douala",
});
function date(value: string) {
  return fmt.format(new Date(value));
}
const card =
  "grid min-w-0 gap-4 rounded-xl border bg-card p-4 wrap-anywhere sm:p-6";
const label = (stage: string) => stages[stage as keyof typeof stages];
export async function Prospects({
  searchParams,
}: Pick<PageProps<"/admin/prospects">, "searchParams">) {
  const { supabase } = await requireMfaAdministrator({ readOnly: true });
  const query = await searchParams;
  const id = query.id;
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .catch(1)
    .parse(query.page);
  const start = (page - 1) * 20;
  const stage =
    typeof query.stage === "string" && Object.hasOwn(stages, query.stage)
      ? query.stage
      : "";
  const due = query.due === "1";
  const href = (n: number) =>
    prospectPath +
    "?" +
    new URLSearchParams({
      ...(id ? { id: String(id) } : { stage, due: due ? "1" : "0" }),
      page: String(n),
    });
  const pager = (more: boolean) => (
    <nav
      aria-label="Pagination"
      className="flex justify-between text-sm font-semibold text-primary"
    >
      {page > 1 && <Link href={href(page - 1)}>Précédent</Link>}
      {more && <Link href={href(page + 1)}>Suivant</Link>}
    </nav>
  );
  let content;
  if (query.new === "1") {
    const [companies, categories] = await Promise.all([
      supabase.from("companies").select("id,name").order("name"),
      supabase
        .from("categories")
        .select("id,name")
        .eq("is_active", true)
        .order("name"),
    ]);
    if (companies.error || categories.error)
      throw new Error("Référentiels indisponibles");
    content = (
      <section className={card}>
        <h2 className="font-heading text-xl font-bold">Nouveau prospect</h2>
        <p>Renseignez au moins une entreprise, un nom ou une coordonnée.</p>
        <ProspectForm companies={companies.data} categories={categories.data} />
      </section>
    );
  } else if (id) {
    if (typeof id !== "string" || !z.guid().safeParse(id).success) notFound();
    const [detail, history] = await Promise.all([
      supabase
        .from("commercial_prospects")
        .select(
          "id,contact_name,contact_phone,contact_email,companies(name),categories(name),stage,consent_at,next_followup_at",
        )
        .eq("id", id)
        .maybeSingle(),
      supabase
        .from("prospect_activities")
        .select(
          "id,activity_type,notes,outcome,created_at,profiles(first_name,last_name)",
        )
        .eq("prospect_id", id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(start, start + 20),
    ]);
    if (detail.error || history.error) throw new Error("Fiche indisponible");
    const p = detail.data;
    if (!p) notFound();
    content = (
      <>
        {query.saved === "1" && (
          <p role="status" className="font-semibold text-primary">
            Suivi enregistré.
          </p>
        )}
        <section className={card}>
          <h2 className="font-heading text-xl font-bold">
            {p.contact_name ||
              p.companies?.name ||
              p.contact_email ||
              p.contact_phone}
          </h2>
          <p>
            {[
              p.companies?.name,
              p.categories?.name,
              p.contact_email,
              p.contact_phone,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p>
            {label(p.stage)} ·{" "}
            {p.consent_at
              ? "Accord du " + date(p.consent_at)
              : "Aucun accord enregistré"}
          </p>
          <h3 className="font-semibold">Ajouter une activité</h3>
          <ProspectForm
            key={id + p.stage + history.data[0]?.id}
            prospect={p}
            companies={[]}
            categories={[]}
          />
        </section>
        <section className={card} aria-label="Historique">
          <h2 className="font-heading text-xl font-bold">Historique</h2>
          {history.data.slice(0, 20).map((a) => (
            <article key={a.id} className="grid gap-1 border-t pt-3">
              <h3 className="font-semibold">{a.activity_type}</h3>
              <p className="text-sm text-muted-foreground">
                {date(a.created_at)} · {a.profiles?.first_name}{" "}
                {a.profiles?.last_name}
              </p>
              <p className="whitespace-pre-wrap">{a.notes}</p>
              {a.outcome && <p>Résultat : {a.outcome}</p>}
            </article>
          ))}
          {pager(history.data.length > 20)}
        </section>
      </>
    );
  } else {
    let list = supabase
      .from("commercial_prospects")
      .select(
        "id,contact_name,contact_email,contact_phone,companies(name),stage,next_followup_at",
      )
      .order("next_followup_at", { nullsFirst: false })
      .order("created_at", { ascending: false })
      .order("id");
    if (stage) list = list.eq("stage", stage);
    if (due) list = list.lte("next_followup_at", new Date().toISOString());
    const { data, error } = await list.range(start, start + 20);
    if (error) throw new Error("Liste indisponible");
    content = (
      <section className={card}>
        <form
          className="flex flex-wrap items-center gap-4 text-sm"
          action={prospectPath}
        >
          <select
            aria-label="Étape"
            name="stage"
            className="min-h-11 rounded-lg border bg-background px-3"
            defaultValue={stage}
          >
            <option value="">Toutes les étapes</option>
            {Object.entries(stages).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2">
            <input name="due" type="checkbox" value="1" defaultChecked={due} />
            Relances échues
          </label>
          <button className={buttonVariants({ variant: "outline" })}>
            Filtrer
          </button>
        </form>
        {!data.length && <p>Aucun prospect à afficher.</p>}
        {data.slice(0, 20).map((p) => (
          <Link
            key={p.id}
            href={prospectPath + "?id=" + p.id}
            className="grid gap-2 border-t py-3 hover:text-primary sm:grid-cols-3"
          >
            <strong>
              {p.contact_name ||
                p.companies?.name ||
                p.contact_email ||
                p.contact_phone}
            </strong>
            <span>{label(p.stage)}</span>
            <span className="text-sm">
              {p.next_followup_at ? date(p.next_followup_at) : "Aucune relance"}
            </span>
          </Link>
        ))}
        {pager(data.length > 20)}
      </section>
    );
  }
  return (
    <AdminLayout current="prospects">
      <div className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-bold">
            Prospection commerciale
          </h1>
          {id || query.new === "1" ? (
            <Link className="font-semibold text-primary" href={prospectPath}>
              Tous les prospects
            </Link>
          ) : (
            <Link className={buttonVariants()} href={prospectPath + "?new=1"}>
              Nouveau prospect
            </Link>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Suivi privé · Heures de Douala · Relances manuelles
        </p>
        {content}
      </div>
    </AdminLayout>
  );
}

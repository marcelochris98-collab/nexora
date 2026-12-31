import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminLayout } from "@/components/layout/admin-layout";
import { requireMfaAdministrator } from "@/modules/identity/application/admin-access";
import { CommissionForm } from "./commission-form";
import { states, commissionPath, localDate, money } from "./commissions";

const panel = "grid gap-3 rounded-xl border bg-card p-4 wrap-anywhere sm:p-6";
export async function Commissions({
  searchParams,
}: Pick<PageProps<"/admin/commissions">, "searchParams">) {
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
  const offset = (page - 1) * 20;
  const status =
    typeof query.status === "string" && Object.hasOwn(states, query.status)
      ? query.status
      : "";
  const url = (n: number) =>
    commissionPath +
    "?" +
    new URLSearchParams({
      page: String(n),
      ...(id ? { id: String(id) } : { status }),
    });
  const pagination = (more: boolean) => (
    <nav
      aria-label="Pagination"
      className="flex gap-4 font-semibold text-primary"
    >
      {page > 1 && <Link href={url(page - 1)}>Précédent</Link>}
      {more && <Link href={url(page + 1)}>Suivant</Link>}
    </nav>
  );
  let content;
  if (id) {
    if (typeof id !== "string" || !z.guid().safeParse(id).success) notFound();
    const { data: c, error } = await supabase
      .from("admin_commissions")
      .select("*")
      .eq("assignment_id", id)
      .maybeSingle();
    if (error) throw new Error("Commission indisponible");
    if (!c) notFound();
    const history = c.commission_id
      ? await supabase
          .from("payment_records")
          .select("amount,payment_method,external_reference,paid_at,created_at")
          .eq("commission_id", c.commission_id)
          .eq("status", "PAID")
          .order("paid_at", { ascending: false })
          .order("created_at", { ascending: false })
          .range(offset, offset + 20)
      : { data: [], error: null };
    if (history.error) throw new Error("Historique indisponible");
    const balance = (c.commission_amount ?? 0) - (c.received ?? 0);
    content = (
      <>
        <Link className="font-semibold text-primary" href={commissionPath}>
          Toutes les missions
        </Link>
        <section className={panel}>
          <h2 className="font-heading text-xl font-semibold">{c.title}</h2>
          <p>
            Accord du {localDate(c.agreed_at)} · {c.terms_version}
          </p>
          <p>
            Payeur : {c.payer_name} ({c.payer})
          </p>
          <p className="text-lg font-semibold">
            {money(c.base_amount)} × {c.commission_rate} % ={" "}
            {money(c.commission_amount ?? 0)}
          </p>
          {c.status && (
            <>
              <p>
                {states[c.status]}
                {c.due_at && " · Échéance le " + localDate(c.due_at)}
              </p>
              <p>
                Reçu : {money(c.received ?? 0)} · Solde : {money(balance)}
              </p>
            </>
          )}
          <Link
            href={"/admin/services/missions/" + id}
            className="text-primary underline"
          >
            Voir la mission
          </Link>
        </section>
        {balance > 0 && c.status !== "CANCELLED" && page === 1 && (
          <CommissionForm
            key={id + ":" + balance + ":" + c.commission_id}
            assignment={id}
            commission={c.commission_id}
            operation={crypto.randomUUID()}
            balance={balance}
          />
        )}
        {c.commission_id && (
          <section aria-label="Historique des règlements" className={panel}>
            <h2 className="font-heading text-lg font-semibold">
              Historique des règlements
            </h2>
            {!history.data.length && <p>Aucun règlement enregistré.</p>}
            {history.data.slice(0, 20).map((p, index) => (
              <article className="border-t pt-3" key={index}>
                <strong>
                  {money(p.amount)} · {p.payment_method}
                </strong>
                <p>
                  {p.paid_at && localDate(p.paid_at)} ·{" "}
                  {p.external_reference || "Sans référence externe"}
                </p>
              </article>
            ))}
            {pagination(history.data.length > 20)}
          </section>
        )}
      </>
    );
  } else {
    let list = supabase
      .from("admin_commissions")
      .select(
        "assignment_id,title,commission_amount,status,received,payer_name",
      )
      .order("assigned_at", { ascending: false })
      .order("assignment_id");
    if (status) list = list.eq("status", status);
    const { data, error } = await list.range(offset, offset + 20);
    if (error) throw new Error("Liste indisponible");
    content = (
      <section className={panel}>
        <form action={commissionPath} className="flex flex-wrap gap-3">
          <select
            aria-label="État de la commission"
            name="status"
            defaultValue={status}
            className="min-h-11 rounded-lg border bg-background px-3"
          >
            <option value="">Tous les états</option>
            {Object.entries(states).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
          <button className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground">
            Filtrer
          </button>
        </form>
        {!data.length && <p>Aucune mission à afficher.</p>}
        {data.slice(0, 20).map((c) => (
          <Link
            key={c.assignment_id}
            href={commissionPath + "?id=" + c.assignment_id}
            className="grid gap-2 border-t py-3 hover:text-primary sm:grid-cols-3"
          >
            <strong>{c.title}</strong>
            <span>
              {c.payer_name} · {money(c.commission_amount ?? 0)}
            </span>
            <span>
              {c.status
                ? states[c.status]
                : c.commission_amount
                  ? "À créer"
                  : "Sans montant à régler"}
            </span>
          </Link>
        ))}
        {pagination(data.length > 20)}
      </section>
    );
  }
  return (
    <AdminLayout current="commissions">
      <div className="grid min-w-0 gap-5">
        <h1 className="font-heading text-2xl font-bold">
          Commissions et règlements
        </h1>
        <p className="text-sm text-muted-foreground">
          Suivi manuel · Heures de Douala · Aucun transfert de fonds
        </p>
        {content}
      </div>
    </AdminLayout>
  );
}

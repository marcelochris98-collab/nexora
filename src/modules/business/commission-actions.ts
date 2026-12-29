"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMfaAdministrator } from "@/modules/identity/application/admin-access";
import { commissionPath } from "./commissions";
const payment = z.object({
  commission: z.guid(),
  operation: z.guid(),
  amount: z.string().regex(/^[1-9][0-9]{0,13}$/),
  method: z.string().trim().min(1).max(30),
  reference: z.string().trim().max(100),
});
export async function saveCommission(
  assignment: string,
  _previous: string,
  form: FormData,
) {
  const { supabase } = await requireMfaAdministrator();
  const when = z.iso
    .datetime({ local: true, precision: -1 })
    .safeParse(form.get("when"));
  if (
    !z.guid().safeParse(assignment).success ||
    !when.success ||
    when.data.endsWith("Z")
  )
    return "Vérifiez la date et la mission.";
  const timestamp = when.data + ":00+01:00";
  if (form.has("commission")) {
    const input = payment.safeParse(Object.fromEntries(form));
    if (!input.success)
      return "Vérifiez le montant entier, le moyen de règlement et la référence.";
    const { commission, operation, amount, method, reference } = input.data;
    const { error } = await supabase.rpc("record_commission_payment", {
      p_commission: commission,
      p_operation: operation,
      p_amount: Number(amount),
      p_method: method,
      p_paid: timestamp,
      ...(reference ? { p_reference: reference } : {}),
    });
    if (error)
      return error.code === "23505"
        ? "Référence ou opération déjà utilisée."
        : error.code === "23514"
          ? "Solde insuffisant ou commission clôturée."
          : "Vérifiez le règlement et sa date. Aucun paiement futur n’est accepté.";
  } else {
    const { error } = await supabase.rpc("open_commission", {
      p_assignment: assignment,
      p_due: timestamp,
    });
    if (error)
      return error.code === "23505"
        ? "Cette commission existe déjà. Rechargez la page."
        : "Vérifiez l’accord et la date d’échéance.";
  }
  revalidatePath(commissionPath);
  redirect(commissionPath + "?id=" + assignment);
}

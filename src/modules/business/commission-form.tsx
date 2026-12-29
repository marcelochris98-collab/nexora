"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { saveCommission } from "./commission-actions";
export function CommissionForm({
  assignment,
  commission,
  operation,
  balance,
}: {
  assignment: string;
  commission: string | null;
  operation: string;
  balance: number;
}) {
  const [error, action, pending] = useActionState(
    saveCommission.bind(null, assignment),
    "",
  );
  return (
    <form
      action={action}
      className="grid gap-4 rounded-xl border bg-card p-4 text-sm sm:grid-cols-2 sm:p-6 [&_input]:min-h-11 [&_input]:w-full [&_input]:min-w-0 [&_input]:rounded-lg [&_input]:border [&_input]:bg-background [&_input]:px-3 [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2"
    >
      <h2 className="font-heading text-lg font-semibold sm:col-span-2">
        {commission ? "Consigner un règlement externe" : "Créer la commission"}
      </h2>
      {commission && (
        <>
          <input type="hidden" name="commission" value={commission} />
          <input type="hidden" name="operation" value={operation} />
          <label>
            Montant reçu (XAF)
            <input
              name="amount"
              required
              type="number"
              min="1"
              max={balance}
              step="1"
            />
          </label>
          <label>
            Moyen de règlement
            <input name="method" required maxLength={30} />
          </label>
          <label>
            Référence externe facultative
            <input name="reference" maxLength={100} />
          </label>
        </>
      )}
      <label>
        {commission ? "Date du règlement" : "Échéance"} (Douala)
        <input name="when" type="datetime-local" required />
      </label>
      {error && (
        <p className="text-destructive sm:col-span-2" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="min-h-11 self-end">
        {commission ? "Enregistrer le règlement" : "Créer la commission"}
      </Button>
    </form>
  );
}

import { Award } from "lucide-react";
import { decideReference } from "../application/reference-actions";
import { referenceStatuses, type ReferenceStatus } from "../domain/passport";
import type { requireSession } from "@/modules/identity/application/session";
import { CareerForm } from "./career-form";

type Supabase = Awaited<ReturnType<typeof requireSession>>["supabase"];

export async function AdminReference({
  supabase,
  assignmentId,
  missionId,
}: {
  supabase: Supabase;
  assignmentId: string;
  missionId: string;
}) {
  const result = await supabase.rpc("read_own_reference", {
    p_assignment_id: assignmentId,
  });
  if (result.error) return null;
  const reference = result.data?.[0];
  if (!reference) return null;

  return (
    <section
      aria-labelledby="reference-titre"
      className="grid gap-3 rounded-xl border bg-card p-5 sm:p-6"
    >
      <h2
        id="reference-titre"
        className="flex items-center gap-2 font-heading text-lg font-semibold"
      >
        <Award aria-hidden="true" className="size-5 text-primary" />
        Référence professionnelle
      </h2>
      <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">
        « {reference.content} »
      </p>
      <span className="w-fit rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
        {referenceStatuses[reference.status as ReferenceStatus] ??
          reference.status}
      </span>
      {reference.status === "PENDING" && (
        <div className="flex flex-wrap gap-2">
          <CareerForm
            action={decideReference.bind(
              null,
              reference.id,
              "CONFIRM",
              missionId,
            )}
            label="Confirmer la référence"
          />
        </div>
      )}
      {reference.status === "CONFIRMED" && (
        <CareerForm
          action={decideReference.bind(null, reference.id, "REVOKE", missionId)}
          label="Révoquer la référence"
        />
      )}
    </section>
  );
}

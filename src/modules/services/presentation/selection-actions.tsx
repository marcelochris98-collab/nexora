import { ModerationDialog } from "@/components/shared/moderation-dialog";
import {
  assignMission,
  decideProposal,
  recordAgreement,
} from "../application/selection-actions";
import { formatDate } from "../domain/request";
import type { AdminServiceProposal } from "../infrastructure/admin-selection";
import { filterControl } from "./request-list";
import { SelectionDialog } from "./selection-dialog";

function PartySelect({ name, label }: { name: string; label: string }) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold">
      {label}
      <select name={name} className={filterControl} defaultValue="" required>
        <option value="">Choisir la partie</option>
        <option value="CLIENT">Client</option>
        <option value="PROVIDER">Prestataire</option>
      </select>
    </label>
  );
}

export function SelectionActions({
  proposal,
}: {
  proposal: AdminServiceProposal;
}) {
  const candidate = [proposal.request_id, proposal.id] as const;
  const hasAgreement =
    proposal.agreement_id && proposal.signatory && proposal.payer;
  return (
    <div className="flex flex-wrap gap-2">
      {proposal.status === "PENDING" ? (
        <ModerationDialog
          label="Présélectionner"
          confirmationLabel="Confirmer la présélection"
          showReason={false}
          description={`Ajoutez ${proposal.provider_name} à la présélection de cette demande.`}
          action={decideProposal.bind(null, ...candidate, "SHORTLIST")}
        />
      ) : (
        <ModerationDialog
          label="Retirer de la présélection"
          confirmationLabel="Confirmer le retrait"
          showReason={false}
          description="La proposition repassera en attente."
          action={decideProposal.bind(null, ...candidate, "REMOVE")}
        />
      )}
      <ModerationDialog
        label="Rejeter la proposition"
        confirmationLabel="Confirmer le rejet"
        requiresReason
        description={`Consignez le motif du rejet de la proposition de ${proposal.provider_name}.`}
        action={decideProposal.bind(null, ...candidate, "REJECT")}
      />
      {!proposal.agreement_id && (
        <SelectionDialog
          title="Consigner un accord"
          confirmation="Enregistrer l’accord"
          description={`Relevez les conditions de l’accord effectif pour « ${proposal.request_title} » et ${proposal.provider_name}.`}
          action={recordAgreement.bind(null, ...candidate)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <PartySelect name="signatory" label="Signataire" />
            <PartySelect name="payer" label="Payeur de la commission" />
            <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
              Date de l’accord
              <input
                name="signed_date"
                type="date"
                required
                className={filterControl}
              />
            </label>
            <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
              Heure de l’accord (Douala)
              <input
                name="signed_time"
                type="time"
                required
                className={filterControl}
              />
            </label>
          </div>
          <label className="grid gap-1.5 text-sm font-semibold">
            Taux convenu (%)
            <input
              name="rate"
              inputMode="decimal"
              maxLength={6}
              required
              className={filterControl}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">
            Version des conditions
            <input
              name="version"
              maxLength={30}
              required
              className={filterControl}
            />
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
            Preuve de l’accord (facultative)
            <input
              name="evidence"
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              className={filterControl}
            />
            <span className="text-xs font-normal text-muted-foreground">
              PDF, JPEG, PNG · 750 Kio maximum
            </span>
          </label>
          <label className="flex min-h-11 items-start gap-2 text-sm leading-6">
            <input
              name="verified"
              type="checkbox"
              required
              className="mt-1.5 size-4 shrink-0 accent-primary"
            />
            J’ai vérifié que le signataire a effectivement accepté ces
            conditions.
          </label>
        </SelectionDialog>
      )}
      {hasAgreement && proposal.agreement_id && (
        <SelectionDialog
          title="Attribuer la mission"
          confirmation="Confirmer l’attribution"
          primary
          description={`Mission « ${proposal.request_title} » · Prestataire ${proposal.provider_name}`}
          action={assignMission.bind(null, ...candidate, proposal.agreement_id)}
        >
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm leading-6">
            <p className="font-semibold">Accord commercial enregistré</p>
            <p>
              {proposal.terms_version} · {proposal.commission_rate} % · Payeur{" "}
              {proposal.payer}
            </p>
            {proposal.agreed_at && (
              <p>
                {formatDate(proposal.agreed_at)} · Signataire{" "}
                {proposal.signatory}
              </p>
            )}
          </div>
          <label className="grid gap-1.5 text-sm font-semibold">
            Montant convenu (FCFA)
            <input
              name="amount"
              required
              inputMode="numeric"
              maxLength={14}
              className={filterControl}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
              Début prévu (facultatif)
              <input
                name="planned_start"
                type="date"
                className={filterControl}
              />
            </label>
            <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
              Fin prévue (facultative)
              <input name="planned_end" type="date" className={filterControl} />
            </label>
          </div>
          <p className="text-sm text-muted-foreground">
            La mission quittera le catalogue. Les autres propositions en attente
            ou présélectionnées seront rejetées.
          </p>
        </SelectionDialog>
      )}
    </div>
  );
}

"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { recordActivity } from "./actions";
import { stages } from "./prospects";

type Option = { id: string; name: string };
export function ProspectForm({
  prospect,
  companies,
  categories,
}: {
  prospect?: { id: string; stage: string; next_followup_at: string | null };
  companies: Option[];
  categories: Option[];
}) {
  const [error, action, pending] = useActionState(recordActivity, "");
  const next = prospect?.next_followup_at;
  return (
    <form
      action={action}
      className="grid gap-4 text-sm sm:grid-cols-2 [&_label]:grid [&_label]:min-w-0 [&_label]:gap-1.5 [&_label]:font-medium [&_:is(input,select,textarea)]:min-h-11 [&_:is(input,select,textarea)]:w-full [&_:is(input,select,textarea)]:min-w-0 [&_:is(input,select,textarea)]:rounded-lg [&_:is(input,select,textarea)]:border [&_:is(input,select,textarea)]:bg-background [&_:is(input,select,textarea)]:p-2"
    >
      {prospect ? (
        <>
          <input type="hidden" name="id" value={prospect.id} />
          <input type="hidden" name="previous" value={prospect.stage} />
        </>
      ) : (
        <>
          <label>
            Interlocuteur
            <input name="contact" maxLength={200} />
          </label>
          <label>
            Entreprise
            <select name="company">
              <option value="">Sans entreprise liée</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            E-mail
            <input type="email" name="email" maxLength={254} />
          </label>
          <label>
            Téléphone
            <input type="tel" name="phone" maxLength={20} />
          </label>
          <label>
            Catégorie
            <select name="category">
              <option value="">Non précisée</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label>
        Étape
        <select name="stage" defaultValue={prospect?.stage}>
          {Object.entries(stages).map(([key, name]) => (
            <option value={key} key={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Accord de suivi
        <select name="consent">
          <option value="">{prospect ? "Inchangé" : "Non renseigné"}</option>
          <option value="yes">Accord obtenu</option>
          <option value="no">Aucun accord en vigueur</option>
        </select>
      </label>
      <label>
        Prochaine relance (Douala)
        <input
          name="followup"
          type="datetime-local"
          defaultValue={
            next
              ? new Date(Date.parse(next) + 3600000).toISOString().slice(0, 16)
              : ""
          }
        />
      </label>
      <label>
        Activité
        <input
          name="activity"
          required
          maxLength={30}
          defaultValue={prospect ? "" : "Création"}
          placeholder="Appel, rendez-vous…"
        />
      </label>
      <label>
        Résultat
        <input name="outcome" maxLength={4000} />
      </label>
      <label className="sm:col-span-2">
        Notes
        <textarea name="notes" rows={3} maxLength={4000} />
      </label>
      {error && (
        <p className="text-destructive sm:col-span-2" role="alert">
          {error}
        </p>
      )}
      <Button className="min-h-11" disabled={pending} type="submit">
        {pending
          ? "Enregistrement…"
          : prospect
            ? "Enregistrer le suivi"
            : "Créer le prospect"}
      </Button>
    </form>
  );
}

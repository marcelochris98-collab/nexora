export const newRequestPath = "/services/nouvelle-demande";
export const clientRequestsPath = "/espace/mes-demandes";
export const adminRequestsPath = "/admin/services/demandes";

export const requestStatuses = {
  DRAFT: "Brouillon",
  SUBMITTED: "En attente de validation",
  OPEN: "Publiée",
  ASSIGNED: "Attribuée",
  IN_PROGRESS: "En cours",
  COMPLETED: "Terminée",
  REJECTED: "Rejetée",
  CANCELLED: "Annulée",
  DISPUTED: "En litige",
} as const;

export const clientFilters = [
  { code: "brouillons", label: "Brouillons", statuses: ["DRAFT"] },
  {
    code: "en-attente",
    label: "En attente de validation",
    statuses: ["SUBMITTED"],
  },
  { code: "publiees", label: "Demandes publiées", statuses: ["OPEN"] },
  {
    code: "attribuees",
    label: "Missions attribuées",
    statuses: ["ASSIGNED", "IN_PROGRESS", "COMPLETED", "DISPUTED"],
  },
  { code: "rejetees", label: "Demandes rejetées", statuses: ["REJECTED"] },
  { code: "annulees", label: "Demandes annulées", statuses: ["CANCELLED"] },
];

export const workModes = {
  ON_SITE: "Sur site",
  HYBRID: "Hybride",
  REMOTE: "À distance",
} as const;

export function statusLabel(status: string | null) {
  return (
    requestStatuses[status as keyof typeof requestStatuses] ??
    status ??
    "Inconnu"
  );
}

export function workModeLabel(mode: string) {
  return (
    workModes[mode as keyof typeof workModes] ??
    (mode === "ONSITE" ? "Sur site" : mode)
  );
}

const number = new Intl.NumberFormat("fr-CM");
const date = new Intl.DateTimeFormat("fr-CM", {
  dateStyle: "medium",
  timeZone: "Africa/Douala",
});

export function formatDate(value: string) {
  return date.format(new Date(value));
}

export function formatBudget(min: number | null, max: number | null) {
  if (min === null)
    return max === null
      ? "Non renseigné"
      : `Jusqu’à ${number.format(max)} FCFA`;
  if (max === null) return `À partir de ${number.format(min)} FCFA`;
  if (min === max) return `${number.format(min)} FCFA`;
  return `${number.format(min)} à ${number.format(max)} FCFA`;
}

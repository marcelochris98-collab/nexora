import { missionsPath } from "./catalog";

export const proposalsPath = "/espace/mes-propositions";
export const assignedMissionsPath = "/espace/mes-missions";

export function proposalFormPath(id: string) {
  return `${missionsPath}/${id}/proposition`;
}

export const proposalStatuses = {
  PENDING: { filter: "en-attente", label: "En attente" },
  SHORTLISTED: { filter: "preselectionnees", label: "Présélectionnées" },
  ACCEPTED: { filter: "acceptees", label: "Acceptées" },
  REJECTED: { filter: "rejetees", label: "Rejetées" },
  WITHDRAWN: { filter: "retirees", label: "Retirées" },
} as const;

const proposalStatusLabels: Record<string, string> = {
  PENDING: "En attente",
  SHORTLISTED: "Présélectionnée",
  ACCEPTED: "Acceptée",
  REJECTED: "Rejetée",
  WITHDRAWN: "Retirée",
};

export function proposalStatusLabel(status: string) {
  return proposalStatusLabels[status] ?? status;
}

export function proposalDuration(days: number | null) {
  return days === null
    ? "Non renseignée"
    : `${days} ${days > 1 ? "jours" : "jour"}`;
}

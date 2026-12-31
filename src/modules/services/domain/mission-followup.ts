export const adminMissionsPath = "/admin/services/missions";

export const missionStates = {
  ASSIGNED: "Attribuée",
  IN_PROGRESS: "En cours",
  COMPLETED: "Clôturée",
  CANCELLED: "Annulée",
  DISPUTED: "En désaccord",
};

export const confirmationStates = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée par le client",
  REJECTED: "À reprendre",
  DISPUTED: "Contestée",
};

export function confirmationLabel(status: string | null) {
  return confirmationStates[status as keyof typeof confirmationStates] ?? "—";
}

export const missionActions = [
  "START",
  "SUBMIT",
  "CONFIRM",
  "REJECT",
  "DISPUTE",
  "CLOSE",
  "RETURN",
  "CANCEL",
] as const;
export type MissionAction = (typeof missionActions)[number];

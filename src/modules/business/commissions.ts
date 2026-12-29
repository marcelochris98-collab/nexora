export const commissionPath = "/admin/commissions";
export const states: Record<string, string> = {
  PENDING: "En attente",
  DUE: "À régler",
  PARTIALLY_PAID: "Partiellement réglée",
  PAID: "Réglée",
  CANCELLED: "Annulée",
};
export function money(amount: number) {
  return amount.toLocaleString("fr-CM") + " XAF";
}
export function localDate(value: string) {
  return new Date(value).toLocaleString("fr-CM", {
    timeZone: "Africa/Douala",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

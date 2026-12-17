export const adminProposalsPath = "/admin/services/propositions";
export const adminShortlistsPath = "/admin/services/preselections";
export const adminAssignmentsPath = "/admin/services/attributions";

export function adminComparisonPath(id: string) {
  return `/admin/services/demandes/${id}/propositions`;
}

export const serviceProposalDecisions = [
  "SHORTLIST",
  "REMOVE",
  "REJECT",
] as const;
export type ServiceProposalDecision = (typeof serviceProposalDecisions)[number];

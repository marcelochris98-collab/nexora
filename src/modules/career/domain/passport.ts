export const careerPassportPath = "/espace/carriere/passeport";
export const careerHomePath = "/career";
export const professionalsPath = "/professionnels";

export function professionalPassportPath(slug: string) {
  return `${professionalsPath}/${slug}`;
}

export const referenceStatuses = {
  PENDING: "En attente de confirmation",
  CONFIRMED: "Confirmée",
  REVOKED: "Révoquée",
} as const;

export const referenceVisibilities = {
  PRIVATE: "Privée",
  PUBLIC: "Publique",
} as const;

export type ReferenceStatus = keyof typeof referenceStatuses;
export type ReferenceVisibility = keyof typeof referenceVisibilities;

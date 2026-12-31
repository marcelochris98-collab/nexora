export const careerProfilePath = "/espace/carriere/profil";

export const goalStatuses = {
  PLANNED: "Prévu",
  ACTIVE: "En cours",
  COMPLETED: "Terminé",
} as const;

export const documentTypes = {
  CV: "CV",
  DIPLOMA: "Diplôme",
  CERTIFICATE: "Certificat",
  OTHER: "Autre document",
} as const;

export const entrySections = {
  educations: {
    anchor: "formations",
    title: "Formations",
    entry: "une formation",
    empty: "Aucune formation renseignée.",
  },
  professional_experiences: {
    anchor: "experiences",
    title: "Expériences",
    entry: "une expérience",
    empty: "Aucune expérience renseignée.",
  },
  portfolio_projects: {
    anchor: "portfolio",
    title: "Portfolio",
    entry: "un projet",
    empty: "Aucun projet ajouté.",
  },
  career_goals: {
    anchor: "objectifs",
    title: "Objectifs professionnels",
    entry: "un objectif",
    empty: "Aucun objectif renseigné.",
  },
} as const;

export type EntrySection = keyof typeof entrySections;

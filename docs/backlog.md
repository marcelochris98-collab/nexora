# Registre des sprints

Le suivi détaillé de l'initialisation et du Sprint 0 se trouve dans
[docs/sprint-0.md](sprint-0.md).

## Initialisation — 7 tâches

| Tâche                             | Statut  |
| --------------------------------- | ------- |
| Vérifier Node.js, npm et pnpm     | Terminé |
| Vérifier Git et Docker            | Terminé |
| Vérifier Docker Compose           | Terminé |
| Configurer les extensions VS Code | Terminé |
| Créer le dépôt GitHub public      | Terminé |
| Définir les conventions Git       | Terminé |
| Initialiser Next.js               | Terminé |

## Tickets Sprint 0

| Ticket | Périmètre                               | Statut  |
| ------ | --------------------------------------- | ------- |
| NX-002 | TypeScript, ESLint et scripts qualité   | Terminé |
| NX-003 | Tailwind CSS et shadcn/ui               | Terminé |
| NX-004 | Architecture modulaire documentée       | Terminé |
| NX-005 | Documentation V4 et registre            | Terminé |
| NX-006 | Identité visuelle et composants de base | Terminé |
| NX-007 | Supabase et PostgreSQL                  | Terminé |
| NX-008 | Migrations et modèle de données         | Terminé |
| NX-009 | Tests automatisés                       | Terminé |
| NX-010 | CI/CD et test d'hébergement             | Terminé |
| NX-011 | Audit et validation du Sprint 0         | Terminé |

Les tickets NX-007 à NX-009 ont été intégrés depuis `chris-database` et
revalidés sur cette branche avec Supabase local.

NX-006 : la page d'accueil, les composants partagés et les polices locales sont
intégrés. La photo d'accueil est utilisée comme arrière-plan après confirmation
des droits par le responsable; les autres photos et les variantes de logo non
confirmées restent exclues.

## Points ouverts à suivre

- NX-006 : récupérer une variante de logo explicitement approuvée.
- Les photos Jobs, Services, Career et Companies restent locales et ignorées
  jusqu'à validation des droits.
- L'ancienne branche publique `chris-ui` conserve des photos non confirmées
  dans son historique. Elles ne sont pas présentes dans la branche intégrée;
  l'historique distant n'a pas été réécrit.

## Sprint 1 — Identité et profils

Les six étapes ont été validées localement sur `chris-auth`. Le détail des
vérifications est dans le [suivi du Sprint 1](sprint-1.md).
L'ouverture publique de l'inscription reste soumise à l'approbation des CGU
et à la configuration des e-mails. Le traitement définitif des demandes de
suppression dépend de la politique de conservation validée.

## Sprint 2 — Jobs

| Ticket | Périmètre                               | État                                      |
| ------ | --------------------------------------- | ----------------------------------------- |
| S2-01  | Entreprises, référentiels et sources    | Validé                                    |
| S2-02  | Administration et modération des offres | Validé                                    |
| S2-03  | Accueil, catalogue et détail des offres | Livré                                     |
| S2-04  | Recherche et filtres avancés            | Validé                                    |
| S2-05  | Favoris et annuaire                     | Validé                                    |
| S2-06  | Recette finale et staging               | Recette locale passée, staging en attente |

Les routes et les contrôles locaux sont consignés dans le
[suivi du Sprint 2](sprint-2.md).

## Sprint 3 — Services

| Ticket | Périmètre                          | État                                      |
| ------ | ---------------------------------- | ----------------------------------------- |
| S3-01  | Fondations et permissions          | Validé                                    |
| S3-02  | Demandes et modération             | Validé                                    |
| S3-03  | Catalogue et détail des missions   | Validé                                    |
| S3-04  | Propositions et espaces personnels | Validé                                    |
| S3-05  | Présélection et attribution        | Validé                                    |
| S3-06  | Recette et staging                 | Recette locale passée, staging en attente |

Voir le [suivi du Sprint 3](sprint-3.md).

## Sprint 4 — Career et Business

| Ticket | Périmètre                                | État                            |
| ------ | ---------------------------------------- | ------------------------------- |
| S4-01  | Réalisation, confirmation et clôture     | Recette locale passée           |
| S4-02  | Enrichissement du profil professionnel   | Recette locale passée           |
| S4-03  | Passeport et références professionnelles | Validé                          |
| S4-04  | Prospection commerciale                  | Validé                          |
| S4-05  | Commissions et règlements                | Recette locale passée           |
| S4-06  | Recette graphique et staging             | Local passé, staging en attente |

Voir le [suivi du Sprint 4](sprint-4.md).

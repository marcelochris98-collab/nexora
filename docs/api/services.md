# Interfaces Services du Sprint 3

Les routes App Router utilisent des Server Components pour les lectures,
des Server Actions pour les mutations et des RPC Supabase pour les opérations
transactionnelles. Les URL ci-dessous sont des pages de l’application.
L’ouverture d’une API HTTP publique versionnée relève d’un contrat distinct.

| Pages                                                                                                                      | Accès                                                                   |
| -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `/services`, `/services/missions`, `/services/missions/[id]`                                                               | Catalogue public. Seules les missions ouvertes apparaissent             |
| `/services/nouvelle-demande`, `/espace/mes-demandes`, `/espace/mes-demandes/[id]`, `/espace/mes-demandes/[id]/modifier`    | Dépôt, suivi et modification des brouillons du client                   |
| `/services/missions/[id]/proposition`, `/espace/mes-propositions`, `/espace/mes-propositions/[id]`, `/espace/mes-missions` | Envoi et suivi des propositions propres, missions réellement attribuées |
| `/admin/services/demandes`, `/admin/services/demandes/[id]`, `/admin/services/demandes/[id]/propositions`                  | Modération et comparaison par demande sous MFA                          |
| `/admin/services/propositions`, `/admin/services/preselections`, `/admin/services/attributions`                            | Listes de suivi sous MFA                                                |

| Opération SQL                                            | Contrôle principal                                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `search_public_service_missions`                         | Projection publique, filtres d’URL et pagination                                                 |
| `save_service_request`, `transition_service_request`     | Sauvegarde et transitions sous identité du client ou de l’administrateur                         |
| Insertion d’une proposition, `withdraw_service_proposal` | Propriétaire, profil et statut admissibles. Unicité de la proposition par mission et prestataire |
| `decide_service_proposal`                                | Présélection, retrait de présélection et rejet audités, sur demande publiée                      |
| `record_service_agreement`                               | Parties liées à la proposition et conditions effectivement vérifiées par l’administration        |
| `assign_service_mission`                                 | Verrouillage et attribution unique avec mise à jour des statuts, historique et audit atomiques   |

Les RPC sensibles vérifient l’identité et les autorisations côté PostgreSQL.
Les actions valident les entrées et traduisent un état obsolète ou un conflit
d’unicité en message utilisateur. Les erreurs métier de validation utilisent
le SQLSTATE `23514`. Les refus de droits utilisent `42501`. Les états vides,
d’attente et d’erreur ont un affichage dédié. Les preuves d’accord jointes
sont privées et accessibles à l’administration habilitée par lien temporaire.

Voir les [migrations et invariants](../database/schema.md) et les
[transitions du Sprint 3](../sprint-3.md).

## Suivi de la réalisation

Les Server Actions du suivi appellent `transition_service_mission` sous la
session de l’acteur. La vue privée `service_mission_followup` alimente les
espaces du client, du prestataire retenu et de l’administrateur AAL2 avec TOTP.
Les décisions sur une réalisation ciblent l’identifiant de la déclaration
courante. Voir le [cycle de vie S4-01](../sprint-4.md#s4-01--réalisation-confirmation-et-clôture-des-missions).

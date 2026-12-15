# Suivi du Sprint 3 — Services

## S3-01 — Fondations et permissions

La migration `20261215190000_service_foundations.sql` complète les tables
Services et Business existantes. Elle impose le XAF pour les demandes et les
attributions, l’unicité d’une proposition par prestataire et par demande, et
l’interdiction de proposer sur sa propre demande. Elle réutilise les
contraintes de montants, de budget, de rattachement et d’attribution active
unique. Le contrôle des insertions de propositions verrouille la demande en
lecture le temps de vérifier qu’elle est ouverte.

| Action                         | Conditions et transition                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Créer ou modifier un brouillon | Compte actif et confirmé, rôle `CLIENT`, demande propre                                                                   |
| Soumettre                      | Client propriétaire, `DRAFT` → `SUBMITTED`                                                                                |
| Publier ou rejeter             | `ADMIN` actif et confirmé, session AAL2 et TOTP vérifié, `SUBMITTED` → `OPEN` ou `REJECTED`                               |
| Proposer                       | Compte actif et confirmé, rôle `PROVIDER`, profil professionnel propre, demande ouverte d’un tiers, création en `PENDING` |
| Retirer une proposition        | Prestataire propriétaire actif et confirmé, `PENDING` → `WITHDRAWN`                                                       |

La publication renseigne sa date. Un rejet exige un motif. Les opérations
`transition_service_request` et `withdraw_service_proposal` vérifient la
session en base. Les transitions de demande sont historisées. Elles et le
retrait d’une proposition produisent une entrée d’audit dans la même
transaction, avec les statuts et sans recopier les coordonnées. Les statuts ne
sont accessibles en écriture directe ni depuis les clients ni depuis les
comptes administratifs. Le rôle `MODERATOR` seul ne donne pas accès aux
opérations réservées à `ADMIN`.

La lecture publique est limitée aux demandes ouvertes et aux colonnes de
catalogue. Les propositions sont réservées au prestataire, au client de la
demande et à l’administration habilitée. L’accès aux attributions et à
l’historique reste réservé aux parties autorisées et à l’administration.
La présélection et l’attribution transactionnelle sont prévues en S3-05.
L’écriture des confirmations de réalisation sera ouverte au Sprint 4.

`pnpm test:db` inclut les assertions pgTAP de `service-foundations.sql`.
`pnpm db:types` régénère le contrat TypeScript des opérations introduites.
Les parcours utilisateur et les captures Services commencent avec les
interfaces des prochains tickets.

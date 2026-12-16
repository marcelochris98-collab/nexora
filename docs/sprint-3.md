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

## S3-02 — Dépôt et modération des demandes clients

| Route                                | Accès et usage                                  |
| ------------------------------------ | ----------------------------------------------- |
| `/services/nouvelle-demande`         | Dépôt par un client actif et confirmé           |
| `/espace/mes-demandes`               | Liste et filtres des demandes du client         |
| `/espace/mes-demandes/[id]`          | Fiche et historique de la demande du client     |
| `/espace/mes-demandes/[id]/modifier` | Modification ou soumission de son brouillon     |
| `/admin/services/demandes`           | Recherche, filtres et pagination administratifs |
| `/admin/services/demandes/[id]`      | Aperçu, historique, publication et rejet        |

Le formulaire présente le besoin, le budget, le profil recherché et un aperçu
avant enregistrement. Le titre, la catégorie, la description et le mode de
travail sont requis. Le budget en XAF, le délai, la localisation, les livrables
et l’acceptation des débutants sont facultatifs. Le rattachement à une
entreprise est disponible quand l’utilisateur en est membre actif. La
soumission confirme que la demande part en vérification.

L’administration exige un compte `ADMIN` actif et confirmé, une session AAL2
et un facteur TOTP vérifié. Le bouton « Valider la demande » ouvre la
confirmation « Publier la demande ». La publication applique la transition
`SUBMITTED` → `OPEN`. Le rejet exige un motif visible par le client dans
l’historique.

La migration `20261216150000_client_service_requests.sql` introduit une vue
privée pour le suivi et les filtres et conserve la projection publique de
S3-01. Le nom du client dans la vue est réservé à l’administration habilitée.
`save_service_request` applique les politiques RLS de l’appelant, protège les
brouillons contre les modifications obsolètes et enregistre la dernière
version avec sa soumission dans la même transaction. Le retour vers
Nexora Services mène à la section de l’accueil général, disponible dès ce
ticket. La page Services et le catalogue sont prévus en S3-03.

Les assertions pgTAP sont exécutées par `pnpm test:db`. Le parcours Chrome
`pnpm test:e2e service-requests.spec.mjs` utilise des comptes fictifs locaux,
vérifie le retour après connexion, l’isolation entre clients, la validation du
budget, le MFA, les décisions et la visibilité publique. Il écrit les captures
dans `test-results/` aux six dimensions de la charte et effectue les contrôles
axe à 1440 et 360 px.

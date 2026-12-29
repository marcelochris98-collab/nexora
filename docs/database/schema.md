# État du schéma de données

## Source et statut

Le modèle de référence est le MCD/MLD et le dictionnaire du cahier des charges
V4 conservé localement. Le complément V4 décrit 36 tables réparties dans six
domaines. Le PDF intégral n'est pas publié dans ce dépôt; ne pas en recopier le
dictionnaire détaillé sans autorisation.

| Domaine        | Périmètre                                                        |
| -------------- | ---------------------------------------------------------------- |
| Identity       | Comptes, rôles, profils, compétences et référentiels             |
| Jobs           | Entreprises, sources, offres et favoris                          |
| Services       | Demandes, propositions, présélection, attribution et réalisation |
| Career         | Formation, expérience, portfolio et références                   |
| Business       | Commissions, suivi des paiements et prospection                  |
| Administration | Notifications, signalements, audit et consentements              |

Les comptes Supabase Auth sont techniques et hors du décompte métier. Un
utilisateur peut cumuler plusieurs rôles. Le passeport professionnel est une
projection contrôlée des données Career, pas un duplicata de ces données.

## Principes de mise en œuvre

- Utiliser des migrations Supabase horodatées et ordonnées par dépendances.
- Porter les invariants dans la base lorsque pertinent : clés étrangères,
  unicité, contraintes `CHECK`, transactions et index justifiés par les accès.
- Activer RLS sur les tables exposées et séparer les politiques par opération.
  RLS ne masque pas les colonnes : utiliser des projections ou vues sûres pour
  les données publiques.
- Garder privées par défaut les données de profil, propositions, documents,
  prospection, paiements et audit; tester les accès anonyme, propriétaire,
  tiers et administrateur.
- N'utiliser que des données fictives dans les seeds et environnements de test.

## État d'avancement

NX-007 configure Supabase local. NX-008 implémente le modèle par migrations
horodatées, puis NX-009 vérifie les contraintes et permissions. Les 36 tables
des six domaines sont maintenant représentées dans les migrations et ont été
créées en séquence sur un PostgreSQL jetable et appliquées au Supabase local.
NX-008.5 ajoute les contraintes métier, index et triggers. NX-008.6 active RLS
sur les 36 tables publiques et crée les buckets privés; les tests SQL
transactionnels et `supabase db lint` passent sur le stack local. NX-008.7
ajoute un seed local fictif et idempotent, les commandes de validation
reproductibles et les types TypeScript générés depuis le schéma public.
Les règles conditionnelles doivent être testées au lieu d'être considérées
comme garanties par la seule documentation V4.

Voir les [décisions d'architecture](../architecture/decisions.md) et le
[backlog Sprint 0](../backlog.md).

## Fondations Services

S3-01 complète les migrations existantes avec l’unicité des propositions par
demande et prestataire, la devise XAF et des contrôles de rôle, de propriété et
de statut. Les RPC de soumission, de modération et de retrait enregistrent les
décisions en audit et alimentent l’historique des demandes. La confirmation de
réalisation relève du Sprint 4. Les permissions et transitions sont détaillées
dans le [suivi du Sprint 3](../sprint-3.md).

## Parcours Services

| Migration                                             | Périmètre                                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `20261215190000_service_foundations.sql`              | Permissions de base, unicité, XAF et RPC de transition                         |
| `20261216150000_client_service_requests.sql`          | Dépôt avec verrou de version et suivi privé des demandes                       |
| `20261216170000_public_service_missions.sql`          | Catalogue des demandes ouvertes et recherche                                   |
| `20261216190000_service_provider_workspace.sql`       | Contrôle du profil prestataire, propositions privées et suivi des attributions |
| `20261217110000_service_selection_and_assignment.sql` | Décisions de sélection, accord préalable et attribution atomique               |

La projection publique exclut les identifiants privés du client. Les vues
client et prestataire filtrent les lignes par compte, rôle et rattachement.
Les vues administratives de comparaison et d’attribution exigent un compte
actif et confirmé avec le rôle `ADMIN`, une session AAL2 et un facteur
TOTP vérifié.

L’attribution verrouille la demande puis la proposition. Elle exige un accord
associé à la proposition et vérifie la cohérence de ses parties et de la
preuve facultative. Elle met à jour les statuts et écrit l’historique et
l’audit avec la création de l’attribution dans la même transaction.
L’index partiel d’attribution active et les clés étrangères composites
protègent aussi la cohérence des rattachements. La date d’une ancienne
attribution reste inconnue lorsque la base ne la contient pas.

Les tests SQL couvrent l’accès par rôle, les refus de modification directe
des statuts et le rollback après une erreur d’audit. Deux connexions
PostgreSQL distinctes vérifient la concurrence dans la suite Playwright
locale. Le Sprint 4 ajoute le suivi après attribution et les commissions.

La migration `20261218100000_service_mission_completion.sql` complète les
attributions existantes avec `actual_started_at`, la vue privée de suivi et le
RPC transactionnel de réalisation. Le dossier de réalisation reste dans
`service_completion_records` avec une seule déclaration en attente par
attribution. Les permissions de lecture et l’immutabilité des preuves
enregistrées sont appliquées à la base et à Supabase Storage.

La migration `20261218110000_career_profile_enrichment.sql` ajoute
`professional_profiles.professional_domain` et `educations.description`.
L’enrichissement utilise le profil unique du compte, avec contrôle des dates
de formation et d’expérience ainsi que des liens de projets. La visibilité
du profil continue de régir les champs déclaratifs déjà publics. Le domaine,
les objectifs et les documents sont réservés au titulaire. Les illustrations
sont dans le bucket privé `career-portfolio`. Leurs chemins sont lus via un
RPC propriétaire et sont exclus de la projection des projets.

La migration `20261218120000_career_passport_and_references.sql` ajoute
`professional_profiles.slug` (identifiant public aléatoire) et
`professional_references.created_at`. Les références sont créées par le client
d’une mission terminée et confirmée, confirmées ou révoquées par un
administrateur, et leur visibilité est contrôlée par le prestataire concerné.
Les RPC `read_own_mission_history`, `read_own_referenceable_missions`,
`read_public_passport_identity` et `read_public_mission_history` projettent les
données du passeport privé et public sans exposer les colonnes confidentielles
(montants, identifiants d’administration, chemins de stockage).

La migration `20261218130000_career_passport_visibility.sql` permet au titulaire
actif et vérifié de publier ou retirer son profil via
`set_own_passport_visibility`. La migration
`20261218140000_career_public_passport_projection.sql` permet aux visiteurs
de lire les colonnes `profile_id` et `skill_id` sous la politique RLS existante.
Elle masque aussi la date de confirmation des références privées ou révoquées.

La migration `20261229130000_business_commissions.sql` ajoute la clé
d’opération unique des règlements, la vue protégée `admin_commissions` et
les RPC `open_commission`, `record_commission_payment` et
`read_mission_commission`. Le premier paiement et les suivants utilisent le
même verrou sur la commission. Le solde est calculé sur les encaissements
confirmés. La projection de mission exclut les références externes.

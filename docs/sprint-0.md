# Suivi opérationnel du Sprint 0

Ce suivi reflète l'état vérifié sur la branche `chris-database`. Les tickets
présents uniquement sur d'autres branches ne sont pas considérés comme intégrés
à `develop`.

## État des tickets

| Ticket          | État     | Notes                                                                                                |
| --------------- | -------- | ---------------------------------------------------------------------------------------------------- |
| NX-002 à NX-005 | Terminés | TypeScript, interface, architecture et documentation de base présents dans `develop`.                |
| NX-006          | En cours | Les travaux UI sont sur `chris-ui`, non intégrés à `develop`; les droits photo restent non vérifiés. |
| NX-007          | Terminé  | CLI, services locaux, clients et documentation sont configurés et vérifiés.                          |
| NX-008          | En cours | Les 36 tables, contraintes, index et triggers sont définis; RLS, Storage et types restent à faire.   |
| NX-009          | À faire  | Aucun runner de test n'est configuré.                                                                |
| NX-010          | À faire  | Aucun workflow CI n'est présent.                                                                     |
| NX-011          | À faire  | Audit final et clôture non réalisés.                                                                 |

## NX-007.1 — Supabase local

- La CLI Supabase `3.5.0` est épinglée comme dépendance de développement.
- `supabase/config.jsonc` a été créé sans remplacer de configuration existante.
- PostgreSQL `17.12`, Auth, Storage, PostgREST, Studio et Mailpit démarrent
  localement avec Docker.
- Les endpoints Auth, Storage, REST et Mailpit répondent; une requête SQL
  en lecture seule confirme la connexion PostgreSQL.
- Le seed est désactivé jusqu'à la création des données fictives de NX-008.7.
- Aucun secret de statut local n'est versionné. Aucune base n'a été réinitialisée.

Commandes locales :

```bash
pnpm exec supabase start
pnpm exec supabase status
pnpm exec supabase stop
```

Le service SMTP local est Mailpit; aucun email réel n'est envoyé.

## NX-007.2 — Clients Supabase

- `@supabase/supabase-js`, `@supabase/ssr` et Zod sont installés.
- Le client navigateur et le client serveur sont séparés; le module serveur
  utilise la frontière `server-only` et les cookies asynchrones de Next.js.
- L'URL et la clé publishable sont validées avec Zod avant création d'un client.
- `.env.example` contient uniquement des variables publiques et des valeurs
  d'exemple; aucune clé `service_role` ou `SECRET_KEY` n'est utilisée.
- Le README décrit la configuration locale. La clé publishable est récupérée
  depuis la sortie de statut Supabase locale et placée uniquement dans
  `.env.local`.
- Vérifications : lint, typecheck, format et build réussis.

## NX-007.3 — Validation de l'environnement

- La configuration active les confirmations d'adresse email et route les
  messages du service local vers Mailpit; aucun SMTP de production ni envoi réel
  n'est configuré.
- PostgreSQL répond à une requête en lecture seule. Auth, Storage, PostgREST et
  Mailpit ont répondu avec HTTP 200 après redémarrage de la configuration.
- Le redémarrage a repris la base depuis sa sauvegarde locale; aucun reset n'a
  été exécuté.
- Le guide [Supabase local](database/local-development.md) documente les
  commandes, URLs, variables publiques et précautions sur les clés locales.

## NX-008.1 — Référentiels et identité

- La migration `identity_and_reference_schema` définit les référentiels
  catégories et localités, les profils liés à `auth.users`, les rôles et
  associations multi-rôles, les profils professionnels, compétences et liens
  profil-compétence.
- Les UUID métier sont générés en base; `profiles.id` est l'identifiant Auth.
- Cette migration est validée séparément sur un PostgreSQL temporaire jetable.
  Elle n'a pas encore été appliquée au stack local persistant; les migrations
  seront appliquées ensemble une fois les couches dépendantes écrites.

## NX-008.2 — Jobs

- La migration `jobs_schema` ajoute les sept tables Companies et Jobs prévues
  par le dictionnaire, sans ajouter les contraintes non spécifiées par les
  migrations de base.
- Elle a été exécutée après l'identité sur un PostgreSQL jetable; les sept
  tables sont présentes et les clés étrangères se résolvent.

## NX-008.3 — Services et Business

- La migration `services_and_business_schema` crée d'abord les prospects et
  leurs activités, puis les demandes, propositions, présélections, attributions,
  historiques, preuves de réalisation, accords et commissions/paiements.
- Les onze tables ajoutées correspondent au dictionnaire V4; la création a été
  vérifiée après les migrations Identity et Jobs sur PostgreSQL jetable.

## NX-008.4 — Career et Administration

- La migration `career_and_administration_schema` ajoute les six tables Career
  et les quatre tables Administration décrites dans le dictionnaire V4.
- Les quatre migrations de domaines s'appliquent dans l'ordre et créent les
  36 tables sur PostgreSQL jetable. Le passeport professionnel reste une
  projection; aucune table de passeport dupliquée n'est ajoutée.
- Les références métier restent non publiées par défaut; les politiques et
  contraintes de sécurité sont traitées dans les étapes dédiées suivantes.

## NX-008.5 — Contraintes et index

- La migration `constraints_and_indexes` ajoute les codes de rôles autorisés,
  les statuts vérifiés, les montants/dates valides, les contraintes d'unicité
  et de cohérence entre propositions, demandes et attributions.
- Les index couvrent les filtres Jobs/Services et quelques recherches; les
  triggers maintiennent `updated_at` et vérifient les invariants de référence
  et d'accord commercial.
- Les migrations de schéma et de contraintes ont été appliquées ensemble sur
  PostgreSQL jetable. Des tests avec données fictives ont vérifié le rejet de
  valeurs invalides, les doublons et les règles de références.
- La migration a été relue; RLS et Storage demeurent NX-008.6.

## Blocages et branches

- `develop` ne contient pas les commits de `chris-ui`; aucune fusion n'a été
  effectuée.
- Les photos Pexels restent locales et ignorées tant que les droits ne sont pas
  confirmés. Un ancien commit les conserve dans l'historique public de
  `chris-ui`; il n'a pas été réécrit.
- NX-008, NX-009, NX-010 et NX-011 restent nécessaires avant que S1-01 puisse
  s'appuyer sur un schéma et des politiques RLS validés.

La branche `chris-database` a été créée depuis `develop` local (`e1ec2e8`).

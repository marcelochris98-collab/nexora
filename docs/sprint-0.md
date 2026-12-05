# Suivi opérationnel du Sprint 0

Ce suivi reflète l'état vérifié sur la branche `chris-database`. Les tickets
présents uniquement sur d'autres branches ne sont pas considérés comme intégrés
à `develop`.

## État des tickets

| Ticket          | État     | Notes                                                                                                |
| --------------- | -------- | ---------------------------------------------------------------------------------------------------- |
| NX-002 à NX-005 | Terminés | TypeScript, interface, architecture et documentation de base présents dans `develop`.                |
| NX-006          | En cours | Les travaux UI sont sur `chris-ui`, non intégrés à `develop`; les droits photo restent non vérifiés. |
| NX-007          | En cours | NX-007.1 et NX-007.2 sont terminés; NX-007.3 reste à faire.                                          |
| NX-008          | À faire  | Aucune migration métier n'est présente.                                                              |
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

## Blocages et branches

- `develop` ne contient pas les commits de `chris-ui`; aucune fusion n'a été
  effectuée.
- Les photos Pexels restent locales et ignorées tant que les droits ne sont pas
  confirmés. Un ancien commit les conserve dans l'historique public de
  `chris-ui`; il n'a pas été réécrit.
- NX-007.3, NX-008, NX-009, NX-010 et NX-011 sont nécessaires avant que S1-01
  puisse s'appuyer sur un schéma et des politiques RLS validés.

La branche `chris-database` a été créée depuis `develop` local (`e1ec2e8`).

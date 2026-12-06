# Registre du Sprint 0

Les statuts ci-dessous reflètent l'état réel du dépôt au démarrage de
`chris-database`. Le suivi par sous-étape se trouve dans
[docs/sprint-0.md](sprint-0.md).
« Terminé » signifie que le périmètre technique correspondant a été réalisé et
vérifié; cela ne valide pas les fonctionnalités métier futures.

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

| Ticket | Périmètre                               | Statut   |
| ------ | --------------------------------------- | -------- |
| NX-002 | TypeScript, ESLint et scripts qualité   | Terminé  |
| NX-003 | Tailwind CSS et shadcn/ui               | Terminé  |
| NX-004 | Architecture modulaire documentée       | Terminé  |
| NX-005 | Documentation V4 et registre            | Terminé  |
| NX-006 | Identité visuelle et composants de base | En cours |
| NX-007 | Supabase et PostgreSQL                  | Terminé  |
| NX-008 | Migrations et modèle de données         | Terminé  |
| NX-009 | Tests automatisés                       | Terminé  |
| NX-010 | CI/CD et test d'hébergement             | Bloqué   |
| NX-011 | Audit et validation du Sprint 0         | Bloqué   |

Après NX-005, 11 des 17 tâches initiales sont terminées (environ 65 %). Le
pourcentage ne tient pas compte de l'effort relatif entre tâches.

## Points ouverts à suivre

- NX-006 : les travaux sont sur `chris-ui` et ne sont pas intégrés à `develop`.
  Les droits photo ne sont pas vérifiés; la pointe de la branche n'inclut plus
  les images, mais l'ancien commit reste dans son historique public.
- NX-007 : CLI, stack local, clients et variables d'environnement sont
  configurés sur `chris-database`; voir
  [le guide local](database/local-development.md). Aucun environnement distant
  ou déploiement n'a été configuré.
- NX-008 : schéma, contraintes, index, RLS, Storage, seed fictif et types
  générés sont appliqués et validés sur le stack local.
- NX-009 : tests unitaires de validation de l'environnement et tests SQL
  transactionnels pour contraintes, triggers, RLS et Storage; `pnpm test`
  nécessite le stack Supabase local pour la partie base de données.
- NX-010 : le CI et le build OpenNext passent localement, mais le preview
  Cloudflare renvoie HTTP 500 avec Cache Components. La compatibilité runtime
  reste à valider; aucun déploiement public n'est autorisé.
- NX-011 : audit local effectué, mais la clôture reste bloquée par NX-006
  (UI/assets non intégrés) et NX-010 (preview Cloudflare HTTP 500).

# Registre du Sprint 0

Les statuts ci-dessous reflètent le dépôt après la réalisation de NX-005.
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
| NX-007 | Supabase et PostgreSQL                  | À faire  |
| NX-008 | Migrations et modèle de données         | À faire  |
| NX-009 | Tests automatisés                       | À faire  |
| NX-010 | CI/CD et test d'hébergement             | À faire  |
| NX-011 | Audit et validation du Sprint 0         | À faire  |

Après NX-005, 11 des 17 tâches initiales sont terminées (environ 65 %). Le
pourcentage ne tient pas compte de l'effort relatif entre tâches.

## Points ouverts à suivre

- NX-006 : le concept n°3 est confirmé, les PNG officiels sont intégrés et le
  design system est disponible. NX-006.3 reste bloqué : les photos sélectionnées
  sont locales et non suivies par Git; leurs droits et conditions de
  redistribution dans le dépôt public restent à vérifier.
- NX-008/NX-009 : traduire le modèle V4 en migrations puis tester contraintes,
  transactions et RLS. Aucune migration complète n'est encore exécutée.
- NX-010 : vérifier la compatibilité réelle de Next.js avec l'adaptateur
  Cloudflare retenu; aucun déploiement public n'est autorisé à ce stade.
- NX-011 : ne clôturer que lorsque les contrôles prévus existent, passent et
  que les blocages sont explicitement résolus.

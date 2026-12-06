# Registre du Sprint 0

Les statuts suivent la branche `chris-ui-integration`. Les tickets NX-007 à
NX-009 ont déjà des commits validés sur `chris-database`, mais leur intégration
à cette branche reste à faire.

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

| Ticket | Périmètre                               | Statut     |
| ------ | --------------------------------------- | ---------- |
| NX-002 | TypeScript, ESLint et scripts qualité   | Terminé    |
| NX-003 | Tailwind CSS et shadcn/ui               | Terminé    |
| NX-004 | Architecture modulaire documentée       | Terminé    |
| NX-005 | Documentation V4 et registre            | Terminé    |
| NX-006 | Identité visuelle et composants de base | Terminé    |
| NX-007 | Supabase et PostgreSQL                  | À intégrer |
| NX-008 | Migrations et modèle de données         | À intégrer |
| NX-009 | Tests automatisés                       | À intégrer |
| NX-010 | CI/CD et test d'hébergement             | Bloqué     |
| NX-011 | Audit et validation du Sprint 0         | Bloqué     |

NX-006 : la page d'accueil, les composants partagés et les polices locales sont
intégrés sur cette branche. La photo d'accueil est utilisée comme arrière-plan
après confirmation des droits par le responsable; les autres photos et les
variantes de logo non confirmées restent exclues. Les contrôles de format,
lint, types et build passent.

## Points ouverts à suivre

- NX-006 : récupérer une variante de logo explicitement approuvée.
- NX-007 à NX-009 : intégrer les commits validés de `chris-database` et refaire
  les vérifications sur la branche consolidée.
- NX-008/NX-009 : traduire le modèle V4 en migrations puis tester contraintes,
  transactions et RLS. Aucune migration complète n'est encore exécutée.
- NX-010 : vérifier la compatibilité réelle de Next.js avec l'adaptateur
  Cloudflare retenu; aucun déploiement public n'est autorisé à ce stade.
- NX-011 : ne clôturer que lorsque les contrôles prévus existent, passent et
  que les blocages sont explicitement résolus.

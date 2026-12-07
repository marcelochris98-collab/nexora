# Contribuer à Nexora

## Avant de commencer

1. Confirmer le ticket actif et ses critères d'acceptation avec le responsable
   du projet.
2. Lire le [contexte du Sprint 0](docs/backlog.md), l'[architecture](docs/architecture/overview.md)
   et les instructions de [`AGENTS.md`](AGENTS.md).
3. Vérifier la branche et le contenu local avant toute modification. Ne jamais
   écraser le travail non lié au ticket.
4. Le PDF V4 complet n'est pas versionné. Si une décision exige son contenu,
   demander au responsable une copie locale autorisée plutôt que de supposer.

## Branches et commits

- Créer uniquement la branche nécessaire au ticket, depuis `develop`.
- Utiliser les noms convenus (`chris-ui`, `chris-database`, etc.); pour une
  correction, utiliser `chris-fix-<description>`.
- Suivre Conventional Commits : `feat:`, `fix:`, `chore:`, `docs:`, `test:`,
  `refactor:`, `ci:`, `style:` ou `perf:`.
- Les branches de travail sont intégrées à `develop` après validation. Ne pas
  fusionner automatiquement vers `main`, ni faire de force push.

## Développement et contrôles

Utiliser Node.js `26.13.1` et pnpm `12.21.0`, puis installer depuis le lockfile :

```bash
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm build
pnpm test:unit
```

Exécuter les contrôles ciblés pertinents pour le changement. Les scripts de
tests unitaires et de base de données sont disponibles via `pnpm test`; la
partie base de données nécessite le stack Supabase local. Les tests intégration
et E2E restent à ajouter par leurs tickets respectifs.

## Sécurité et contenu

- Ne jamais versionner de secret, donnée personnelle réelle, donnée de
  prospection, contenu commercial confidentiel ou document de `docs/private/`.
  Les notes locales autorisées restent ignorées par Git.
- Ne pas publier le PDF V4. Les données de démonstration doivent être fictives
  et clairement identifiées.
- N'ajouter aucune photographie, aucun logo, partenaire, témoignage ou chiffre
  non approuvé. Vérifier les sources et droits avant d'intégrer des ressources.
- Préserver la visibilité privée par défaut et vérifier les autorisations côté
  serveur; l'interface seule ne constitue pas un contrôle d'accès.

## Pull requests

Une pull request vers `develop` doit décrire le ticket, le périmètre, les
vérifications exécutées et les points restant à valider. Les changements de
schéma doivent inclure des migrations ordonnées, des tests adaptés et une mise
à jour de la documentation. Aucun déploiement public n'est autorisé par défaut.

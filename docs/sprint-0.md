# Suivi opérationnel du Sprint 0

Ce suivi complète le [registre du backlog](backlog.md) et est mis à jour à
chaque sous-étape. Les validations de fonctionnalités et les tâches non encore
exécutées ne sont pas déclarées comme réussies.

## État des tickets

| Ticket                             | État              |
| ---------------------------------- | ----------------- |
| NX-002 — TypeScript et ESLint      | Terminé et validé |
| NX-003 — Tailwind CSS et shadcn/ui | Terminé et validé |
| NX-004 — Architecture modulaire    | Terminé et validé |
| NX-005 — Documentation V4          | Terminé et validé |
| NX-006 — Identité visuelle         | En cours          |
| NX-007 — Supabase                  | À faire           |
| NX-008 — Migrations SQL            | À faire           |
| NX-009 — Tests automatisés         | À faire           |
| NX-010 — CI/CD                     | À faire           |
| NX-011 — Validation finale         | À faire           |

## NX-006 — Identité visuelle

| Sous-étape                             | État    | Notes                                                      |
| -------------------------------------- | ------- | ---------------------------------------------------------- |
| NX-006.1 — Préparation des ressources  | Terminé | Dossiers brand, images et design préparés.                 |
| NX-006.2 — Logo officiel               | Terminé | Concept n°3 confirmé; PNG intégrés sans modification.      |
| NX-006.3 — Photographies               | À faire | Sources, licence et droits à vérifier avant publication.   |
| NX-006.4 — Design system               | À faire | Palette et tokens prescrits; ne pas créer de pages métier. |
| NX-006.5 — Documentation et validation | À faire | À compléter après les étapes précédentes.                  |

Le porteur a confirmé le concept n°3 avant l'intégration. Les fichiers PNG
fournis ont été validés comme images et conservés sans transformation :

| Fichier               | Dimensions |
| --------------------- | ---------- |
| `logo-horizontal.png` | 1045 × 288 |
| `logo-stacked.png`    | 347 × 260  |
| `monogram.png`        | 325 × 273  |
| `app-icon.png`        | 235 × 235  |

L'icône navigateur et l'icône Apple touch utilisent `app-icon.png`. Aucun SVG
source n'a été fourni; les composants Header/Footer utiliseront les fichiers PNG
à NX-006.4. L'icône PWA reste à configurer avec le manifeste éventuel.

Vérifications NX-006.2 réussies : `pnpm lint`, `pnpm typecheck`,
`pnpm format:check` et `pnpm build`. Le HTML de production référence l'icône
navigateur et l'icône Apple touch depuis `/brand/app-icon.png`.

## Environnement et branches

- NX-005 a été validé puis intégré localement par fast-forward à `develop`.
- La branche `chris-ui` a été avancée localement depuis `develop`; aucun push
  n'a été effectué.
- Les fichiers du cahier des charges V4 et les notes privées restent ignorés
  par Git.
- Aucune migration Supabase, suite de tests automatisés ou pipeline CI n'est
  encore déclarée terminée.

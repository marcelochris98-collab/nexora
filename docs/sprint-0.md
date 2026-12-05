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

| Sous-étape                             | État    | Notes                                                        |
| -------------------------------------- | ------- | ------------------------------------------------------------ |
| NX-006.1 — Préparation des ressources  | Terminé | Dossiers brand, images et design préparés.                   |
| NX-006.2 — Logo officiel               | Terminé | Concept n°3 confirmé; PNG intégrés sans modification.        |
| NX-006.3 — Photographies               | Bloqué  | Droits à vérifier avant publication; images gardées locales. |
| NX-006.4 — Design system               | Terminé | Tokens, polices et composants partagés intégrés.             |
| NX-006.5 — Documentation et validation | Terminé | Guides créés; contrôle complet bloqué par les droits photo.  |

Le porteur a confirmé le concept n°3 avant l'intégration. Les fichiers PNG
fournis ont été validés comme images et conservés sans transformation :

| Fichier               | Dimensions |
| --------------------- | ---------- |
| `logo-horizontal.png` | 1045 × 288 |
| `logo-stacked.png`    | 347 × 260  |
| `monogram.png`        | 325 × 273  |
| `app-icon.png`        | 235 × 235  |

L'icône navigateur et l'icône Apple touch utilisent `app-icon.png`. Les
composants Header/Footer affichent `logo-horizontal.png`. Aucun SVG source n'a
été fourni; l'icône PWA reste à configurer avec le manifeste éventuel.

Vérifications NX-006.2 réussies : `pnpm lint`, `pnpm typecheck`,
`pnpm format:check` et `pnpm build`. Le HTML de production référence l'icône
navigateur et l'icône Apple touch depuis `/brand/app-icon.png`.

### NX-006.3 — Photographies (bloqué)

Les choix visuels sont le Pexels #3862090 pour l'accueil, #5439455 pour Jobs,
#7675023 pour Services, #6279774 pour Career et #30688593 pour Companies.
Les cinq fichiers restent locaux et non suivis par Git. Les quatre images de
section sont des WebP optimisés; la photo d'accueil est un JPEG valide. Les
pages Pexels des photos et de la licence renvoient HTTP 403 dans l'environnement
de travail : les droits commerciaux, droits à l'image et conditions de
redistribution dans le dépôt public ne sont donc pas confirmés. Aucun fichier
photo n'est intégré au code dans l'arbre courant.

Le commit `5f9542c` a toutefois inclus les cinq photos et leur référence dans
la page d'accueil, puis a été poussé sur `origin/chris-ui`. Le correctif courant
les retire de l'arbre versionné, conserve les copies locales ignorées et retire
la référence à l'accueil. L'ancien commit demeure dans l'historique public; il
n'y a eu aucune réécriture d'historique. La vérification des droits et la
décision sur le traitement de cet ancien historique restent ouvertes.

### NX-006.4 — Design system

La palette Nexora est exposée par les tokens sémantiques Tailwind/shadcn; Inter
et Plus Jakarta Sans sont auto-hébergées via `next/font`. `src/config/brand.ts`
centralise le slogan, la palette, les chemins PNG de marque et la navigation.
Le Header, le Footer, le menu mobile, Container, SectionHeading, PageHeader,
LoadingState, EmptyState et ErrorState sont disponibles. La page racine est un
aperçu léger des trois piliers, sans fonctionnalité métier.

Vérifications NX-006.4 réussies : `pnpm lint`, `pnpm typecheck`,
`pnpm format:check` et `pnpm build`. Le rendu de production a été vérifié en
390 px et 1280 px : navigation adaptée, menu mobile utilisable au clavier et
aucun débordement horizontal. Les principaux couples de texte/couleur mesurés
dépassent le contraste WCAG AA de 4,5:1.

### NX-006.5 — Documentation et validation

Les guides de marque et de statut des licences sont disponibles dans
`docs/design/`. Le statut des licences distingue les faits vérifiés des
informations indisponibles : les photos ne sont pas publiées, et les droits
commerciaux, droits à l'image et redistribution restent à confirmer. Les
consignes de marque et de publication des médias sont ajoutées à `AGENTS.md`.
Les scripts de test automatisé ne sont pas encore configurés; ils relèvent de
NX-009.

## Environnement et branches

- NX-005 a été validé puis intégré localement par fast-forward à `develop`.
- Les commits NX-006 sont sur `chris-ui`; cette branche a été poussée sur
  `origin/chris-ui`. `develop` n'inclut pas encore ces commits.
- Le correctif de retrait des photos est destiné à être poussé normalement;
  aucune réécriture ni push forcé n'est autorisé.
- Les fichiers du cahier des charges V4 et les notes privées restent ignorés
  par Git.
- Aucune migration Supabase, suite de tests automatisés ou pipeline CI n'est
  encore déclarée terminée.

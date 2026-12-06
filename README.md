# Nexora

> Ton talent mérite une opportunité.

Nexora est une plateforme camerounaise dédiée à l'emploi, aux prestations de
services et à l'évolution professionnelle.

- **Nexora Jobs** : emplois, stages et candidatures spontanées.
- **Nexora Services** : missions rémunérées et mise en relation avec des
  prestataires.
- **Nexora Career** : passeport professionnel, compétences, réalisations et
  références.

Le projet est en Sprint 0. Cette base technique utilise Next.js avec
TypeScript, Tailwind CSS et l'App Router.

## Prérequis

- Node.js 26.13.1, épinglé pour le projet dans `.nvmrc`.
- pnpm 12.21.0, épinglé dans `package.json`.

## Installation

```bash
pnpm install --frozen-lockfile
```

## Développement

```bash
cp .env.example .env.local
pnpm dev
```

Ouvre [http://localhost:3000](http://localhost:3000). Next.js choisit un autre
port si le port 3000 est déjà occupé.

La page d'accueil se trouve dans `src/app/page.tsx`.

Pour le client Supabase local, démarre les services avec `pnpm exec supabase
start`, puis récupère la clé publique affichée par `pnpm exec supabase status`
et renseigne `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dans `.env.local`. Seule la
clé publique est destinée au navigateur; ne copie jamais `SECRET_KEY` ou
`SERVICE_ROLE_KEY` dans une variable `NEXT_PUBLIC_`.

## Composants d'interface

shadcn/ui est configuré pour Tailwind CSS 4. La configuration se trouve dans
`components.json` et les composants réutilisables dans `src/components/ui/`.
Les composants sont ajoutés au besoin avec la version de CLI validée :

```bash
pnpm dlx shadcn@4.24.1 add button
```

## Architecture

Consulte [l'aperçu technique](docs/architecture/overview.md) et les
[conventions des modules métier](src/modules/README.md), ainsi que les
[décisions d'architecture](docs/architecture/decisions.md) et l'[état du
schéma](docs/database/schema.md).

## Documentation et contribution

- [Avancement du Sprint 0](docs/backlog.md)
- [Suivi opérationnel du Sprint 0](docs/sprint-0.md)
- [Développement Supabase local](docs/database/local-development.md)
- [Contribuer au projet](CONTRIBUTING.md)
- [Conventions API](docs/api/conventions.md)
- [Cadre de conformité](docs/legal/compliance.md)

Le cahier des charges V4 complet et les notes métier détaillées restent des
documents locaux non versionnés. Ne pas ajouter le PDF ni le contenu de
`docs/private/` au dépôt public.

## Vérifications

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
pnpm test:unit
```

`pnpm test` exécute les tests unitaires et la suite SQL. Pour exécuter la suite
complète, démarrez d'abord Supabase local avec `pnpm exec supabase start`.

Pour corriger le formatage et appliquer les corrections ESLint :

```bash
pnpm format
pnpm lint:fix
```

Pour lancer la version de production localement après le build :

```bash
pnpm start
```

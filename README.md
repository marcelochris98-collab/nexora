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

- Node.js 20.9.0 ou supérieur, conformément au minimum requis par Next.js 16.
- pnpm 12.21.0, version déclarée dans `package.json`.

## Installation

```bash
pnpm install --frozen-lockfile
```

## Développement

```bash
pnpm dev
```

Ouvre [http://localhost:3000](http://localhost:3000). Next.js choisit un autre
port si le port 3000 est déjà occupé.

La page d'accueil se trouve dans `src/app/page.tsx`.

## Vérifications

```bash
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm build
```

Pour lancer la version de production localement après le build :

```bash
pnpm start
```

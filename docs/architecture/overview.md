# Architecture technique

## Principes

Nexora est un monolithe modulaire Next.js App Router, conformément au cahier
des charges V4. Les modules métier restent dans une seule application et une
seule base PostgreSQL. Les microservices, Redis, Elasticsearch et un ORM ne
font pas partie du périmètre actuel.

La structure est créée au fur et à mesure des cas d'utilisation. Les dossiers
vides pour les domaines, routes, migrations ou tests futurs ne sont pas
précréés.

## État actuel

`src/app` contient encore la page d'accueil technique. Les primitives UI
partagées sont dans `src/components/ui`. Aucun module métier, client Supabase,
route API ou accès à des données métier n'est encore implémenté.

Les groupes de routes `(public)`, `(auth)` et `(workspace)`, ainsi que les
routes `admin` et `api/v1`, seront ajoutés avec leurs premières routes. Les
groupes entre parenthèses servent à organiser l'App Router sans ajouter de
segment à l'URL.

## Responsabilités et dépendances

| Emplacement             | Responsabilité                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `src/app`               | Routes, layouts et composition Next.js; les pages et handlers restent minces.               |
| `src/modules/<domaine>` | Règles et cas d'utilisation d'Identity, Jobs, Services, Career, Business ou Administration. |
| `src/components/ui`     | Primitives UI générées avec shadcn/ui.                                                      |
| `src/components/shared` | Composants transversaux, uniquement lorsqu'ils sont réellement partagés.                    |
| `src/lib`               | Adaptateurs et utilitaires techniques transversaux; pas de règles métier.                   |

Le flux d'appel est présentation → cas d'utilisation → domaine. Les cas
d'utilisation s'appuient sur des ports; l'infrastructure fournit leurs
implémentations. Le domaine ne dépend ni de Next.js, ni de Supabase, ni des
composants UI. Les imports entre modules passent par leurs contrats
d'application publics afin d'éviter les cycles.

Les Server Components sont la valeur par défaut. Ils appellent les services
côté serveur directement; ils ne passent pas par un Route Handler interne.
Les Client Components sont limités aux interactions qui nécessitent un état,
des événements ou des API du navigateur. Les secrets et les adaptateurs
d'infrastructure ne sont jamais importés dans le graphe client.

Les Route Handlers sont réservés aux interfaces HTTP externes et suivent le
préfixe `/api/v1`. Les migrations PostgreSQL porteront les contraintes
d'intégrité et les transactions; les politiques RLS restent une frontière de
sécurité.

## Structure d'un module métier

Un module ne crée que les couches utiles à son premier cas d'utilisation :

```text
src/modules/<domaine>/
├── domain/              # entités et règles métier pures
├── application/         # services, cas d'utilisation et ports
├── infrastructure/      # dépôts et adaptateurs
├── presentation/        # composants propres au module, si nécessaire
└── schemas/             # schémas de validation, si nécessaire
```

Les responsabilités détaillées et les règles d'import sont décrites dans
[`src/modules/README.md`](../../src/modules/README.md).

## Évolutions différées

Les clients Supabase, migrations et tests de base de données seront introduits
dans NX-007 et NX-008. Les tests applicatifs, workflows CI et contrats OpenAPI
seront ajoutés dans les tickets correspondants, sans créer de couches ou
d'outils avant leur besoin.

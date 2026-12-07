# Développement Supabase local

## Prérequis et commandes

Docker doit être démarré. Depuis la racine du dépôt :

```bash
pnpm install --frozen-lockfile
pnpm exec supabase start
pnpm exec supabase status
```

Le stack local utilise PostgreSQL 17, Supabase Auth, PostgREST, Storage, Studio
et Mailpit. Les ports sont définis dans `supabase/config.jsonc` :

| Service                    | URL locale               |
| -------------------------- | ------------------------ |
| API, Auth, REST et Storage | `http://127.0.0.1:54321` |
| PostgreSQL                 | `127.0.0.1:54322`        |
| Supabase Studio            | `http://127.0.0.1:54323` |
| Mailpit                    | `http://127.0.0.1:54324` |

Pour l'application Next.js, copier `.env.example` vers `.env.local`, puis
renseigner `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` avec uniquement la clé
publishable du stack local. Pour éviter d'afficher les autres clés locales,
extraire seulement la clé publique :

```bash
pnpm exec supabase status --output json | jq -r '.PUBLISHABLE_KEY'
```

Ne pas copier `SECRET_KEY`, `SERVICE_ROLE_KEY` ou `JWT_SECRET` dans
`.env.local`, dans une variable `NEXT_PUBLIC_` ou dans le dépôt. La sortie
complète de `supabase status` contient des clés de développement locales et ne
doit pas être partagée.

## Authentification par email

La confirmation des adresses email est activée dans la configuration locale.
Les emails générés par Auth sont interceptés par Mailpit et ne sont pas envoyés
à un fournisseur externe. Ouvrir `http://127.0.0.1:54324` pour consulter les
messages de test.

Les redirections locales autorisées sont limitées aux origines HTTP de
`localhost:3000` et `127.0.0.1:3000`. Si Next.js utilise un autre port,
l'ajouter explicitement à `auth.additional_redirect_urls` avant de redémarrer
Supabase.

## Contrôles utiles

```bash
pnpm exec supabase db query --read-only "select current_setting('server_version')"
pnpm db:seed
pnpm test:db
pnpm exec supabase db lint --schema public,private --fail-on error
pnpm db:types:check
pnpm db:validate
curl -fsS http://127.0.0.1:54321/auth/v1/health
curl -fsS http://127.0.0.1:54321/storage/v1/status
curl -fsS http://127.0.0.1:54321/rest/v1/
```

Le seed contient uniquement des références fictives marquées « démo » et des
rôles, sans créer de comptes utilisateurs. Il est idempotent et lancé par
`supabase db reset` local; cette commande réinitialise toutefois la base et ne
doit être utilisée que lorsque ses données peuvent être perdues.

`pnpm test:unit` vérifie la validation de la configuration Supabase.
`pnpm test:db` réapplique deux fois le seed, puis exécute les tests SQL de contraintes,
triggers, RLS et Storage avec des UUID fictifs dans des transactions annulées.
Le script exige un seul stack Supabase local actif; `pnpm test` lance les deux
ensembles de tests. `pnpm db:types` régénère les types depuis le schéma local;
`pnpm db:types:check` détecte les types obsolètes sans modifier le fichier.
`pnpm db:validate` combine seed, tests SQL, lint et vérification des types.

Arrêter les services sans supprimer les volumes de données :

```bash
pnpm exec supabase stop
```

Ne pas utiliser `supabase stop --no-backup` ni `supabase db reset` sur un
environnement contenant des données à conserver.

# Suivi opérationnel du Sprint 0

Ce suivi reflète la branche locale `develop` après intégration du Sprint 0.
La fusion n'a pas été poussée vers le dépôt distant.

## État des tickets

| Ticket          | État     | Notes                                                                                               |
| --------------- | -------- | --------------------------------------------------------------------------------------------------- |
| NX-002 à NX-005 | Terminés | TypeScript, interface, architecture et documentation de base présents dans `develop`.               |
| NX-006          | Terminé  | Interface et photo d'accueil intégrées après confirmation du responsable.                           |
| NX-007          | Terminé  | CLI, services locaux, clients et documentation configurés et vérifiés.                              |
| NX-008          | Terminé  | Schéma, contraintes, RLS, Storage, seed fictif, validation locale et types générés vérifiés.        |
| NX-009          | Terminé  | Tests unitaires et SQL automatisés passent sur Supabase local.                                      |
| NX-010          | Terminé  | CI configurée; OpenNext build et preview Worker réussis avec Cache Components désactivé.            |
| NX-011          | Terminé  | Audit local effectué; limites restantes documentées, aucun déploiement ou workflow distant exécuté. |

## NX-007.1 — Supabase local

- La CLI Supabase `3.5.0` est épinglée comme dépendance de développement.
- `supabase/config.jsonc` a été créé sans remplacer de configuration existante.
- PostgreSQL `17.12`, Auth, Storage, PostgREST, Studio et Mailpit démarrent
  localement avec Docker.
- Les endpoints Auth, Storage, REST et Mailpit répondent; une requête SQL
  en lecture seule confirme la connexion PostgreSQL.
- Le seed contient uniquement des références fictives et des rôles; il ne crée
  aucun compte utilisateur.
- Aucun secret de statut local n'est versionné. Aucune base n'a été réinitialisée.

Commandes locales :

```bash
pnpm exec supabase start
pnpm exec supabase status
pnpm exec supabase stop
```

Le service SMTP local est Mailpit; aucun email réel n'est envoyé.

## NX-007.2 — Clients Supabase

- `@supabase/supabase-js`, `@supabase/ssr` et Zod sont installés.
- Le client navigateur et le client serveur sont séparés; le module serveur
  utilise la frontière `server-only` et les cookies asynchrones de Next.js.
- L'URL et la clé publishable sont validées avec Zod avant création d'un client.
- `.env.example` contient uniquement des variables publiques et des valeurs
  d'exemple; aucune clé `service_role` ou `SECRET_KEY` n'est utilisée.
- Le README décrit la configuration locale. La clé publishable est récupérée
  depuis la sortie de statut Supabase locale et placée uniquement dans
  `.env.local`.
- Vérifications : lint, typecheck, format et build réussis.

## NX-007.3 — Validation de l'environnement

- La configuration active les confirmations d'adresse email et route les
  messages du service local vers Mailpit; aucun SMTP de production ni envoi réel
  n'est configuré.
- PostgreSQL répond à une requête en lecture seule. Auth, Storage, PostgREST et
  Mailpit ont répondu avec HTTP 200 après redémarrage de la configuration.
- Le redémarrage a repris la base depuis sa sauvegarde locale; aucun reset n'a
  été exécuté.
- Le guide [Supabase local](database/local-development.md) documente les
  commandes, URLs, variables publiques et précautions sur les clés locales.

## NX-008.1 — Référentiels et identité

- La migration `identity_and_reference_schema` définit les référentiels
  catégories et localités, les profils liés à `auth.users`, les rôles et
  associations multi-rôles, les profils professionnels, compétences et liens
  profil-compétence.
- Les UUID métier sont générés en base; `profiles.id` est l'identifiant Auth.
- Cette migration est validée séparément sur un PostgreSQL temporaire jetable.
  Elle n'a pas encore été appliquée au stack local persistant; les migrations
  seront appliquées ensemble une fois les couches dépendantes écrites.

## NX-008.2 — Jobs

- La migration `jobs_schema` ajoute les sept tables Companies et Jobs prévues
  par le dictionnaire, sans ajouter les contraintes non spécifiées par les
  migrations de base.
- Elle a été exécutée après l'identité sur un PostgreSQL jetable; les sept
  tables sont présentes et les clés étrangères se résolvent.

## NX-008.3 — Services et Business

- La migration `services_and_business_schema` crée d'abord les prospects et
  leurs activités, puis les demandes, propositions, présélections, attributions,
  historiques, preuves de réalisation, accords et commissions/paiements.
- Les onze tables ajoutées correspondent au dictionnaire V4; la création a été
  vérifiée après les migrations Identity et Jobs sur PostgreSQL jetable.

## NX-008.4 — Career et Administration

- La migration `career_and_administration_schema` ajoute les six tables Career
  et les quatre tables Administration décrites dans le dictionnaire V4.
- Les quatre migrations de domaines s'appliquent dans l'ordre et créent les
  36 tables sur PostgreSQL jetable. Le passeport professionnel reste une
  projection; aucune table de passeport dupliquée n'est ajoutée.
- Les références métier restent non publiées par défaut; les politiques et
  contraintes de sécurité sont traitées dans les étapes dédiées suivantes.

## NX-008.5 — Contraintes et index

- La migration `constraints_and_indexes` ajoute les codes de rôles autorisés,
  les statuts vérifiés, les montants/dates valides, les contraintes d'unicité
  et de cohérence entre propositions, demandes et attributions.
- Les index couvrent les filtres Jobs/Services et quelques recherches; les
  triggers maintiennent `updated_at` et vérifient les invariants de référence
  et d'accord commercial.
- Les migrations de schéma et de contraintes ont été appliquées ensemble sur
  PostgreSQL jetable. Des tests avec données fictives ont vérifié le rejet de
  valeurs invalides, les doublons et les règles de références.

## NX-008.6 — RLS et Storage

- RLS est activée sur les 36 tables publiques. Les droits SQL sont accordés
  explicitement; les colonnes d'identification interne sont exclues des lectures
  publiques lorsque les données sont exposées.
- Les données personnelles et éléments Career non publics restent réservés au
  titulaire et aux accès explicitement autorisés. Formation, expériences et
  portfolio ne sont publics que si le profil l'est; les objectifs de carrière
  restent privés dans tous les cas. Les rôles ne sont pas modifiables par les
  utilisateurs.
- Les buckets `profile-avatars`, `professional-documents`, `service-evidence`
  et `commercial-agreements` sont privés. Les accès Storage sont limités aux
  objets sous le dossier UUID de l'utilisateur connecté.
- La chaîne des six migrations a été appliquée au Supabase local sans reset.
  Les tests `supabase/tests/rls.sql` utilisent des comptes fictifs et une
  transaction annulée; ils couvrent les lectures publiques, propriétaire,
  tiers et administrateur, les modifications de privilèges et l'isolation
  des fichiers.
- Vérifications : 36/36 tables publiques avec RLS, quatre buckets privés,
  tests SQL réussis et `supabase db lint --schema public,private --fail-on error`
  sans erreur.
- Le seed et la génération des types sont finalisés dans NX-008.7; les tests
  automatisés plus larges relèvent de NX-009.

## NX-009 — Tests automatisés

- `supabase/tests/constraints.sql` vérifie les contraintes des rôles, profils,
  salaires, budgets, propositions, présélections, attributions et références,
  ainsi que les triggers d'accord commercial et de mise à jour des profils.
- `supabase/tests/rls.sql` vérifie les accès anonymes, propriétaires, tiers et
  administrateurs, les restrictions de colonnes et rôles, et l'isolation
  Storage.
- `tests/supabase-env.test.mjs` couvre la configuration valide et les cas
  d'URL ou de clé absentes/invalides avec le runner natif Node, sans dépendance
  de test supplémentaire.
- `pnpm test:db` applique deux fois le seed fictif, puis lance les deux fichiers
  SQL dans des transactions annulées sur Supabase local. Les erreurs attendues
  sont contrôlées par leur code SQLSTATE; tout échec arrête la commande.
- `pnpm test` exécute les tests unitaires et SQL. Le lint DB, formatage,
  ESLint, typecheck et build restent des contrôles distincts; la CI est NX-010.
- Les tests couvrent les composants d'infrastructure présents au Sprint 0;
  aucun parcours d'authentification ou de profil du Sprint 1 n'est encore
  implémenté ni revendiqué comme testé.

## NX-008.7 — Seed, validation et types

- `supabase/seed.sql` fournit des rôles et références locales marquées
  « démo », sans comptes Auth, enregistrements utilisateur ou données réelles.
  Les insertions sont idempotentes sur des UUID fixes.
- La configuration Supabase exécute ce seed lors du reset local. `pnpm test:db`
  applique le seed deux fois puis exécute les assertions SQL RLS avec des
  utilisateurs fictifs; les données de test sont annulées.
- `pnpm db:validate` regroupe le seed, les tests, le lint public/privé et la
  vérification de fraîcheur des types. `pnpm db:types` régénère
  `src/lib/supabase/database.types.ts` à partir du schéma public local.
- Les clients Supabase navigateur et serveur utilisent maintenant le type
  `Database` généré. Validation locale : tests SQL réussis, `supabase db lint`
  sans erreur et types alignés avec le schéma.

## NX-010 — CI et test d'hébergement

- `.github/workflows/ci.yml` exécute les contrôles qualité, tests unitaires,
  validation Supabase locale et build d'hébergement sur push et pull request.
  Les permissions GitHub sont limitées à la lecture; aucun secret ni
  déploiement n'est configuré.
- `@opennextjs/cloudflare` `1.20.20` accepte Next.js `16.5.0`; le build
  OpenNext génère bien le Worker. `pnpm hosting:build` réussit localement.
- Lors du premier essai via `opennextjs-cloudflare preview`, la page
  d'accueil renvoyait HTTP 500 quand `cacheComponents` était activé. OpenNext
  signale que Cache Components n'est pas entièrement pris en charge sur
  Cloudflare; le suivi associé est [PR #1318](https://github.com/opennextjs/opennextjs-cloudflare/pull/1318).
- À la demande du responsable, l'essai est poursuivi avec `cacheComponents`
  désactivé dans `next.config.ts`. `partialPrefetching` est retiré également,
  car Next.js 16.5 le refuse sans Cache Components. Ce choix réduit les
  capacités de cache/pré-rendu partiel et doit être évalué par comparaison du
  rendu Worker avec `next start`.
- Après ce changement, `pnpm hosting:build` et le preview Worker local
  réussissent. La page d'accueil répond HTTP 200 et l'image
  `/images/home/home-hero.jpg` répond HTTP 200. Les textes principaux sont
  présents en mêmes nombres dans le HTML de `next start` et du Worker. Wrangler
  émet des avertissements `Request.cf` et utilise ses valeurs de remplacement
  locales; aucune erreur HTTP n'est observée.
- Wrangler `4.148.0` embarque workerd `1.20261006.1`, qui refuse une date de
  compatibilité après `2026-10-13`; cette date est conservée pour le preview
  local. Aucun déploiement Cloudflare n'a été tenté.
- Cloudflare recommande désormais vinext pour les nouvelles applications,
  mais celui-ci est en bêta. Il n'est pas adopté sans validation séparée de
  sa compatibilité.
- La validation NX-010 couvre le build et le preview Worker local; le workflow
  GitHub vérifie le build OpenNext, pas l'exécution Worker. Aucun déploiement
  Cloudflare n'a été tenté.

### Réactivation de Cache Components et Partial Prefetching

- Les deux options sont réactivées dans `next.config.ts`. Le HTTP 500 a été
  reproduit avec le cache par défaut d'OpenNext. Le cache basé sur Workers
  Static Assets sert maintenant les fichiers pré-rendus générés au build.
- L'accueil et le préchargement de segment renvoient HTTP 200 et le même contenu
  sur `next start` et sur le Worker local. La photo de l'accueil et les fichiers
  JavaScript et CSS répondent également en HTTP 200. Douze requêtes concurrentes
  renvoient le même HTML. Une URL inconnue et les quatre photos exclues par
  `public/.assetsignore` renvoient HTTP 404.
- Le dry-run Wrangler réussit avec le cache statique déjà préparé localement.

### Déploiement de staging

- L'environnement `staging` de `wrangler.jsonc` cible le Worker
  `nexora-staging`. `pnpm hosting:build --env staging` compile le Worker et
  `pnpm exec opennextjs-cloudflare deploy --env staging` prépare le cache
  statique et publie cet environnement.
- Le staging a été déployé sur `workers.dev`. Les contrôles distants ont
  confirmé un HTTP 200 pour l'accueil, le préchargement de segment, la photo
  d'accueil et les fichiers JavaScript et CSS. Le HTML servi correspond au
  HTML produit au build. Les quatre photos exclues et une route inconnue
  renvoient HTTP 404.

## NX-011 — Audit final et clôture

- Contrôles sur la branche consolidée : `pnpm format:check`, `pnpm lint`,
  `pnpm typecheck`, `pnpm test`, `pnpm db:validate`, `pnpm build` et
  `pnpm hosting:build` réussis. Le Worker local retourne HTTP 200; sa réponse
  principale et l'image d'accueil ont été comparées à Next.js local.
- Aucun document privé, PDF V4, fichier `.env` local ou clé privée n'est suivi
  dans `HEAD`. La recherche de motifs courants de secrets dans l'historique
  textuel accessible n'a rien trouvé; ce contrôle ciblé ne remplace pas un
  scanner spécialisé de secrets.
- `chris-database` a été intégrée à la branche de travail. L'ancienne branche
  publique `chris-ui` contient encore dans son historique des photos autres que
  celle autorisée pour la page d'accueil; aucune réécriture d'historique ou
  suppression distante n'a été faite.
- La branche d'intégration a été fusionnée localement dans `develop` au commit
  `6e3162a`. Aucun push, workflow GitHub distant ou déploiement n'a été exécuté.
- Aucun déploiement Cloudflare ni workflow GitHub distant n'a été exécuté.
  La CI locale est vérifiée par ses commandes, mais son exécution GitHub
  attendra une Pull Request.
- **Décision : Sprint 0 validé localement.** Le runtime Worker fonctionne dans
  le périmètre local essayé. Cloudflare et le logo restent soumis à validation
  avant une mise en production.

## Blocages et branches

- Les photos Jobs, Services, Career et Companies ne sont pas utilisées ou
  incluses dans cette branche. Les commits historiques contenant ces fichiers
  restent toutefois accessibles sur l'ancienne branche publique `chris-ui`.
- Le Sprint 1 attend la validation du responsable. Le push et le workflow
  distant restent à lancer selon le processus de revue du dépôt.

La branche de consolidation a été créée depuis `develop` local (`e1ec2e8`) et
les tickets NX-007 à NX-010 ont été intégrés depuis `chris-database`.

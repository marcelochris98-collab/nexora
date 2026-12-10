# Suivi du Sprint 1

| Étape | Périmètre                                  | État              |
| ----- | ------------------------------------------ | ----------------- |
| S1-01 | Inscription et vérification e-mail         | Vérifiée en local |
| S1-02 | Connexion et sessions                      | Vérifiée en local |
| S1-03 | Réinitialisation du mot de passe           | Vérifiée en local |
| S1-04 | Rôles, permissions et sécurité             | Vérifiée en local |
| S1-05 | Espace utilisateur et profil professionnel | Vérifiée en local |
| S1-06 | Tests et validation finale                 | Vérifiée en local |

## S1-01 — Inscription et vérification e-mail

- `/inscription` utilise React Hook Form et Zod. Les actions serveur vérifient
  également les données avant tout appel à Supabase Auth.
- La création du compte, du profil de base, des rôles et de la trace d'acceptation
  se fait dans une transaction PostgreSQL. Seuls `CANDIDATE`, `PROVIDER` et
  `CLIENT` sont proposés et attribuables lors de cette inscription. Les clés
  du profil et des associations protègent contre les doublons.
- `/verification-email` vérifie un code à six chiffres envoyé par Supabase
  Auth, affiche les erreurs et permet de demander un nouveau code. L'adresse
  e-mail et le code restent hors de l'URL. Mailpit intercepte les messages.
- Les tests SQL couvrent le profil unique, le consentement versionné, les rôles
  privés refusés et l'impossibilité d'attribuer un rôle en modifiant les
  métadonnées après inscription. Les assertions RLS de comptage administratif
  ciblent leurs propres profils de test.

### Recette locale

1. Démarrer Supabase local et configurer `.env.local` selon le
   [guide Supabase](database/local-development.md).
2. Lancer `pnpm dev`, ouvrir `/inscription` et utiliser une adresse de test.
3. Ouvrir [Mailpit en local](http://127.0.0.1:54324), saisir sur
   `/verification-email` l'adresse utilisée et le code du dernier message.
4. Pour tester le renvoi après une inscription, attendre au moins le délai
   minimum configuré dans Supabase Auth avant de demander un autre code.

Le parcours a été essayé dans Chromium à 390 et 1 280 px. Le formulaire
invalide, l'inscription, l'e-mail reçu, le renvoi, le rejet d'un mauvais code et
la confirmation ont été vérifiés. La base locale contenait un seul compte,
un profil, une acceptation et les deux rôles demandés pour le compte fictif
confirmé.

`pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`,
`pnpm typecheck`, `pnpm test`, `pnpm db:validate` et
`pnpm hosting:build --env staging` ont réussi. Le Worker local a servi
l'accueil et les deux nouvelles pages en HTTP 200.

### Avant une ouverture au public

- Les actions S1-01 exigent un endpoint Supabase local. Le texte et la version
  `local-test-v1` concernent l'essai avec des données fictives. L'ouverture
  publique nécessite des CGU approuvées et leur version de référence.
- Pour Brevo, utiliser la configuration SMTP de Supabase Auth dans
  l'environnement autorisé, avec un expéditeur approuvé et le modèle
  `supabase/templates/confirmation.html`. Mailpit reste le transport local.
  Aucun SMTP Brevo ni envoi réel n'a été activé.

## S1-02 — Connexion et sessions

- `/connexion` valide les identifiants et connecte l'utilisateur via Supabase.
  La destination après connexion est `/espace`.
- Le proxy renouvelle les cookies Supabase sur les routes privées et marque
  ces réponses comme privées. La page `/espace` vérifie ensuite l'utilisateur
  auprès de Supabase avant d'afficher ses données. La déconnexion termine
  la session du navigateur courant.
- Les tests unitaires, ESLint, TypeScript et `pnpm build` ont réussi. La
  recette Chromium a vérifié le refus d'accès anonyme, l'erreur sur mot de
  passe incorrect, la connexion malgré une destination externe fournie, la
  persistance après actualisation, le renouvellement d'une session dont
  l'expiration en cookie est dépassée, la déconnexion et le refus d'un cookie
  invalide.

## S1-03 — Réinitialisation du mot de passe

- `/mot-de-passe-oublie` renvoie le même message pour toute adresse au format
  valide. Mailpit reçoit le lien quand Supabase trouve un compte concerné.
- Le jeton se trouve dans le fragment du lien et est envoyé au serveur avec
  le formulaire. Supabase le vérifie et le consomme avant le changement du
  mot de passe. La session de récupération reste en mémoire côté serveur.
- Les tests unitaires, le lint, TypeScript, le build et le parcours Chromium
  ont réussi. Le test a ouvert un vrai lien Mailpit, rejeté un jeton invalide
  puis un jeton déjà utilisé et confirmé que le nouveau mot de passe permet
  de se reconnecter.

## S1-04 — Rôles, permissions et sécurité

- `/admin` vérifie le rôle `ADMIN` en base et exige un facteur TOTP vérifié
  avec une session au niveau `aal2`. Le reste des fonctionnalités
  administratives sera développé dans les sprints concernés.
- Les politiques administratives SQL imposent aussi `aal2` et vérifient qu'un
  facteur TOTP reste actif. Le recrutement et la modération ne sont pas
  accessibles par auto-attribution.
- Les attributions et retraits de rôle, les changements de mot de passe et
  les vérifications et retraits de facteurs sont audités sans enregistrer
  de code TOTP, de clé ni de mot de passe.
- Les tests RLS, ESLint, TypeScript et le build ont réussi. La recette
  Chromium a vérifié que le compte standard est refusé, qu'un administrateur
  sans TOTP doit configurer un facteur, que le mauvais code est refusé, que
  le bon code donne accès et qu'une nouvelle session redemande le TOTP.

## S1-05 — Espace utilisateur et profil professionnel

- `/espace` donne accès au profil et aux paramètres. Jobs, Services et Career
  renvoient à leur présentation sur l'accueil et sont indiqués comme à venir.
- `/profil` permet au titulaire de modifier ses informations, sa localité et
  les données de son profil professionnel. Une transaction met à jour le
  profil unique et ses compétences sans doublons. La visibilité par défaut
  est privée. La photo est stockée dans un bucket privé et affichée par une
  URL signée valable cinq minutes.
- `/parametres` permet de confirmer un changement d'adresse depuis les deux
  boîtes e-mail, de changer le mot de passe avec le mot de passe actuel et
  d'enregistrer une demande de suppression. La demande est idempotente et
  isolée par RLS. Le traitement des suppressions attend la politique de
  conservation validée.
- Les tests SQL, unitaires, ESLint, TypeScript et le build ont réussi. La
  recette Chromium a vérifié la persistance des modifications, le passage à
  la visibilité publique, la photo privée, le mot de passe, les deux liens
  Mailpit et l'enregistrement de la demande de suppression.

## S1-06 — Recette du sprint

Avec Supabase local, Mailpit et Google Chrome disponibles, exécuter :

```bash
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm db:validate
pnpm test:integration
pnpm build
pnpm test:e2e
pnpm hosting:build --env staging
```

La suite d'intégration utilise la clé publishable du stack local. La suite
navigateur démarre Next.js sur le port `31331` et utilise des adresses fictives
dans Mailpit. Le rôle administrateur temporaire est retiré à la fin de son
test. Les autres comptes créés sont des données fictives de recette. Le
workflow GitHub démarre son propre Supabase avec les migrations du dépôt,
construit l'application et exécute les deux suites.

La recette a validé 13 tests unitaires, les tests SQL (dont les politiques RLS
et le refus d’un ancien jeton `aal2` après retrait du facteur), 2 tests
d’intégration et 2 parcours Chrome. Le parcours utilisateur commence à
390 px et se poursuit à 1 280 px. Sur le formulaire d’inscription avec erreurs,
l’analyse axe des règles WCAG 2.0 et 2.1 A et AA n’a signalé aucune violation.
Le build OpenNext staging conserve Cache Components et le pré-rendu partiel.
Dans le Worker local, l’accueil et les formulaires publics testés répondent
en HTTP 200. Les quatre routes privées redirigent les visiteurs anonymes vers
la connexion. Chrome a aussi validé l'inscription, la confirmation par code
Mailpit et l'ouverture de l'espace connecté sur ce Worker. OpenNext signale
un support partiel de Cache Components.

L’ouverture au public reste conditionnée à la validation des CGU, à la
configuration de Brevo et à une recette sur un environnement Supabase distant
autorisé. Le traitement des demandes de suppression attend la politique de
conservation. La publication sur Cloudflare se fera manuellement après
validation.

## S1-UI-01 — Interfaces d’authentification plein écran

Le layout partagé sert les cinq routes publiques d’authentification. Sur
ordinateur, la photographie approuvée et l’identité Nexora occupent la
moitié gauche, tandis que le formulaire occupe la zone blanche à droite.
Sur mobile et tablette, le lien de retour, le logo et le formulaire
occupent la page blanche. La photo est chargée à partir de 1024 px.

`/connexion` renvoie à l’accueil via le lien du haut. `/inscription`,
`/verification-email`, `/mot-de-passe-oublie` et `/reinitialisation`
renvoient à `/connexion`. Les détails sont consignés dans les
[consignes d’identité visuelle](design/brand-guidelines.md).

Le formulaire de connexion conserve l’accès à la récupération, à
l’inscription et à la vérification e-mail. Le bouton émeraude pleine
largeur et le séparateur structurent l’accès à ces parcours.

L’inscription présente trois cartes Candidat, Prestataire et Client
sélectionnables simultanément. Le formulaire conserve le consentement à
l’essai local, les indications Mailpit et l’accès au parcours de vérification.

La recette plein écran couvre les cinq routes de 360 × 640 à 1920 × 1080.
Elle vérifie les deux colonnes et les requêtes photo à 1023 et 1024 px,
les liens de retour au clavier, l’expiration du code de vérification et le
retour à la connexion après la réinitialisation. `pnpm test:e2e` produit
une capture de la connexion et de l’inscription à chacune des sept tailles
de référence.

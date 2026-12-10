# Suivi du Sprint 2 — Jobs

## S2-01 — Entreprises, référentiels et sources

`/admin` ouvre les référentiels Jobs après vérification du rôle ADMIN et
d’un facteur TOTP. La navigation dédiée regroupe les écrans suivants.

| Route                     | Gestion                                                             |
| ------------------------- | ------------------------------------------------------------------- |
| `/admin/jobs/entreprises` | Fiches, sites officiels, rattachements et état de vérification      |
| `/admin/jobs/categories`  | Catégories actives ou inactives et hiérarchie                       |
| `/admin/jobs/localites`   | Villes, régions et localités parentes                               |
| `/admin/jobs/sources`     | Origine, URL, autorisation et activation des sources                |
| `/admin/jobs/canaux`      | Canaux officiels, candidatures spontanées et preuve de vérification |
| `/admin/jobs/membres`     | Rattachements des comptes existants aux entreprises                 |

Les listes proposent une recherche, un filtre et des pages de douze
fiches. Les formulaires utilisent des suggestions de rattachement et
acceptent également l’identifiant exact d’une fiche. Le menu se replie
sur mobile. Un compte rattaché à une entreprise ne reçoit aucune
permission de publication.

Une vérification est une confirmation de l’administrateur. Pour un
canal de candidature, elle exige l’URL de la preuve et une URL officielle
ou une adresse e-mail. Les modifications sans nouvelle confirmation
retirent la date de vérification. Les candidatures spontanées sont
initialement à renseigner comme non confirmées. Les codes de source et
d’autorisation sont ceux du référentiel, dont `MANUAL` et `AUTHORIZED`
dans le jeu fictif local. L’activation d’une source est indépendante
du constat d’autorisation.

Les lectures administratives et les écritures passent par les politiques
RLS de la session. Les journaux de modification excluent l’adresse e-mail
des canaux. Les catégories et localités ne peuvent former de cycle.

### Recette locale

`pnpm test:db` vérifie les refus d’accès, les six référentiels, les
preuves et le journal. `pnpm test:e2e` vérifie le parcours TOTP,
les formulaires, la persistance, la pagination et la navigation mobile.
La suite génère les captures `jobs-entreprises-1440x900.png`,
`jobs-sources-1440x900.png` et `jobs-formulaire-390x844.png` dans
`test-results/`. Les fiches de recette utilisent des données fictives.

La configuration Cloudflare et la CI existantes restent en place.
La mise à jour du staging est prévue lors de la recette S2-06 après
validation. Les photographies Jobs et Entreprises restent locales en
attendant la confirmation des droits de publication.

## S2-02 — Administration et modération des offres

| Route                      | Gestion                                                                                         |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| `/admin/jobs/offres`       | Indicateurs issus de PostgreSQL, recherche, filtre, pagination, brouillon, aperçu et historique |
| `/admin/jobs/signalements` | File des signalements d’offres, lien vers l’annonce et décision motivée si nécessaire           |

Les fonctions SQL de modération exigent le rôle ADMIN, le niveau AAL2
et un facteur TOTP vérifié. Elles contrôlent la version de l’offre et
écrivent l’historique de statut et le journal dans la même transaction.

Une offre démarre en brouillon. Elle passe en vérification avant de pouvoir
être publiée. La vérification exige une source active et autorisée, une URL
de preuve et un lien officiel de candidature. Si l’offre est rattachée à
une entreprise, le lien doit correspondre à un canal vérifié de celle-ci.
Le rejet demande un motif. La suspension retire immédiatement l’offre de
la consultation publique.

Une offre publiée peut être suspendue avant modification. L’expiration
coupe automatiquement l’accès public à la date limite, même si le statut
enregistré est encore `PUBLISHED`. L’administrateur peut constater
l’expiration puis soumettre l’offre à une nouvelle vérification. Toute
modification exige un nouveau contrôle avant publication. L’archivage
clôt les offres retirées ou en préparation.

Les dates de publication sont enregistrées lors de la décision. Les
dates d’expiration sont saisies à l’heure de Douala. Les montants
sont facultatifs et exprimés en FCFA. Les compétences et exigences
utilisent le champ existant du dictionnaire. Les signalements d’offres
peuvent être traités ou classés, avec journalisation de la décision.

La suite SQL vérifie les transitions, la date d’expiration, la fermeture
des accès administratifs et l’audit. La suite Chrome exerce le brouillon,
la modification, le rejet, la vérification, la publication et la suspension,
puis traite un signalement fictif.

## S2-03 — Accueil, catalogue et détail des offres

| Route                   | Fonction                                                               |
| ----------------------- | ---------------------------------------------------------------------- |
| `/`                     | Recherche, dernières offres, domaines et villes issus de PostgreSQL    |
| `/jobs` et `/stages`    | Catalogue public, tri, filtres dans l’URL et pagination côté serveur   |
| `/jobs/[slug]`          | Fiche publique de l’offre, informations disponibles et signalement     |
| `/jobs/[slug]/postuler` | Vérification de la disponibilité et redirection vers le canal officiel |

Le catalogue affiche douze offres par page. La recherche initiale porte sur
l’intitulé et la ville. Les filtres se replient dans un dialogue sur mobile.
Une date de publication effective est exigée. PostgreSQL retire les offres
expirées de la consultation publique. Le lien de candidature revérifie la
disponibilité et la preuve de vérification avant chaque redirection.

Le signalement demande un compte confirmé et actif. Un compte peut avoir
un signalement ouvert par offre. La file administrative de S2-02 permet
de le traiter. La recherche avancée relève de S2-04. Les favoris et
l’annuaire des entreprises relèvent de S2-05.

L’accueil utilise la photographie approuvée. Les pages Jobs et Stages
utilisent un fond vert profond en attendant la confirmation des droits
de publication de leur photographie. En local, la commande
`NEXORA_LOCAL_JOBS_PHOTO=1 pnpm dev` permet de prévisualiser cette ressource.

`pnpm test:db` couvre la visibilité des offres, l’accès aux canaux
officiels et les permissions de signalement. Le parcours Chrome vérifie
la recherche, la pagination, les filtres clavier sur mobile, la candidature
et l’indisponibilité après expiration. Les captures de l’accueil, du catalogue
et du détail en 1440 × 900 ainsi que des stages en 390 × 844 sont produites
dans `test-results/` avec des données fictives.

## S2-04 — Recherche et filtres avancés

Le formulaire de l’accueil transmet les mots-clés et la ville au catalogue
`/jobs`. La recherche plein texte PostgreSQL couvre l’intitulé, l’entreprise,
la description, les compétences et exigences ainsi que le domaine. Le tri par
pertinence privilégie l’intitulé. `pg_trgm` tolère certaines fautes dans un mot
de l’intitulé. Le catalogue propose aussi le tri par publication et par date
limite.

Sur `/jobs` et `/stages`, les filtres sont combinables et restent dans l’URL.
Chaque pastille retire un filtre et ramène à la première page. La barre de
recherche, le tri, la réinitialisation et le panneau mobile partagent cet état.
PostgreSQL calcule le total avant de renvoyer les douze offres de la page.
Les offres expirées, futures ou sans publication effective sont écartées.

Le filtre d’expérience sélectionne les offres compatibles avec le niveau
choisi. Junior inclut les offres accessibles sans expérience. Un niveau
inconnu est proposé séparément. Le filtre de rémunération compare le montant
recherché à la borne haute déclarée en FCFA, ou au seul montant déclaré.
La période reste celle de l’offre et ne fait pas l’objet d’une conversion.

`pnpm test:db` vérifie la recherche multi-champs, les tris, les cinq niveaux
d’expérience, l’expiration, le cumul des filtres et le total hors pagination.
Le parcours Chrome « l’accueil et le catalogue Jobs » vérifie ces filtres
dans l’interface, leur persistance au rechargement, le retrait par pastille,
la réinitialisation et le panneau mobile. Il enregistre les captures
`jobs-recherche-1440x900.png` et `jobs-filtres-390x844.png` sous `test-results/`.

## S2-05 — Favoris et annuaire des candidatures spontanées

Le bouton de favoris des cartes et des fiches enregistre l’offre pour
le compte connecté. Le retour après connexion accepte uniquement les routes
internes de l’accueil et des pages Jobs concernées. `/favoris` affiche les
offres enregistrées. Une offre sortie du catalogue reste retirable et apparaît
avec la mention « Offre indisponible ». Les politiques RLS limitent la lecture,
l’ajout et le retrait au propriétaire. La clé primaire empêche les doublons.

`/entreprises` recherche les fiches confirmées par nom, domaine et ville.
`/entreprises/[slug]` présente les informations professionnelles, les offres
publiées disponibles et les liens officiels vérifiés. L’annuaire ne montre
aucune adresse e-mail, preuve interne ou donnée de prospection. Un canal doit
avoir une date de vérification et une URL de preuve. En cas d’absence de
confirmation ou de conflit entre plusieurs canaux vérifiés, la fiche affiche
« Acceptation non confirmée ». Un canal vérifié par e-mail peut informer le
statut sans rendre cette adresse publique.

La photo Companies est disponible en prévisualisation locale avec
`NEXORA_LOCAL_COMPANIES_PHOTO=1 pnpm dev`. Le hero utilise un fond vert
en production selon le statut des droits de cette photographie.

La suite SQL vérifie l’isolation des favoris ainsi que les statuts, la
vérification et la confidentialité de l’annuaire. Le parcours Chrome
« les favoris et l’annuaire des candidatures spontanées » vérifie la recherche,
le retour après connexion, la persistance, l’expiration et le retrait d’un
favori, ainsi que la fiche mobile. Ses captures sont enregistrées sous
`test-results/`.

## S2-06 — Recette fonctionnelle, visuelle et staging

La suite SQL contrôle les contraintes et les politiques RLS, la publication
et l’expiration, la recherche, l’isolation des favoris et les canaux de
l’annuaire. Les parcours navigateur couvrent la création et la modération
des offres, les candidatures externes, les signalements et la régression
des écrans et des fonctionnalités d’identité du Sprint 1.

La suite Chrome produit une matrice de 60 captures avec des données fictives.
Elle couvre l’accueil, Jobs, Stages, le détail d’une offre, les favoris,
l’annuaire, la fiche entreprise, l’administration, la connexion et
l’inscription. Chaque écran est capturé à 1920 × 1080, 1440 × 900,
1366 × 768, 768 × 1024, 390 × 844 et 360 × 640. Les PNG aux dimensions
exactes se trouvent dans les sous-dossiers `recette-sprint-2/` de
`test-results/`. Les parcours conservent également des captures pleine page
et des captures d’interactions. La recette vérifie les débordements
horizontaux et les images visibles à chaque taille. Les audits axe couvrent
les vues de recette à 1440 et 360 px. Les interactions clavier sont vérifiées
dans les parcours dédiés. La comparaison utilise les règles graphiques du
projet et les références locales disponibles.

`pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`,
`pnpm test:db`, `pnpm test:integration` et les sept tests de `pnpm test:e2e`
ont réussi localement. Turbopack a été bloqué par l’ouverture d’un port
pendant la compilation CSS. La recette a utilisé le build Webpack, avec
Tailwind compilé à partir du chargeur installé. OpenNext a généré le Worker
staging à partir de ce build avec `--skipNextBuild`. La prévisualisation
OpenNext locale a servi en HTTP 200 l’accueil, Jobs, Stages, l’annuaire,
la connexion et l’inscription avec l’en-tête de non-indexation.

Le Worker de staging demande une authentification HTTP sur HTTPS, y compris
pour les fichiers statiques. L’identifiant est `staging`. Le mot de passe
aléatoire doit être fourni au Worker via le secret `STAGING_PASSWORD`.
Le Worker refuse les requêtes si le secret est absent. Ses réponses portent
l’en-tête `X-Robots-Tag: noindex, nofollow`.

Avant la mise à jour, vérifier que le projet Supabase est dédié à la recette
et contient uniquement des données fictives. Le build OpenNext doit cibler
l’environnement `staging` pour activer le traitement des fichiers statiques
par le Worker. La recette distante vérifie le commit déployé, le refus des
visiteurs anonymes et les parcours principaux avec le compte de recette.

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

# Suivi du Sprint 3 — Services

## S3-01 — Fondations et permissions

La migration `20261215190000_service_foundations.sql` complète les tables
Services et Business existantes. Elle impose le XAF pour les demandes et les
attributions, l’unicité d’une proposition par prestataire et par demande, et
l’interdiction de proposer sur sa propre demande. Elle réutilise les
contraintes de montants, de budget, de rattachement et d’attribution active
unique. Le contrôle des insertions de propositions verrouille la demande en
lecture le temps de vérifier qu’elle est ouverte.

| Action                         | Conditions et transition                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Créer ou modifier un brouillon | Compte actif et confirmé, rôle `CLIENT`, demande propre                                                                   |
| Soumettre                      | Client propriétaire, `DRAFT` → `SUBMITTED`                                                                                |
| Publier ou rejeter             | `ADMIN` actif et confirmé, session AAL2 et TOTP vérifié, `SUBMITTED` → `OPEN` ou `REJECTED`                               |
| Proposer                       | Compte actif et confirmé, rôle `PROVIDER`, profil professionnel propre, demande ouverte d’un tiers, création en `PENDING` |
| Retirer une proposition        | Prestataire propriétaire actif et confirmé, `PENDING` → `WITHDRAWN`                                                       |

La publication renseigne sa date. Un rejet exige un motif. Les opérations
`transition_service_request` et `withdraw_service_proposal` vérifient la
session en base. Les transitions de demande sont historisées. Elles et le
retrait d’une proposition produisent une entrée d’audit dans la même
transaction, avec les statuts et sans recopier les coordonnées. Les statuts ne
sont accessibles en écriture directe ni depuis les clients ni depuis les
comptes administratifs. Le rôle `MODERATOR` seul ne donne pas accès aux
opérations réservées à `ADMIN`.

La lecture publique est limitée aux demandes ouvertes et aux colonnes de
catalogue. Les propositions sont réservées au prestataire, au client de la
demande et à l’administration habilitée. L’accès aux attributions et à
l’historique reste réservé aux parties autorisées et à l’administration.
La présélection et l’attribution transactionnelle sont prévues en S3-05.
L’écriture des confirmations de réalisation sera ouverte au Sprint 4.

`pnpm test:db` inclut les assertions pgTAP de `service-foundations.sql`.
`pnpm db:types` régénère le contrat TypeScript des opérations introduites.
Les parcours utilisateur et les captures Services commencent avec les
interfaces des prochains tickets.

## S3-02 — Dépôt et modération des demandes clients

| Route                                | Accès et usage                                  |
| ------------------------------------ | ----------------------------------------------- |
| `/services/nouvelle-demande`         | Dépôt par un client actif et confirmé           |
| `/espace/mes-demandes`               | Liste et filtres des demandes du client         |
| `/espace/mes-demandes/[id]`          | Fiche et historique de la demande du client     |
| `/espace/mes-demandes/[id]/modifier` | Modification ou soumission de son brouillon     |
| `/admin/services/demandes`           | Recherche, filtres et pagination administratifs |
| `/admin/services/demandes/[id]`      | Aperçu, historique, publication et rejet        |

Le formulaire présente le besoin, le budget, le profil recherché et un aperçu
avant enregistrement. Le titre, la catégorie, la description et le mode de
travail sont requis. Le budget en XAF, le délai, la localisation, les livrables
et l’acceptation des débutants sont facultatifs. Le rattachement à une
entreprise est disponible quand l’utilisateur en est membre actif. La
soumission confirme que la demande part en vérification.

L’administration exige un compte `ADMIN` actif et confirmé, une session AAL2
et un facteur TOTP vérifié. Le bouton « Valider la demande » ouvre la
confirmation « Publier la demande ». La publication applique la transition
`SUBMITTED` → `OPEN`. Le rejet exige un motif visible par le client dans
l’historique.

La migration `20261216150000_client_service_requests.sql` introduit une vue
privée pour le suivi et les filtres et conserve la projection publique de
S3-01. Le nom du client dans la vue est réservé à l’administration habilitée.
`save_service_request` applique les politiques RLS de l’appelant, protège les
brouillons contre les modifications obsolètes et enregistre la dernière
version avec sa soumission dans la même transaction. Le retour vers
Nexora Services mène à la section de l’accueil général, disponible dès ce
ticket. La page Services et le catalogue sont prévus en S3-03.

Les assertions pgTAP sont exécutées par `pnpm test:db`. Le parcours Chrome
`pnpm test:e2e service-requests.spec.mjs` utilise des comptes fictifs locaux,
vérifie le retour après connexion, l’isolation entre clients, la validation du
budget, le MFA, les décisions et la visibilité publique. Il écrit les captures
dans `test-results/` aux six dimensions de la charte et effectue les contrôles
axe à 1440 et 360 px.

## S3-03 — Accueil Services et catalogue public

| Route                     | Usage                                          |
| ------------------------- | ---------------------------------------------- |
| `/services`               | Présentation, catégories, missions récentes    |
| `/services/missions`      | Catalogue, recherche, filtres, tri et pages    |
| `/services/missions/[id]` | Description et livrables d’une mission ouverte |

Les liens Services du site ouvrent ce nouvel espace. L’accueil général donne
accès aux missions et au dépôt d’une demande. Le lien Services dans le
formulaire de dépôt revient désormais à `/services`.

La migration `20261216170000_public_service_missions.sql` fournit une vue
publique limitée aux demandes `OPEN` et aux informations de mission. Elle
utilise les droits de lecture de la session. Les pages publiques lisent les
missions avec le client Supabase anonyme. La projection ne comprend ni
l'identité du client, ni les coordonnées de son profil, ni le rattachement
à une entreprise. La recherche utilise le plein texte PostgreSQL sur
l’intitulé, la description et la catégorie, avec la similarité `pg_trgm`
pour les recherches d’un mot dans l’intitulé.

Les filtres sont conservés dans l’URL. Pour une fourchette de budget, une
mission est retenue si son budget renseigné recoupe le filtre. Une borne
renseignée seule est traitée comme le montant connu. Un budget non renseigné
et une valeur de zéro restent distincts, comme les réponses oui, non et
non précisée pour les débutants. Le tri propose la récence, la pertinence
et l’échéance.

Le détail permet à un visiteur de se connecter avec un retour vers la
mission. Il explique les conditions de rôle et de profil au compte
connecté. L’envoi effectif des propositions est prévu en S3-04.

Le hero public utilise le dégradé de la marque. La photographie Services
est disponible en aperçu local avec `NEXORA_LOCAL_SERVICES_PHOTO=1 pnpm dev`,
selon le [statut de publication des images](design/image-licenses.md).

La suite pgTAP `service-catalog.sql` vérifie la projection, la recherche, les
filtres, le tri et la pagination. Le parcours
`pnpm test:e2e service-catalog.spec.mjs` vérifie aussi la navigation, le
retour après connexion et les accès prestataire. Les captures sont écrites
dans `test-results/` aux six dimensions de la charte, avec des contrôles
axe à 1440 et 360 px.

## S3-04 — Propositions et espace prestataire

| Route                                 | Accès et usage                                                |
| ------------------------------------- | ------------------------------------------------------------- |
| `/services/missions/[id]/proposition` | Aperçu du profil, proposition, récapitulatif et envoi         |
| `/espace/mes-propositions`            | Propositions du prestataire, filtres et retrait autorisé      |
| `/espace/mes-propositions/[id]`       | Message, montant, durée, statut et suivi                      |
| `/espace/mes-missions`                | Attributions du prestataire retenu                            |
| `/espace/mes-demandes/[id]`           | Le client retrouve son attribution sur la fiche de la demande |
| `/espace`                             | Accès aux parcours de chaque rôle du même compte              |

L’envoi exige un compte actif et confirmé avec le rôle `PROVIDER`, un
profil professionnel propre avec intitulé et disponibilité renseignés, et
une mission ouverte d’un tiers. Le message est obligatoire. Le montant en
FCFA et la durée en jours sont facultatifs. Une opération réussie crée une
proposition `PENDING`. La contrainte unique existante protège aussi les
envois simultanés et continue de s’appliquer après un retrait. La base
réutilise l’opération auditée `withdraw_service_proposal` pour passer
de `PENDING` à `WITHDRAWN`.

La migration `20261216190000_service_provider_workspace.sql` ajoute le
contrôle de profil et d’éligibilité et ferme l’envoi sur les missions déjà
attribuées, même si une demande est encore marquée ouverte. Les vues privées
donnent accès à ses propositions et à ses attributions sans exposer les
coordonnées du client ou les identifiants d’administration. Les nouvelles
attributions enregistrent leur date en base. Une attribution historique
sans date fiable affiche « Non renseignée ». La création des attributions
depuis le back-office est prévue en S3-05.

La connexion reste commune sur `/connexion`. Après authentification, la
destination de retour autorisée est conservée. Par défaut un compte
standard rejoint son espace et un administrateur actif rejoint `/admin`,
qui exige le TOTP avant l’accès au back-office.

`pnpm test:db` inclut la suite `service-provider.sql`. La recette
`pnpm test:e2e service-provider.spec.mjs` utilise des données fictives
locales et vérifie notamment deux envois simultanés, les accès multirôles
et les vues d’attribution du client et du prestataire. Elle écrit les
captures dans `test-results/` aux six tailles de la charte.

## S3-05 — Présélection et attribution

| Route                                        | Usage                                                                    |
| -------------------------------------------- | ------------------------------------------------------------------------ |
| `/admin/services/demandes/[id]/propositions` | Comparaison des propositions, présélection, rejet, accord et attribution |
| `/admin/services/propositions`               | Ensemble des propositions reçues                                         |
| `/admin/services/preselections`              | Propositions actuellement présélectionnées                               |
| `/admin/services/attributions`               | Montants, dates et suivi des missions attribuées                         |

La comparaison affiche le profil professionnel renseigné, les compétences,
les expériences disponibles et le contenu de chaque proposition. Un
administrateur actif et confirmé, authentifié en AAL2 avec un TOTP vérifié,
peut présélectionner une proposition en attente, la remettre en attente
ou la rejeter avec un motif. Ces décisions sont auditées.

L’attribution exige un accord préalable associé à la proposition retenue.
L’administration consigne le signataire et le payeur parmi les parties, le
taux effectivement convenu, la date et la version des conditions. Aucun
taux n’est prérempli. La preuve facultative est enregistrée dans le bucket
privé `commercial-agreements`. Les administrateurs habilités accèdent
au fichier lié par un lien de téléchargement temporaire. Les dates saisies
dans ces formulaires utilisent l’heure de Douala.

La migration `20261217110000_service_selection_and_assignment.sql` verrouille
la demande publiée avant la proposition. Dans une seule transaction,
elle vérifie les conditions d’attribution et l’accord, crée l’attribution,
accepte la proposition retenue, rejette les autres propositions en attente
ou présélectionnées et clôt leurs présélections. Les propositions retirées
ou déjà rejetées gardent leur statut. La demande passe à `ASSIGNED`.
L’historique et les événements d’audit associés sont écrits dans la même
transaction. L’index d’attribution active unique de S3-01 protège aussi la
base contre les doublons.

Le client et le prestataire retenu retrouvent l’attribution dans leurs
espaces privés. La mission attribuée quitte le catalogue. Les commissions
et le suivi des règlements restent prévus au Sprint 4.

`pnpm test:db` couvre les refus d’attribution, les droits d’accès et le
rollback en cas d’échec intermédiaire. Le scénario
`pnpm test:e2e service-selection.spec.mjs` utilise des données fictives
locales et vérifie le parcours complet ainsi que deux attributions
concurrentes sur deux connexions PostgreSQL.

## S3-06 — Recette fonctionnelle, graphique et staging

La recette finale reprend le parcours complet avec quatre comptes fictifs :
un client, deux prestataires et un administrateur. Le client dépose une
demande, absente du catalogue tant qu’elle n’est pas publiée. L’administrateur
configure son TOTP, vérifie et publie la demande, qui apparaît alors dans le
catalogue. Les deux prestataires envoient chacun une proposition.
L’administrateur les compare, les présélectionne, consigne l’accord
commercial applicable puis attribue la mission au prestataire retenu. Le
client retrouve l’attribution sur sa fiche, le prestataire retenu dans son
espace, l’autre n’en voit aucune. La mission attribuée quitte le catalogue
et refuse toute nouvelle proposition. L’historique des statuts et les
événements d’audit sont vérifiés en base, y compris l’acteur de chaque
événement.

Le scénario `pnpm test:e2e service-receipt.spec.mjs` capture seize
situations — accueil général, accueil Services, catalogue, détail d’une
mission, dépôt d’une demande, tableaux de bord, espaces privés,
administration des demandes, des propositions, des présélections et des
attributions, dialogue d’attribution et formulaire de proposition — aux
six dimensions de la charte (1920 × 1080, 1440 × 900, 1366 × 768,
768 × 1024, 390 × 844 et 360 × 640), soit 96 images dans `test-results/`.
Chaque taille contrôle l’absence de débordement horizontal et le chargement
des images visibles. Les contrôles axe sont exécutés à 1440 et 360 px.
Les données fictives sont retirées en fin d’exécution.

Les contrôles techniques `pnpm format:check`, `pnpm lint`, `pnpm typecheck`
et `pnpm build` passent. `pnpm test` (unitaires et pgTAP) et
`pnpm test:integration` passent également. La recette s’exécute après un
build de production avec Google Chrome.

Le staging reste préparé sans fusion : la branche `chris-services` regroupe
les cinq commits des tickets et le commit de recette. La Pull Request vers
`develop` attend l’autorisation du propriétaire avant fusion, puis le
workflow Cloudflare actualisera le Worker sur le projet Supabase de
staging. Les parcours distants, les migrations et les variables
d’environnement seront vérifiés depuis un autre appareil.

La confirmation de réalisation, le suivi des commissions et les règlements
relèvent du Sprint 4.

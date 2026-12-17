# Nexora — Identité visuelle

## Identité approuvée

- **Nom :** Nexora
- **Slogan :** « Ton talent mérite une opportunité. »
- **Univers :** Jobs, Services et Career
- **Direction :** professionnelle, élégante, accessible et mobile-first.

## Palette

| Couleur      | Hex       | Usage principal                     |
| ------------ | --------- | ----------------------------------- |
| Émeraude     | `#176E55` | Actions principales, liens et focus |
| Vert profond | `#102820` | Texte principal et surfaces sombres |
| Fond clair   | `#F7F8F5` | Fond de l'interface                 |
| Blanc        | `#FFFFFF` | Cartes et texte sur fond émeraude   |
| Doré         | `#E7B65C` | Accent avec texte vert profond      |

Les couleurs sémantiques sont définies dans `src/app/globals.css`. Réutiliser
les tokens Tailwind plutôt que répéter des valeurs arbitraires.

## Typographie

- **Titres :** Plus Jakarta Sans.
- **Texte courant :** Inter.

## Logos et icônes

Le logo horizontal officiel `public/brand/logo-horizontal.png` est utilisé
dans le layout d'authentification ainsi que dans l'en-tête et le pied de page
publics. L'approbation couvre ce fichier.

## Photographies

Le statut et les références sont consignés dans
[`image-licenses.md`](./image-licenses.md). La photo d'accueil est utilisée
comme arrière-plan du hero après confirmation du responsable. Les photos des
sections Jobs, Services, Career et Companies restent locales et ignorées par
Git jusqu'à confirmation des droits correspondants.

Les pages Jobs et Stages utilisent un fond vert profond dans les versions
publiques. La photo Jobs peut être prévisualisée en développement local avec
`NEXORA_LOCAL_JOBS_PHOTO=1 pnpm dev`. L’annuaire utilise le même fond en
version publique. La photo Companies peut être prévisualisée en développement
local avec `NEXORA_LOCAL_COMPANIES_PHOTO=1 pnpm dev`.

## Authentification plein écran

`AuthLayout` occupe toute la largeur et au moins toute la hauteur visible
du navigateur (`100dvh`). À partir de 1024 px, deux colonnes jointives de
largeur égale s’étendent jusqu’aux bords. La colonne gauche utilise la
photographie existante avec un dégradé émeraude et vert profond. Le logo
officiel, le slogan blanc, le trait doré et le texte de présentation forment
un groupe aligné à gauche et centré verticalement. La colonne droite est
blanche et centre le formulaire sur une largeur maximale de 600 px.

Le contenu défile naturellement lorsque sa hauteur dépasse celle de l’écran.
Les routes d’authentification ont leur propre mise en page plein écran, sans
en-tête ni pied de page général. `AuthNavigation` place une flèche et un lien
émeraude en haut de la zone blanche. La connexion renvoie à l’accueil.
L’inscription, la vérification et les deux pages de récupération renvoient à
la connexion.

Sous 1024 px, la page affiche le lien de retour, le logo officiel, le titre
et le formulaire sur fond blanc. La photo est déclarée dans la règle CSS
pour ordinateur et le navigateur la demande uniquement à ce seuil.
`AuthLogo` conserve les couleurs du monogramme à partir du PNG officiel,
avec le mot-symbole blanc sur la photo et vert sur fond blanc.

Sur la connexion, les champs avec icône mesurent 48 px de haut. Le bouton
émeraude « Se connecter » occupe toute la largeur et mesure au moins 52 px.
Un trait gris sépare le bouton des liens de création de compte et de
vérification. Le lien de récupération est aligné à droite sous le champ
du mot de passe.

L’inscription réutilise ces champs et ce bouton. Le prénom et le nom se
placent sur une ligne quand la place le permet. Les cartes Candidat,
Prestataire et Client affichent une icône émeraude sur un fond vert clair.
Chaque carte cochée conserve sa propre coche en haut à droite, sa bordure
émeraude et son fond vert clair.

La vérification et la récupération réutilisent les mêmes dimensions de
champs et de boutons. Après une réinitialisation réussie, la confirmation
s’affiche brièvement avant le retour automatique à la connexion.

## Interfaces Jobs

Les catalogues Jobs et Stages partagent le formulaire de recherche et les
cartes d’offres. La barre latérale apparaît à partir de 1024 px. En dessous,
le bouton Filtres ouvre le panneau avec les mêmes champs. Les pastilles
permettent de retirer un filtre au clavier et l’état reste dans l’URL.

Les cartes reprennent les mêmes informations et actions dans les résultats,
l’accueil, les favoris et les fiches entreprises. Les statuts d’acceptation
des candidatures spontanées restent lisibles sous forme de texte. Le bouton
d’un canal officiel affiche toujours son libellé.

La recette Playwright du Sprint 2 vérifie les écrans à 1920 × 1080,
1440 × 900, 1366 × 768, 768 × 1024, 390 × 844 et 360 × 640.
Les contrôles de connexion et d’inscription suivent les critères de la
section Authentification plein écran.

## Interfaces Services

Le catalogue affiche les filtres dans une barre latérale à partir de
1024 px. En dessous, un bouton ouvre le panneau de filtres au clavier.
La fiche de mission affiche les informations et l’action de proposition
dans la colonne secondaire sur ordinateur et les empile sur mobile.
Les espaces privés réutilisent le statut textuel, les cartes et les
dialogues du back-office. Les montants sont affichés en FCFA.

La recette finale Services capture seize situations à 1920 × 1080,
1440 × 900, 1366 × 768, 768 × 1024, 390 × 844 et 360 × 640. Elle contrôle
le débordement horizontal et le chargement des images visibles à chaque
taille et exécute axe à 1440 et 360 px. Les captures restent locales dans
`test-results/`. Le hero Services public utilise le dégradé de marque.
La [photographie existante](image-licenses.md) reste réservée à l’aperçu
local jusqu’à confirmation de ses droits.

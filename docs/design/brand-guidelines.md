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

Pour S1-UI-01, le responsable a approuvé l'utilisation du logo horizontal
existant `public/brand/logo-horizontal.png` dans le layout d'authentification.
Cette approbation est limitée à cet usage. Les autres variantes et l'icône
d'application ne sont pas approuvées.

## Photographies

Le statut et les références sont consignés dans
[`image-licenses.md`](./image-licenses.md). La photo d'accueil est utilisée
comme arrière-plan du hero après confirmation du responsable. Les photos des
sections Jobs, Services, Career et Companies restent locales et ignorées par
Git jusqu'à confirmation des droits correspondants.

## Cadre d’authentification

Le fond de page est blanc. Les courbes vert profond, émeraude et dorées,
les lignes gris clair et les grilles de points sont regroupées dans
`AuthBackground`, en dehors du contenu interactif.

`AuthLayout` affiche un cadre centré d’environ 86 % de la largeur de
l’écran sur ordinateur, plafonné à 1280 px, avec des coins de 24 px, une
bordure discrète et une ombre douce. Les deux colonnes jointives sont de
largeur égale. La photographie existante occupe uniquement la colonne
gauche. Le logo horizontal officiel, le slogan blanc, le trait doré et le
texte de présentation forment un groupe centré verticalement et aligné à
gauche. Le dégradé vert profond préserve les visages à droite et assure le
contraste du texte. Le formulaire occupe la colonne droite blanche.

Dans ce cadre sur fond sombre, `AuthLogo` rend transparent le fond du PNG
et affiche le mot-symbole en blanc. Le monogramme est affiché à partir du
fichier officiel avec ses couleurs d’origine. Le traitement SVG est propre
à l’affichage et conserve le fichier source.

Sur les écrans étroits, la photographie devient un bandeau au-dessus du
formulaire et les décorations rétrécissent. Le cadre grandit avec le
contenu et la page défile naturellement.

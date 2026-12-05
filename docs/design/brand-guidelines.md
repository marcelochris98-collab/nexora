# Nexora — Brand Guidelines

## Identité

- **Nom :** Nexora
- **Slogan :** « Ton talent mérite une opportunité. »
- **Univers :** Jobs, Services et Career
- **Direction :** marketplace moderne, professionnelle, élégante, aérée et
  mobile-first.

## Palette officielle

| Couleur      | Hex       | Usage principal                     |
| ------------ | --------- | ----------------------------------- |
| Émeraude     | `#176E55` | Actions principales, liens et focus |
| Vert profond | `#102820` | Texte principal et surfaces sombres |
| Fond clair   | `#F7F8F5` | Fond de l'interface                 |
| Blanc        | `#FFFFFF` | Cartes et texte sur fond émeraude   |
| Doré         | `#E7B65C` | Accent, avec texte vert profond     |

Les variantes et les couleurs d'état sont définies par les tokens sémantiques
dans `src/app/globals.css`. Utiliser les classes Tailwind (`bg-primary`,
`text-muted-foreground`, `border-border`, etc.) plutôt que de répéter des
valeurs arbitraires.

## Typographie

- **Titres :** Plus Jakarta Sans.
- **Texte courant :** Inter.
- Les fontes sont auto-hébergées via `next/font`; le navigateur ne dépend pas
  de requêtes Google Fonts à l'exécution.

## Logo et ressources de marque

Les chemins sont centralisés dans `src/config/brand.ts`.

| Ressource             | Usage                           |
| --------------------- | ------------------------------- |
| `logo-horizontal.png` | Header et Footer                |
| `logo-stacked.png`    | Présentation de la marque       |
| `monogram.png`        | Format compact                  |
| `app-icon.png`        | Icône navigateur et Apple touch |

Utiliser les PNG officiels sans redessin, recoloration, déformation ou
recomposition. Le SVG source n'a pas été fourni. Aucun manifeste PWA n'est
encore configuré.

## Composants et mise en page

- `Container` utilise une largeur maximale `max-w-7xl`, avec marges intérieures
  adaptées aux breakpoints.
- Header, Footer et navigation mobile partagent les mêmes liens de navigation.
- `SectionHeading` et `PageHeader` structurent les titres; les états partagés
  sont fournis par `LoadingState`, `EmptyState` et `ErrorState`.
- Les tokens couvrent `background`, `foreground`, `primary`,
  `primary-foreground`, `secondary`, `accent`, `muted`, `muted-foreground`,
  `border`, `card`, `ring`, `destructive` et `success`.
- Les surfaces utilisent des bordures discrètes, un rayon de base de `0.75rem`
  et des ombres réservées à la hiérarchie. Les interactions ont des états de
  survol, de focus et de désactivation.

## Accessibilité et responsive

- Concevoir mobile-first et éviter tout débordement horizontal.
- Garder les landmarks et la hiérarchie de titres explicites; le lien
  d'évitement mène au contenu principal.
- Le focus clavier est visible et la navigation mobile reste utilisable au
  clavier. Les animations respectent `prefers-reduced-motion`.
- Contrastes mesurés pour les principaux couples de texte : texte principal /
  fond clair `14.63:1`, texte atténué / fond clair `6.17:1`, texte blanc /
  émeraude `6.18:1`, texte vert profond / doré `8.35:1`. Ils dépassent le seuil
  WCAG AA de `4.5:1` pour le texte courant.

## Photographies

Les photos retenues sont documentées dans
[`image-licenses.md`](./image-licenses.md). Tant que les droits commerciaux,
les droits à l'image et la redistribution dans le dépôt public ne sont pas
confirmés, les fichiers restent locaux, non suivis par Git et non référencés
dans l'application. Ne jamais présenter des personnes photographiées comme
des utilisateurs, salariés ou partenaires de Nexora.

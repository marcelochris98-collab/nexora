# Photographies — sources et statut des droits

## Statut de publication

La photo d'accueil est utilisée comme arrière-plan du hero de la page d'accueil
et suit Git après confirmation du responsable, le 2026-12-06, qu'il dispose des
droits de publication sur le site et d'inclusion dans le dépôt GitHub public.
Cette confirmation est rapportée, pas vérifiée indépendamment.

La page officielle de licence Pexels
(https://www.pexels.com/license/) et les pages des photos renvoient HTTP 403
depuis l'environnement de travail.

**Date de récupération :** 2026-12-05.

Les quatre autres photographies restent locales et ignorées par Git.
Leur publication attend une confirmation des droits correspondants.

## Ressources

### Accueil — `public/images/home/home-hero.jpg`

- **Référence :** Pexels #3862090
- **Photographe :** Andrea Piacquadio (référence fournie dans la demande)
- **Banque :** Pexels
- **Page de la photo :**
  https://www.pexels.com/photo/content-multiracial-coworkers-talking-about-project-and-watching-laptop-3862090/
- **URL de récupération :**
  https://images.pexels.com/photos/3862090/pexels-photo-3862090.jpeg?auto=compress&cs=tinysrgb&w=1600
- **Licence :** conditions Pexels non vérifiées ici; droits à l'image et
  redistribution publique confirmés par le responsable le 2026-12-06.
- **Modifications :** téléchargement depuis le CDN Pexels à 1600 px de large;
  JPEG valide, 1600 × 1067. Aucun autre recadrage ou retouche.
- **Statut :** intégrée au hero de la page d'accueil et versionnée après
  confirmation du responsable.

### Jobs — `public/images/jobs/jobs-hero.webp`

- **Référence :** Pexels #5439455
- **Photographe :** Tima Miroshnichenko (résultat de recherche Pexels; page
  individuelle inaccessible pour vérification)
- **Banque :** Pexels
- **Recherche source :** https://www.pexels.com/search/job%20interview/
- **URL de récupération :**
  https://images.pexels.com/photos/5439455/pexels-photo-5439455.jpeg?auto=compress&cs=tinysrgb&w=1600&fm=webp
- **Licence :** conditions Pexels non vérifiées ici; droits à l'image et
  redistribution publique non confirmés.
- **Modifications :** conversion et compression WebP via le CDN Pexels,
  redimensionnement à environ 1600 px de large.
- **Statut :** prévisualisation locale avec `NEXORA_LOCAL_JOBS_PHOTO=1 pnpm dev`.
  Les versions publiques affichent un fond vert profond.

### Services — `public/images/services/services-hero.webp`

- **Référence :** Pexels #7675023
- **Photographe :** Pavel Danilyuk (résultat de recherche Pexels; page
  individuelle inaccessible pour vérification)
- **Banque :** Pexels
- **Recherche source :**
  https://www.pexels.com/search/graphic%20designer/
- **URL de récupération :**
  https://images.pexels.com/photos/7675023/pexels-photo-7675023.jpeg?auto=compress&cs=tinysrgb&w=1600&fm=webp
- **Licence :** conditions Pexels non vérifiées ici; droits à l'image et
  redistribution publique non confirmés.
- **Modifications :** conversion et compression WebP via le CDN Pexels,
  redimensionnement à environ 1600 px de large.
- **Statut :** prévisualisation locale avec `NEXORA_LOCAL_SERVICES_PHOTO=1 pnpm dev`.
  Le hero public utilise un dégradé vert profond.

### Career — `public/images/career/career-hero.webp`

- **Référence :** Pexels #6279774
- **Photographe :** Yaroslav Shuraev (résultat de recherche Pexels; page
  individuelle inaccessible pour vérification)
- **Banque :** Pexels
- **Recherche source :** https://www.pexels.com/search/mentoring/
- **URL de récupération :**
  https://images.pexels.com/photos/6279774/pexels-photo-6279774.jpeg?auto=compress&cs=tinysrgb&w=1600&fm=webp
- **Licence :** conditions Pexels non vérifiées ici; droits à l'image et
  redistribution publique non confirmés.
- **Modifications :** conversion et compression WebP via le CDN Pexels,
  redimensionnement à environ 1600 px de large.
- **Statut :** local uniquement, non versionné.

### Companies — `public/images/companies/companies-hero.webp`

- **Référence :** Pexels #30688593
- **Photographe :** non vérifié (page individuelle inaccessible)
- **Banque :** Pexels
- **Recherche source :**
  https://www.pexels.com/search/african%20business/
- **URL de récupération :**
  https://images.pexels.com/photos/30688593/pexels-photo-30688593.jpeg?auto=compress&cs=tinysrgb&w=1600&fm=webp
- **Licence :** conditions Pexels non vérifiées ici; droits à l'image et
  redistribution publique non confirmés.
- **Modifications :** conversion et compression WebP via le CDN Pexels,
  redimensionnement à environ 1600 px de large.
- **Statut :** local uniquement, non versionné.

## Conditions avant l'intégration publique des quatre autres photos

1. Consulter les conditions officielles applicables à chaque photo.
2. Confirmer les droits commerciaux, les droits à l'image et la redistribution
   dans le dépôt GitHub public.
3. Réexaminer l'identité des photographes et la sélection visuelle.
4. Si un point reste incertain, remplacer les fichiers par des ressources
   fournies avec une autorisation vérifiable et ne pas publier les fichiers
   actuels.

Les photographies ne doivent jamais suggérer un témoignage, un emploi, un
partenariat ou une relation réelle avec Nexora.

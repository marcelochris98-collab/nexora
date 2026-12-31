# Sprint 4 — Career et Business

## S4-01 — Réalisation, confirmation et clôture des missions

Les attributions et leurs accords préalables restent la source des missions.
Le prestataire trouve le suivi dans `/espace/mes-missions/[id]`. Le client agit
depuis sa fiche `/espace/mes-demandes/[id]`. Le back-office expose une liste
filtrable et paginée sous `/admin/services/missions` et un suivi détaillé sous
`/admin/services/missions/[id]`.

| Acteur                                | Action                | Conditions et résultat                                                                                                                 |
| ------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Prestataire retenu                    | Démarrer              | Mission attribuée. La demande et l’attribution passent en cours. Le démarrage effectif est distinct de la date convenue.               |
| Prestataire retenu                    | Déclarer              | Mission en cours, première soumission ou reprise après rejet. La déclaration reste en attente de décision.                             |
| Client de la demande                  | Confirmer             | Déclaration en attente. La décision du client est conservée et ouvre la clôture administrative.                                        |
| Client de la demande                  | Rejeter               | Déclaration en attente, motif obligatoire. Le prestataire peut soumettre une nouvelle déclaration.                                     |
| Client de la demande                  | Signaler un désaccord | Déclaration en attente, motif obligatoire. La demande et l’attribution passent en désaccord.                                           |
| Administrateur AAL2 avec TOTP vérifié | Rouvrir               | Mission en désaccord, motif obligatoire. Une nouvelle déclaration peut être soumise et la décision précédente reste dans l’historique. |
| Administrateur AAL2 avec TOTP vérifié | Annuler               | Mission attribuée, en désaccord ou en cours sans déclaration en attente ou confirmée. Le motif est obligatoire.                        |
| Administrateur AAL2 avec TOTP vérifié | Clôturer              | Mission en cours et dernière déclaration confirmée par le client. La demande et l’attribution passent à `COMPLETED`.                   |

Le RPC `transition_service_mission` verrouille la demande avant l’attribution
puis la dernière déclaration. Il vérifie son identifiant pour les décisions et
écrit le suivi, l’historique et l’audit dans la même transaction. Les statuts de
confirmation sont distincts des statuts de mission. La réouverture administrative après un
désaccord rouvre le travail sans réécrire la décision du client. Le passeport
et les commissions restent des tickets séparés.

Une preuve facultative de 750 Kio maximum peut être jointe au format PDF, JPEG,
PNG ou WebP. Elle est validée côté serveur et conservée dans le bucket privé
`service-evidence`. Les participants et les administrateurs habilités peuvent
la télécharger par URL signée valide deux minutes. Une fois enregistrée, la
preuve ne peut être modifiée ou supprimée par un utilisateur.

Les scénarios pgTAP sont intégrés dans `service-selection.sql`. La recette
Chrome réutilise les quatre comptes fictifs de `service-receipt.spec.mjs` et
capture les écrans du suivi aux six dimensions de la charte dans
`test-results/`. Le Worker distant doit encore servir les routes Services
avant de pouvoir rejouer ce parcours en staging.

## S4-02 — Enrichissement du profil professionnel

Le tableau de bord et la page `/profil` donnent accès à
`/espace/carriere/profil`. Cet espace réutilise le profil professionnel du
Sprint 1, les localités, l’avatar privé et le catalogue de compétences. Une
navigation latérale sur ordinateur et une navigation de sections sur mobile
donnent accès aux informations, compétences, formations, expériences,
portfolio, objectifs et documents.

- Le profil conserve ses compétences quand ses informations sont mises à jour.
  Le titulaire peut modifier la visibilité, la disponibilité, la localité,
  le domaine, la présentation et la photo.
- Le titulaire peut ajouter et retirer des compétences du catalogue. Les choix
  sont uniques et n’attribuent aucun score. Les formations, expériences,
  projets et objectifs peuvent être créés, modifiés et supprimés.
- Une formation ou une expérience avec date de fin peut se terminer le jour de
  son début ou après. L’expérience en cours garde une date de fin vide. Les
  objectifs utilisent les états Prévu, En cours et Terminé.
- Le contenu déclaré des formations, expériences et projets suit la visibilité
  du profil existant. Le domaine, les objectifs, les documents, l’avatar et les
  illustrations restent privés. Les formations et expériences sont déclaratives.
- Le portfolio accepte une illustration JPEG, PNG ou WebP et un lien HTTP(S).
  Les documents acceptent les PDF pour les CV, diplômes, certificats et autres
  documents professionnels. Chaque fichier est limité à 750 Kio. Le serveur
  vérifie le type et la signature du format. Les objets privés ont un chemin
  aléatoire et les téléchargements utilisent un lien de deux minutes.

La migration `20261218110000_career_profile_enrichment.sql` ajoute le domaine
professionnel et la description des formations, renforce les contraintes de
données et protège le chemin des illustrations. La publication du passeport et
les références professionnelles sont traitées dans S4-03.

## S4-03 — Passeport professionnel et références confirmées

Le passeport `/espace/carriere/passeport` projette les informations
professionnelles du compte — identité, compétences, formations, expériences,
portfolio — puis les missions réellement réalisées via Nexora Services et les
références professionnelles. Il est accessible depuis le tableau de bord et la
navigation principale, qui pointe désormais vers la page publique
`/career` (Hero, avantages, parcours, opportunités et appel à l’action).

- Une référence est créée par le client d’une mission terminée et confirmée,
  depuis la section « Laisser une référence » de son passeport. Elle naît
  `PENDING` et privée. L’administrateur AAL2 la confirme ou la révoque depuis
  le suivi de la mission (`/admin/services/missions/[id]`). Un auteur ne peut
  pas valider sa propre référence, et une seule référence existe par mission.
- Le prestataire bénéficiaire contrôle la visibilité `PRIVATE`/`PUBLIC` d’une
  référence confirmée. Seules les références confirmées et publiques
  apparaissent dans le passeport public.
- Le passeport public `/professionnels/[slug]` est privé par défaut. Le
  titulaire l’active depuis son passeport, copie son lien et peut le retirer à
  tout moment. Il expose le nom, le titre, la localité, la présentation, les
  compétences, le parcours, les projets, les missions confirmées et les
  références publiques. La photo, le domaine, les coordonnées, les documents,
  les objectifs et les illustrations restent privés.
- L’identifiant public est un slug aléatoire non identifiable, généré à la
  création du profil. Les projections publiques passent par des RPC
  security-definer qui ne renvoient rien tant que le profil n’est pas public.

La migration `20261218120000_career_passport_and_references.sql` ajoute le
slug, le champ de tri des références et les RPC de création, de décision, de
visibilité et de lecture des missions et du passeport. La migration
`20261218130000_career_passport_visibility.sql` ajoute le RPC de publication
et de retrait du passeport par son titulaire. Les tests pgTAP sont
dans `career-references.sql` et la recette Chrome dans
`career-passport.spec.mjs`.

La migration `20261218140000_career_public_passport_projection.sql` complète
la lecture publique des compétences et masque la date de confirmation des
références non publiques. Les 28 contrôles pgTAP du ticket et la recette Chrome
ont réussi en local. Le parcours vérifie la création et la confirmation d’une
référence, la publication, la copie du lien absolu (presse-papiers simulé),
la consultation anonyme et le retrait du passeport. Les vues du titulaire et
du visiteur sont capturées aux six dimensions de la charte.

## S4-04 — Prospection commerciale

La page privée `/admin/prospects` permet de créer un prospect et de suivre
les échanges. Le créateur devient responsable de la fiche. L’entreprise et
la catégorie sont facultatives. Le formulaire demande au moins un nom, une
entreprise ou une coordonnée pour identifier la fiche.

La liste affiche 20 fiches par page, avec les prochaines relances en premier.
Les filtres par étape et par relance échue sont cumulables. Les heures sont
affichées et saisies dans le fuseau de Douala. Les relances sont manuelles.
L’accord de suivi peut être enregistré ou retiré. Aucune action ne contacte
un tiers ou ne publie de demande de prestation.

Les lectures exigent un compte administrateur actif et vérifié avec AAL2 et
TOTP vérifié. La page appelle Supabase côté serveur. Le RPC
`record_prospect_activity` verrouille la fiche, contrôle l’étape précédente
et enregistre ensemble la mise à jour, l’activité et l’audit. Les coordonnées
et notes libres ne sont pas recopiées dans l’audit.

La recette locale a réussi avec 12 assertions SQL dans
`business-prospects.sql`. Le scénario `business-prospects.spec.mjs` vérifie
la redirection anonyme, la connexion avec TOTP, la création, le suivi,
l’historique et le filtrage des relances. Les trois écrans sont capturés
aux six dimensions de la charte avec contrôles axe à 360 et 1440 px.

## S4-05 — Commissions et règlements

Dans `/admin/commissions`, l’administrateur habilité retrouve les missions
attribuées avec accord préalable et crée une commission en saisissant son
échéance. Le montant est calculé en PostgreSQL sur le montant attribué au taux
convenu, avec arrondi au franc XAF. L’accord détermine le payeur. L’état
affiché passe de « En attente » à « À régler » à l’échéance tant qu’aucun
versement n’a été enregistré. Les dates sont saisies à l’heure de Douala.

Le formulaire consigne un règlement externe déjà reçu, sans transfert de
fonds. Chaque opération a une clé unique. Le verrou sur la commission protège
la somme encaissée. L’écriture, la mise à jour de l’état et l’audit sont
atomiques. Les participants voient leur récapitulatif dans le suivi de
mission. Les références des règlements restent réservées à l’administration.

Les 16 contrôles de `business-commissions.sql` et la recette Chrome
`business-commissions.spec.mjs` sont passés en local. Les écrans de liste,
de règlement partiel et de solde sont capturés aux six dimensions de la charte.

## S4-06 — Recette graphique et staging

### Projet de pull request vers develop

**Titre proposé** — `feat: suivi des missions, passeport Career et gestion commerciale`

La branche `chris-career-business` complète les missions Services, le profil,
le passeport et les références, puis ajoute les écrans privés de prospection,
de commissions et de suivi des règlements externes. Aucun paiement intégré.
Les migrations du sprint sont ordonnées de `20261218100000` à
`20261229130000`. Les types générés concordent avec la base locale.

### Recette locale

- Formatage, ESLint, TypeScript, build Next.js, tests unitaires, SQL,
  intégration et analyse PostgreSQL réussis.
- Sur les 17 scénarios Chrome, 16 ont réussi au premier passage. Après
  correction du sélecteur de confirmation, le parcours Services à quatre
  comptes a réussi avec `pnpm test:e2e service-receipt.spec.mjs --output=test-results/s4-services`.
- Les dossiers `recette-s4-01` à `recette-s4-06` sous `test-results/`
  couvrent 15 écrans aux six dimensions de la charte, soit 90 captures
  distinctes. Pour S4-01, retenir la relance dans `s4-services`. Les tests
  contrôlent le débordement horizontal et exécutent axe à 360 et 1440 px.

Le Worker de staging a été vérifié en local. Après chaque compilation,
initialiser son cache statique avant les requêtes de contrôle.

```sh
pnpm hosting:build --env staging
pnpm exec opennextjs-cloudflare populateCache local --env staging
node scripts/test-staging-local.mjs
```

Sans authentification HTTP, la page Career et la photo d’accueil renvoient 401. Après authentification HTTP, elles renvoient 200. Sans session applicative,
les routes du passeport, des prospects et des commissions renvoient 307.
Les quatre photographies non approuvées renvoient 404. Les réponses testées
sont privées, sans stockage ni indexation. OpenNext signale une prise en
charge partielle des Cache Components et expérimentale du middleware Node.js.

### À contrôler après autorisation

- Vérifier le projet Supabase dédié au staging et les données fictives,
  puis appliquer uniquement les migrations manquantes dans l’ordre.
- Vérifier les variables de staging, le secret du Worker et le commit ciblé
  avant toute publication. Ne pas réutiliser le build de recette locale.
- Après déploiement autorisé, rejouer les contrôles HTTP, les parcours des
  participants et les opérations AAL2 depuis un autre appareil. Vérifier
  notamment le retrait du passeport et la confidentialité des règlements.
- Consigner les résultats distants avant de clôturer S4-06.

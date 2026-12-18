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

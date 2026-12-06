# Décisions d'architecture

Ce registre distingue les décisions validées des éléments encore soumis à
validation. Il ne remplace pas le cahier des charges V4, qui reste local et
non versionné.

## D-001 — Monolithe modulaire

**Statut : adopté.** Nexora est une application Next.js App Router organisée
par domaines métier. Les frontières et règles de dépendance sont décrites dans
[l'aperçu d'architecture](overview.md). Les microservices et une infrastructure
supplémentaire ne sont pas justifiés pour le MVP.

## D-002 — Stack et versions locales épinglées

**Statut : adopté pour le développement courant.** Le projet utilise Next.js,
React, TypeScript strict, Tailwind CSS 4 et pnpm. Node.js `26.13.1` et pnpm
`12.21.0` sont fixés au niveau du projet; cela ne modifie pas les installations
globales. Les versions exactes des dépendances sont verrouillées dans
`pnpm-lock.yaml`.

Le support opérationnel en production et les exigences de la plateforme
d'hébergement devront être revalidés avant déploiement. Les versions installées
ne constituent pas à elles seules une approbation de production.

## D-003 — Supabase et PostgreSQL

**Statut : intégration locale du Sprint 0 vérifiée; aucune instance distante
n'est configurée.** Supabase PostgreSQL, Auth et Storage sont la cible. Les
migrations, clients, règles RLS et tests locaux ont été réalisés dans NX-007 à
NX-009. Aucun ORM n'est prévu.

## D-004 — Hébergement Cloudflare conditionnel

**Statut : en attente de validation runtime.** OpenNext `1.20.20` construit
avec Next.js `16.5.0`, mais son preview local renvoie HTTP 500 avec
`cacheComponents` activé; l'adaptateur signale que Cache Components n'est pas
entièrement pris en charge. Wrangler `4.148.0` limite aussi le preview local à
une date de compatibilité au `2026-10-13`. Cloudflare recommande vinext pour
les nouvelles applications, mais il est en bêta et n'est pas retenu sans
validation séparée. Cloudflare Workers reste une cible conditionnelle; aucun
déploiement public n'est autorisé avant validation explicite.

## D-005 — Référence documentaire V4

**Statut : adopté.** Le complément V4 consolide les décisions postérieures aux
documents historiques intégrés. En cas de conflit, ce complément prévaut.
Le modèle y décrit 36 tables dans six domaines et un passeport professionnel
calculé à partir des données existantes. Cela décrit la cible, pas un schéma
déjà migré ou validé en exécution.

Les contraintes, transactions, statuts et politiques d'accès devront être
vérifiés pendant NX-008 et NX-009. Les règles dont la formulation ou
l'implémentation est encore incertaine restent ouvertes jusqu'à cette
validation; voir [l'état du schéma](../database/schema.md).

## D-006 — Ressources de marque

**Statut : exigences validées, fichiers manquants.** La palette et les
typographies prescrites sont consignées dans le cahier des charges. Aucun logo
vectoriel Nexora approuvé ni photographie d'accueil originale n'a été retrouvé
dans les assets du dépôt. Le complément V4 présente le monogramme N comme
référence de travail sans indiquer explicitement laquelle des propositions est
retenue. Ne pas choisir ni redessiner le logo : confirmer la variante et
récupérer le fichier source auprès du responsable. Le prototype historique ne
constitue pas une source de remplacement. NX-006 doit aussi récupérer les
photographies d'origine et vérifier les droits de la référence photographique
avant intégration.

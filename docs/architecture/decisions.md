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

**Statut : validation runtime en cours.** L'essai OpenNext `1.20.20` avec
Next.js `16.5.0` renvoyait HTTP 500 quand Cache Components était activé. Avec
l'accord du responsable, `cacheComponents` est désactivé pour tester le
chemin de rendu standard; `partialPrefetching` est aussi retiré, car Next.js
16.5 exige Cache Components pour cette option. Cette solution réduit les
capacités de cache et de pré-rendu partiel de Next.js et n'est pas équivalente
à la configuration précédente.

Wrangler `4.148.0` limite aussi le preview local à une date de compatibilité au
`2026-10-13`. Cloudflare recommande vinext pour les nouvelles applications,
mais il est en bêta et n'est pas retenu sans validation séparée. Cloudflare
Workers reste une cible conditionnelle; aucun déploiement public n'est autorisé
avant réussite des tests runtime et validation explicite.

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

**Statut : identité intégrée, logo à confirmer.** La palette et les
typographies prescrites sont implémentées. Inter et Plus Jakarta Sans sont
hébergées localement sous SIL OFL 1.1. Aucun logo vectoriel Nexora approuvé
n'est confirmé; le nom est rendu en texte et aucune variante historique n'est
choisie. La photo d'accueil Pexels #3862090 est intégrée après confirmation
explicite du responsable, le 2026-12-06, des droits de publication sur le site
et d'inclusion dans le dépôt public. Cette confirmation n'a pas été vérifiée
indépendamment. Les quatre autres photos restent locales, ignorées et absentes
des pages jusqu'à confirmation des droits.

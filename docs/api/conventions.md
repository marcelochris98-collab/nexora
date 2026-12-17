# Conventions API

## État

Aucun Route Handler métier ni contrat OpenAPI n'est encore implémenté. Cette
page fixe les contraintes de départ et identifie ce qui devra être spécifié
avec les premières routes; elle ne déclare pas de contrat déjà déployé.

## Principes

- Les routes HTTP externes sont versionnées sous `/api/v1`.
- Les pages et composants serveur appellent les services applicatifs côté
  serveur directement, sans requête HTTP interne vers un Route Handler.
- Garder les handlers minces : autorisation et validation à la frontière,
  règles métier dans le module concerné, persistance derrière ses adaptateurs.
- Valider les entrées avec les schémas convenus (Zod lorsqu'il est introduit).
- Vérifier l'authentification, les rôles et les autorisations sur le serveur;
  ne jamais s'appuyer sur la visibilité d'un bouton comme contrôle d'accès.
- Documenter les contrats OpenAPI, les erreurs, les codes HTTP, la pagination
  et l'idempotence au moment où les endpoints correspondants sont développés.

## Sécurité

Ne pas exposer de secrets ni de colonnes privées. Utiliser des requêtes
paramétrées, limiter les champs de réponse, traiter les entrées comme non
fiables et protéger les opérations sensibles contre les accès croisés. Toute
nouvelle route doit inclure des tests d'autorisation adaptés à son niveau
d'exposition.

Les [interfaces Services du Sprint 3](services.md) décrivent les pages
App Router, les projections et les opérations Supabase utilisées en interne.

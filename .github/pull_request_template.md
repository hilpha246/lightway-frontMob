## Description

<!-- Quoi : Résumé concis des modifications apportées -->

## Motivation

<!-- Pourquoi : Raison de cette modification ou cas d'utilisation ciblé -->

## Cas d'utilisation concerné

<!-- Ex. UT01, UT02, lot transverse, etc. -->

## Composants touchés

<!-- Liste des dossiers / composants impactés (core, ui, modules, etc.) -->

## Comment tester ?

<!-- Instructions claires de validation manuelle ou commandes automatisées -->

## Checklist qualité

- [ ] Moins de 400 lignes (sauf exception d'initialisation documentée)
- [ ] Les tests unitaires passent (`pnpm test`)
- [ ] Le test d'architecture passe (`pnpm lint:arch`)
- [ ] Le typage TypeScript est strict sans erreur (`pnpm tsc --noEmit`)
- [ ] Le formatage et le linter sont validés (`pnpm format:check`, `pnpm lint`)
- [ ] La documentation / `docs/DECISIONS.md` est à jour si applicable

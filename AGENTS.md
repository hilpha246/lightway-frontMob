# Consignes pour les agents de développement — `lightway-mobile`

Ce document définit les règles d'architecture, de conception et de travail sur le dépôt mobile `lightway-mobile` (application React Native / Expo pour le conducteur).

---

## 1. Principes d'architecture (Clean Architecture & SOLID)

Chaque module métier (`src/modules/<nom>`) est découpé en 4 couches strictes :

| Couche | Dossier | Règle d'or |
|---|---|---|
| **Domaine** | `domain/` | TypeScript pur. **Aucun import** de `react`, `react-native`, `expo-*`, Apollo, Drizzle, ou d'autres modules. |
| **Application** | `application/` | Cas d'utilisation (une classe ou fonction par use-case), TypeScript pur, dépend uniquement de **ports** (interfaces). |
| **Infrastructure** | `infrastructure/` | Adaptateurs concrets : base locale (`local/`), API GraphQL (`remote/`), capteurs et audio natifs (`device/`). |
| **Présentation** | `presentation/` | Écrans (`screens/`), composants (`components/`), hooks (`hooks/`). N'appelle que les cas d'utilisation de la couche application. |
| **Façade publique** | `index.ts` | **Seul point d'entrée** d'un module accessible par les autres modules. |

### Règle d'or de la composition
- **`src/core/di/container.ts`** est le **seul endroit** qui instancie et assemble les adaptateurs d'infrastructure avec les use-cases.
- Aucun singleton global n'est importé directement par les composants ou use-cases.

---

## 2. Règles strictes de dépendances (vérifiées par `dependency-cruiser`)

L'outil `dependency-cruiser` (`pnpm lint:arch`) interdit formellement :
1. `modules/*/domain` et `modules/*/application` : tout import de React, React Native, Expo, Apollo, Drizzle, `src/ui`, `src/core/graphql`, `src/core/database`, ou `app/`.
2. `modules/*/presentation` : import direct de `infrastructure/`.
3. Un module qui importe les dossiers internes d'un autre module (seul `src/modules/<autre>/index.ts` est autorisé).
4. `src/core/**` : tout import de `src/modules/**` ou de `app/`.
5. `src/ui/**` : tout import de `src/modules/**`.
6. Les dépendances cycliques.

---

## 3. Ajout d'un nouveau module métier

Pour ajouter un nouveau module métier :
1. Créer le dossier `src/modules/<nom>/` avec ses quatre couches (`domain`, `application`, `infrastructure`, `presentation`).
2. Créer une façade publique `src/modules/<nom>/index.ts` n'exportant que les types et composants autorisés pour l'extérieur.
3. Ajouter les fabriques d'adaptateurs et de cas d'utilisation dans `src/core/di/container.ts`.
4. Si le module effectue des mutations hors ligne : enregistrer ses `MutationHandler` auprès du `SyncEngine`.

---

## 4. Les ports transverses (`src/core/`)

Les services transverses sont exposés sous forme d'interfaces (ports) dans `src/core/` :
- **Configuration** : `AppConfig` (`core/config/app-config.ts`)
- **Temps & Aléatoire** : `Clock`, `IdGenerator`, `RetryPolicy` (`core/time/`)
- **Journalisation** : `Logger` (`core/logging/`)
- **Stockage non-secret** : `KeyValueStore` (`core/storage/`)
- **Stockage sécurisé** : `TokenStore` (`core/auth/token-store.ts`)
- **Erreurs & Reporting** : `AppError`, `ErrorMapper`, `ErrorReporter` (`core/errors/`)
- **Notifications & Conduite** : `Notifier`, `DrivingAwareNotifier` (`core/notifications/`)
- **Connectivité** : `ConnectivityMonitor`, `ConnectivityStateMachine` (`core/connectivity/`)
- **Session & Auth** : `AuthGateway`, `SessionManager` (`core/auth/`)
- **GraphQL** : `GraphqlExecutor`, `CacheResetter` (`core/graphql/`)
- **Synchronisation & Outbox** : `OutboxRepository`, `SyncEngine`, `MutationHandler` (`core/sync/`)
- **Permissions** : `PermissionPolicy` (`core/permissions/`)
- **Traduction** : `i18n` (`core/i18n/`)

---

## 5. Règles Git et conventions

- **Branches protégées** : `dev`, `preprod`, `main`. On ne pousse jamais directement dessus.
- **Branches de travail** : créées depuis `dev` (`feature/*`, `fix/*`, `chore/*`, `docs/*`, `test/*`).
- **Conventional Commits** : `type(portée): description à l'impératif` en **72 caractères maximum**.
  - Types : `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`, `perf`.
  - Scopes : `auth`, `utilisateurs`, `referentiel`, `signalements`, `alertes`, `navigation`, `contracts`, `docs`, `core`, `ui`, `i18n`, `config`, `sync`.
- **Langue** : Code et identifiants en **anglais** ; documentation et messages de commit en **français**.

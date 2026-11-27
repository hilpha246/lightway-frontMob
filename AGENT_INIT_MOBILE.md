# AGENT_INIT_MOBILE.md — Initialisation du dépôt `lightway-mobile`

> Destinataire : un agent de développement. Lis tout ce fichier avant d'agir.
> Projet : LightWay Cameroon, application mobile du conducteur (Expo, React Native, TypeScript), **hors ligne d'abord**.
> Les dépôts du projet sont `lightway-backend`, `lightway-web` et `lightway-mobile` (celui-ci). Ce dépôt est **autonome** : le backend et l'application web d'administration (Angular) vivent dans d'autres dépôts. **Aucun fichier, paquet ou dossier n'est partagé entre ces dépôts.** Les concepts (erreurs, toasts, connectivité, session) sont les mêmes, mais le code est écrit ici, en entier. N'installe ni monorepo, ni Nx, ni paquet interne, et ne référence aucun chemin d'un autre dépôt.

## 0. Objectif et règle de travail

1. Créer le projet Expo et **toute l'arborescence** du §3.
2. **Implémenter réellement** les éléments transverses marqués `[IMPL]` : erreurs, notifications, connectivité, session et jetons, journal, stockage, configuration, client GraphQL, base locale et outbox, moteur de synchronisation (générique), langue, injection de dépendances, coque de navigation, composants d'interface de base.
3. Pour les modules métier (`src/modules/*`), ne créer **que** les quatre couches avec un `.gitkeep`, plus une `index.ts` vide qui servira de façade publique. Ne pas inventer de logique de navigation, de signalement ou d'alerte.
4. Tout dossier sans fichier réel reçoit un `.gitkeep` ; un dossier qui contient un fichier réel n'en a pas.
5. Respecter la Clean Architecture et SOLID (§2). Si une consigne est ambiguë, choisir l'option la plus simple et la noter dans `docs/DECISIONS.md`.
6. Ne rien affirmer que tu n'as pas exécuté : lance les vérifications du §10 et rapporte le résultat réel.
7. Suivre les **règles Git du projet** (§12) : branches, commits Conventional Commits, PR petites, CI. Le backend est décrit au §5 : la gateway GraphQL est l'unique point d'entrée, avec un seul schéma.

## 1. Pile et initialisation

- **Expo, dernière version stable du SDK**, TypeScript strict, **development build** (pas Expo Go : la localisation en arrière-plan, la reconnaissance vocale et les paquets de cartes hors ligne exigent du code natif). Navigation : `expo-router`. Architecture : nouvelle architecture de React Native par défaut du SDK.
- Gestionnaire de paquets : **pnpm** (ou npm si pnpm gêne la configuration native ; noter le choix). Pas de monorepo.
- Dépendances d'exécution à installer avec `npx expo install` (pour obtenir les versions compatibles du SDK) :
  `expo-router expo-sqlite expo-secure-store expo-localization expo-constants expo-crypto expo-network expo-task-manager expo-background-task expo-location expo-speech expo-audio expo-keep-awake expo-haptics expo-status-bar expo-dev-client react-native-safe-area-context react-native-screens @react-native-community/netinfo @react-native-async-storage/async-storage` (le dernier seulement si le cache Apollo persistant est activé, sinon l'omettre).
- Hors Expo : `@apollo/client graphql drizzle-orm i18next react-i18next`.
- Dev : `drizzle-kit`, `jest-expo`, `@testing-library/react-native`, `eslint` (config Expo), `prettier`, `dependency-cruiser`, `@graphql-codegen/cli` + preset client, `@commitlint/cli` + `@commitlint/config-conventional`, `husky`, `lint-staged` (§12).
- `expo-speech-recognition` (paquet communautaire) et MapLibre (cartes hors ligne) sont **hors de ce lot** : ne pas les installer, mais créer les dossiers d'adaptateurs (`.gitkeep`) pour eux.

```bash
npx create-expo-app@latest lightway-mobile --template default
cd lightway-mobile
# supprimer le contenu d'exemple du modèle (app-example, composants démo) puis installer :
npx expo install expo-sqlite expo-secure-store expo-localization expo-constants expo-crypto expo-network \
  expo-task-manager expo-background-task expo-location expo-speech expo-audio expo-keep-awake \
  expo-haptics expo-dev-client react-native-safe-area-context react-native-screens \
  @react-native-community/netinfo
pnpm add @apollo/client graphql drizzle-orm i18next react-i18next
pnpm add -D drizzle-kit jest-expo @testing-library/react-native dependency-cruiser prettier \
  @graphql-codegen/cli @graphql-codegen/client-preset
```

Si le modèle ou une commande a changé, lis l'aide (`--help`) et adapte. Dans `app.json` / `app.config.ts` : `name`, `slug`, `scheme: "lightway"`, `plugins` pour `expo-router`, `expo-sqlite`, `expo-secure-store`, `expo-localization`, `expo-location` (textes d'autorisation en français, **sans** activer l'arrière-plan tant que le module de navigation n'est pas écrit : noter l'oubli volontaire dans `docs/DECISIONS.md`). `tsconfig` : `strict`, alias `@/*` → `src/*`.

## 2. Principes d'architecture

| Couche | Dossier (par module) | Règle |
|---|---|---|
| Domaine | `domain/` | TypeScript pur. Aucun import de `react`, `react-native`, `expo-*`, Apollo, Drizzle. |
| Application | `application/` | Cas d'utilisation = une classe ou fonction, TypeScript pur, dépend de **ports** (interfaces). |
| Infrastructure | `infrastructure/` | Adaptateurs : base locale (`local/`), GraphQL (`remote/`), capteurs et voix (`device/`). |
| Présentation | `presentation/` | Écrans, composants, hooks. N'appelle que les cas d'utilisation. |
| Composition | `src/core/di/container.ts` | **Seul** endroit qui choisit les adaptateurs. |

Un module n'importe que la **façade publique** (`index.ts`) d'un autre module, jamais ses dossiers internes. Les services transverses sont des ports dans `src/core/<service>/` avec leur adaptateur Expo à côté. L'application travaille d'abord sur la **base locale** : le réseau ne sert qu'à synchroniser, jamais de source de vérité pour l'écran de navigation ou d'alerte.

## 3. Arborescence à créer

`[IMPL]` = écrire le code du §7. `[KEEP]` = `.gitkeep` seulement. Les noms de fichiers sont normatifs.

```
lightway-mobile/
├── .github/
│   ├── workflows/ci.yml                     [IMPL] §12
│   ├── pull_request_template.md             [IMPL]
│   └── CODEOWNERS                           [IMPL] lignes TODO
├── .editorconfig, .prettierrc, .gitignore   [IMPL] .gitignore : node_modules, .expo, dist, ios/, android/, .env*, generated/*
├── .env.example                             [IMPL] valeurs factices uniquement
├── commitlint.config.cjs                    [IMPL] §12
├── scripts/sync-schema.mjs                  [IMPL] §5
├── AGENTS.md                                [IMPL] règles §2 et §9 pour les futurs agents
├── README.md                                [IMPL] démarrage (development build), scripts, structure
├── docs/DECISIONS.md                        [IMPL]
├── app.config.ts (ou app.json)              [IMPL] §1
├── drizzle.config.ts                        [IMPL]
├── codegen.ts                               [IMPL] §7.10
├── .dependency-cruiser.cjs                  [IMPL] §9
├── assets/i18n/                             (non utilisé : les langues sont dans src/core/i18n/locales)
├── schema/schema.graphql                    [IMPL] copie du contrat backend (§5) ; sinon .gitkeep
├── app/                                     routes expo-router (fines : elles montent des écrans de modules)
│   ├── _layout.tsx                          [IMPL] fournisseurs, garde de session, ErrorBoundary
│   ├── (auth)/_layout.tsx, login.tsx        [IMPL] connexion minimale
│   ├── (tabs)/_layout.tsx                   [IMPL] onglets : navigation, signalements, profil
│   ├── (tabs)/index.tsx, reports.tsx, profile.tsx   [IMPL] écrans vides « à venir »
│   ├── +not-found.tsx                       [IMPL]
│   └── +html.tsx                            (ne pas créer ; application native)
└── src/
    ├── core/
    │   ├── config/        app-config.ts                                                   [IMPL]
    │   ├── di/            container.ts, container-context.tsx                             [IMPL]
    │   ├── errors/        app-error.ts, error-code.ts, error-mapper.ts,
    │   │                  error-reporter.ts, error-boundary.tsx, global-handlers.ts       [IMPL]
    │   ├── notifications/ notifier.ts, toast-store.ts, toast-host.tsx, toast-notifier.ts,
    │   │                  driving-aware-notifier.ts, driving-state.ts                     [IMPL]
    │   ├── connectivity/  connectivity-monitor.ts, connectivity-state-machine.ts,
    │   │                  netinfo-connectivity-monitor.ts, gateway-prober.ts,
    │   │                  use-connectivity.ts, offline-banner.tsx                         [IMPL]
    │   ├── auth/          session.ts, session-manager.ts, auth-gateway.ts,
    │   │                  graphql-auth-gateway.ts, secure-store-token-store.ts,
    │   │                  token-store.ts, use-session.ts                                  [IMPL]
    │   ├── graphql/       apollo-client.factory.ts, links/ (request-id, connectivity,
    │   │                  auth, retry, error-mapping), graphql-executor.ts,
    │   │                  apollo-graphql-executor.ts, generated/.gitkeep (contenu ignoré par Git) [IMPL]
    │   ├── database/      client.ts, migrate.ts, schema/ (outbox.ts, kv.ts, sync-state.ts),
    │   │                  migrations/ (générées par drizzle-kit)                          [IMPL]
    │   ├── sync/          outbox.ts, outbox-repository.ts, sync-engine.ts,
    │   │                  mutation-handler.ts, background-sync-task.ts                    [IMPL]
    │   ├── storage/       key-value-store.ts, sqlite-key-value-store.ts                    [IMPL]
    │   ├── logging/       logger.ts, console-logger.ts, bounded-log-buffer.ts              [IMPL]
    │   ├── i18n/          i18n.ts, locales/fr.json, locales/en.json                         [IMPL]
    │   ├── permissions/   permission-policy.ts, role-permission-policy.ts                   [IMPL]
    │   ├── time/          clock.ts, system-clock.ts, id-generator.ts, uuid-id-generator.ts,
    │   │                  retry-policy.ts                                                  [IMPL]
    │   └── testing/       fakes (FakeNotifier, FakeConnectivityMonitor, FakeClock,
    │                      InMemoryTokenStore, FakeLogger, InMemoryOutbox)                [IMPL]
    ├── ui/                composants sans logique métier : Screen, Button (grande cible tactile),
    │                      TextField, FormFieldError, EmptyState, LoadingView, ConfirmDialog,
    │                      theme/ (couleurs clair/sombre, tailles, espacements)             [IMPL]
    └── modules/                                                                          [KEEP]
        ├── auth/            domain, application, infrastructure/{local,remote}, presentation, index.ts
        ├── profile/         idem (profil, consentements)
        ├── referential/     idem (zones, paquets hors ligne : RF)
        ├── reports/         idem (signalements, voix : SG), infrastructure/{local,remote,device}
        ├── alerts/          idem (alertes vocales : AL), infrastructure/{local,device}
        ├── navigation/      idem (guidage, localisation : NV), infrastructure/{local,remote,device}
        ├── map/             idem (cartes hors ligne), infrastructure/device
        └── settings/        idem
```

Pour chaque module : `domain/{entities,value-objects,services,ports}`, `application/{use-cases,services}`, `infrastructure/{local,remote,device}`, `presentation/{screens,components,hooks}` (sauf indication contraire), chacun avec un `.gitkeep`, plus `index.ts` contenant uniquement `export {};` et le commentaire `// Façade publique du module : n'exporter que ce que les autres modules ont le droit d'utiliser.`

Le dossier `app/` ne contient que des fichiers de routes minces. La connexion (`app/(auth)/login.tsx`) est le seul écran métier à implémenter : il valide la chaîne complète (client GraphQL, erreurs, toast, session, connectivité).

## 4. Contrats communs

- **Résultats** : les opérations qui peuvent échouer de façon prévue retournent `Result<T, AppError>` (`{ ok: true, value } | { ok: false, error }`). Les exceptions sont réservées aux erreurs inattendues.
- **Aucun texte utilisateur codé en dur** : clés de traduction (`errors.UNAUTHENTICATED`, …) via i18next.
- **Aucune donnée personnelle** dans les journaux ni les rapports (pas de courriel, de jeton, de position).
- Chaque requête GraphQL porte `x-request-id` (UUID).
- Aucun appel réseau n'est nécessaire pour qu'un écran déjà chargé reste utilisable : l'état hors ligne est un état normal, pas une erreur.
- Conduite : aucune fenêtre bloquante ni toast à lire quand le moteur de navigation est actif (voir `DrivingAwareNotifier`).

## 5. Backend : ce que l'on sait et ce qu'il faut confirmer

Source : document « lightway-backend : architecture et règles de travail ». Les dépôts du projet sont `lightway-backend`, `lightway-web` et `lightway-mobile`.

**Ce que dit le backend :**
- `gateway/` (NestJS, GraphQL) est le **point d'entrée unique** des clients : il authentifie les requêtes, compose le GraphQL et appelle les services en REST. Il ne contient aucune logique métier.
- Les services sont `auth-service` (UT01 à UT03) et `utilisateurs-service` (UT04 à UT07) ; d'autres s'ajoutent au fil des étapes. Un client ne les appelle **jamais** directement.
- **Il n'y a qu'un seul schéma GraphQL**, `contracts/graphql/schema.graphql` du dépôt backend. Pas de fédération, pas de routeur Apollo, pas de sous-graphes : le client ne connaît qu'un point d'entrée GraphQL.
- Règle d'évolution : le backend **ajoute** puis **déprécie avant de supprimer**. Le client ne dépend jamais d'un champ absent du schéma et traite les avertissements de dépréciation de `codegen` comme des tâches à planifier.
- Environnements : `dev`, `preprod`, `main` (production plus tard). Aucun secret dans Git.

**Le schéma dans ce dépôt.** Le fichier `schema/schema.graphql` est une **copie versionnée du contrat** (ce n'est pas un fichier généré). Le script `scripts/sync-schema.mjs` (`pnpm schema:sync`) la met à jour depuis un clone local du backend (`LIGHTWAY_BACKEND_PATH`, par défaut `../lightway-backend`, branche `dev`) ou depuis une URL (`LIGHTWAY_SCHEMA_URL`) ; sans l'un des deux, il s'arrête avec un message clair. La mise à jour passe par une PR dédiée `chore(contracts): met à jour le schéma GraphQL` qui liste les champs ajoutés et dépréciés. Si le fichier est absent (backend pas encore prêt), crée `schema/.gitkeep` et continue : le lot n'écrit aucune opération métier.

**Hypothèses du lot, non décrites par le document backend, à confirmer avec l'équipe backend.** Si `schema.graphql` les contredit, **le schéma a raison** : adapte uniquement `core/` et note l'écart dans `docs/DECISIONS.md`.
- Erreurs GraphQL avec `extensions.code` parmi `UNAUTHENTICATED`, `FORBIDDEN`, `VALIDATION_FAILED`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `INTERNAL`, et `extensions.traceId` ; `VALIDATION_FAILED` ajoute `extensions.fields: Record<string, string[]>`.
- Les mutations métier renvoient un type `…Payload` avec `userErrors` pour les refus attendus.
- Authentification (UT01 à UT03, via la gateway) : mutations `login(input)`, `refreshSession(input)`, `logout(input)` avec `clientType: MOBILE`. Jeton d'accès de 15 min, gardé **en mémoire**. Pour le mobile, le **jeton de renouvellement est renvoyé dans la réponse** (pas de cookie) et stocké dans `expo-secure-store` ; les renouvellements le font tourner : toujours remplacer l'ancien.
- Mutations d'écriture idempotentes avec `clientMutationId` (UUID).
- En-tête `apollo-require-preflight: true`, méthode POST.
- Point de santé `GET {healthUrl}` répondant 2xx quand la gateway est joignable.
- Environnements : `APP_ENV` vaut `dev`, `preprod` ou `production` ; l'URL de la gateway vient de `EXPO_PUBLIC_GATEWAY_URL` (`.env.example` factice versionné, `.env*` réels ignorés).

Les documents d'authentification (`login`, `refreshSession`, `logout`) sont écrits comme **chaînes GraphQL en ligne** dans l'adaptateur d'authentification (qui utilise `fetch`) : ils ne dépendent donc pas de `codegen`.

## 6. Ordre de réalisation

1. Projet, dépendances, `app.config`, alias, thème (§1).
2. Arborescence complète avec `.gitkeep` (§3), **avant tout code**.
3. `core/config`, `core/time`, `core/logging`, `core/errors`, `core/storage`.
4. `core/notifications`, `core/connectivity`.
5. `core/database`, `core/sync`.
6. `core/auth`, `core/permissions`, `core/graphql`.
7. `core/i18n`, `core/di`, `ui/`, routes `app/`, écran de connexion.
8. Tests (§10), règles de couches (§9), `README.md`, `AGENTS.md`, `docs/DECISIONS.md`.
9. Vérifications (§10). Une branche et au moins un commit par étape, selon le plan de branches du §12.

## 7. Éléments transverses à implémenter

### 7.1 Configuration — `core/config`

```ts
export interface AppConfig {
  readonly gatewayUrl: string;      // ex. https://api.example.cm/graphql
  readonly healthUrl: string;       // ex. https://api.example.cm/health
  readonly defaultLanguage: 'fr' | 'en';
  readonly phase: 1 | 2 | 3;
  readonly environment: 'dev' | 'preprod' | 'production';   // APP_ENV
}
```
Construit à partir de `expo-constants` (`extra` dans `app.config.ts`, valeurs par variable d'environnement `EXPO_PUBLIC_*`). Aucun autre fichier ne lit `process.env` ni `Constants`.

### 7.2 Temps, identifiants, reprise — `core/time`

- `Clock { now(): Date }`, `SystemClock`. `IdGenerator { uuid(): string }`, `UuidIdGenerator` (`expo-crypto` : `randomUUID()`).
- `RetryPolicy` : fonction pure `nextDelayMs(attempt): number | null`, défaut 400 → 1200 → 3000 ms avec 20 % d'aléa, puis `null`. Reprendre seulement `NETWORK` et `TIMEOUT`, et les mutations qui portent un `clientMutationId`.

### 7.3 Journal — `core/logging`

`Logger { debug|info|warn|error(msg, ctx?) }`. `ConsoleLogger` filtre les clés sensibles (`password`, `token`, `accessToken`, `refreshToken`, `email`, `latitude`, `longitude`). `BoundedLogBuffer` garde les 200 dernières lignes en mémoire (utile pour un futur envoi de diagnostic) ; ne jamais les écrire sur disque dans ce lot.

### 7.4 Stockage — `core/storage`

`KeyValueStore { get(key): Promise<string|null>; set(key, value): Promise<void>; remove(key): Promise<void> }`, adaptateur `SqliteKeyValueStore` (table `kv` de la base locale). Pour les secrets, ne **pas** utiliser ce port : voir `TokenStore` (§7.7).

### 7.5 Erreurs — `core/errors`

```ts
export type ErrorCode =
  | 'NETWORK_OFFLINE' | 'NETWORK' | 'TIMEOUT'
  | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'VALIDATION_FAILED'
  | 'NOT_FOUND' | 'CONFLICT' | 'RATE_LIMITED' | 'INTERNAL'
  | 'PERMISSION_DENIED' | 'STORAGE' | 'UNKNOWN';

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly messageKey: string,                         // ex. 'errors.FORBIDDEN'
    readonly options: { fields?: Record<string, string[]>; traceId?: string;
                        retryable?: boolean; cause?: unknown } = {},
  ) { super(code); this.name = 'AppError'; }
}
export type Result<T, E = AppError> = { ok: true; value: T } | { ok: false; error: E };
export const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
export const fail = <E = AppError,>(error: E): Result<never, E> => ({ ok: false, error });

export interface ErrorMapper { map(error: unknown): AppError; }
export interface ErrorReporter { report(error: AppError, context?: Record<string, unknown>): void; }
```
`GraphqlErrorMapper` : `AppError` rendue telle quelle ; erreur Apollo avec `graphQLErrors[0].extensions.code` ; `networkError` → `NETWORK` ; `AbortError` → `TIMEOUT` ; erreur SQLite → `STORAGE` ; reste → `UNKNOWN`. En cas de plusieurs erreurs : `UNAUTHENTICATED` > `FORBIDDEN` > `VALIDATION_FAILED` > autres. `retryable` vrai pour `NETWORK`, `TIMEOUT`, `RATE_LIMITED`.

`ConsoleErrorReporter` : via `Logger.error` (point d'extension ; ne brancher aucun service externe). `ErrorBoundary` (composant de classe) : affiche un écran de secours avec bouton « Réessayer » (clé `common.retry`) et reporte l'erreur. `global-handlers.ts` : installe `ErrorUtils.setGlobalHandler` et le suivi des promesses non gérées, mappe, reporte, notifie (sauf `NETWORK_OFFLINE`), dédoublonne sur 3 s ; ne ferme jamais l'application d'office.

### 7.6 Notifications — `core/notifications`

```ts
export type NotificationLevel = 'success' | 'info' | 'warning' | 'error';
export interface Notification {
  level: NotificationLevel;
  messageKey: string;
  params?: Record<string, unknown>;
  dedupeKey?: string;
  durationMs?: number;                // défaut 4000 (error : 7000)
  spokenKey?: string;                 // phrase courte à dire en conduite (facultatif)
  action?: { labelKey: string; run: () => void };
}
export interface Notifier {
  show(n: Notification): void;
  success(key: string, params?: Record<string, unknown>): void;
  info(key: string, params?: Record<string, unknown>): void;
  warning(key: string, params?: Record<string, unknown>): void;
  error(key: string, params?: Record<string, unknown>): void;
  dismiss(dedupeKey: string): void;
}
```
- `toast-store.ts` : petit magasin externe (`useSyncExternalStore`, sans bibliothèque) contenant la file ; une toast visible à la fois, dédoublonnage par `dedupeKey`, file d'attente pour `error`.
- `ToastHost` : composant monté une fois dans `app/_layout.tsx`, au-dessus des écrans, sous la zone sûre ; accessible (`accessibilityLiveRegion`, `accessibilityRole="alert"` pour `error`), cible tactile ≥ 48 dp pour l'action.
- `ToastNotifier` : implémentation du port sur ce magasin.
- `DrivingAwareNotifier` : décorateur d'un `Notifier`, lit `DrivingState` (`isDriving(): boolean`, abonnable ; valeur `false` par défaut tant que le module de navigation n'existe pas). En conduite : n'affiche pas de toast ; si `spokenKey` est fourni, appelle un port `SpeechOutput.say(text)` (déclaré ici, adaptateur `expo-speech` dans `core/notifications/expo-speech-output.ts`) ; les niveaux `success`/`info` sont supprimés, `warning`/`error` sont dits en une phrase. À l'arrêt, délègue au notifier interne.

### 7.7 Connectivité — `core/connectivity`

```ts
export type ConnectivityStatus = 'ONLINE' | 'LIMITED' | 'OFFLINE';
export interface ConnectivityMonitor {
  getStatus(): ConnectivityStatus;
  subscribe(listener: (s: ConnectivityStatus) => void): () => void;
  recordRequestSuccess(): void;
  recordRequestFailure(kind: 'NETWORK' | 'TIMEOUT'): void;
  checkNow(): Promise<ConnectivityStatus>;
}
```
`ConnectivityStateMachine` (classe pure, testable avec `FakeClock`, sans React ni Expo) :
- Entrées : `rawSignal({ isConnected, isInternetReachable })`, `probeResult(ok)`, `requestSuccess`, `requestFailure`.
- Règles : `isConnected=false` → `OFFLINE` après **1,5 s** de stabilité (anti-rebond) ; `isConnected=true` → sonde, état provisoire `LIMITED` jusqu'au résultat ; sonde réussie → `ONLINE` ; **2 échecs consécutifs** (sonde ou requête réelle) en `ONLINE` → `LIMITED` ; en `LIMITED`/`OFFLINE` avec réseau présent, nouvelle sonde avec attente 15 s → 30 s → 60 s (plafond) ; un succès de requête réelle remet `ONLINE` et l'attente à 15 s.
- Le signal du système (y compris `isInternetReachable`) n'est **qu'une entrée** : il ne suffit jamais à conclure `ONLINE` (un Wi-Fi sans accès réel est fréquent).

`GatewayProber` : `fetch(healthUrl, { cache: 'no-store', signal })` avec délai **4 s**, réussite = 2xx, aucune donnée envoyée.

`NetInfoConnectivityMonitor` : s'abonne à `@react-native-community/netinfo` (`NetInfo.addEventListener`), alimente la machine, planifie les sondes ; suspend les sondes planifiées quand l'application passe en arrière-plan (`AppState`) et sonde une fois au retour au premier plan. `use-connectivity.ts` : hook `useConnectivity()` (via `useSyncExternalStore`) qui renvoie `status`, `isOnline`, `canSync`. `OfflineBanner` : bandeau persistant en haut sous la zone sûre ; `OFFLINE` → « Hors ligne », `LIMITED` → « Connexion instable », rien si `ONLINE`. Au retour à `ONLINE` après `OFFLINE` ou `LIMITED` : un seul toast `connectivity.restored` (jamais en conduite, `DrivingAwareNotifier` s'en charge) et déclenchement d'une synchronisation.

### 7.8 Authentification et session — `core/auth`

```ts
export type Role = 'CONDUCTEUR' | 'ADMIN' | 'SUPER_ADMIN';
export interface Session {
  accessToken: string; expiresAt: Date;
  user: { id: string; role: Role; displayName: string };
}
export interface TokenStore {                      // le jeton d'accès reste en mémoire
  getAccess(): Session | null;
  setAccess(s: Session | null): void;
  getRefresh(): Promise<string | null>;            // jeton de renouvellement : SecureStore
  setRefresh(token: string | null): Promise<void>;
}
export interface AuthGateway {
  login(email: string, password: string): Promise<Result<{ session: Session; refreshToken: string }>>;
  refresh(refreshToken: string): Promise<Result<{ session: Session; refreshToken: string }>>;
  logout(refreshToken: string | null): Promise<Result<void>>;
}
```
- `SecureStoreTokenStore` : `expo-secure-store` pour le jeton de renouvellement, clé `lw.refresh`, `keychainAccessible: AFTER_FIRST_UNLOCK`. Aucun jeton dans `AsyncStorage`, SQLite ou le journal.
- `GraphqlAuthGateway` : `fetch` direct (pas Apollo, pour éviter une dépendance circulaire avec le lien d'authentification), `clientType: MOBILE`, en-têtes du §5, erreurs converties par `ErrorMapper`.
- `SessionManager` : `login()`, `logout()` (vide la session, le cache Apollo via `CacheResetter`, **et conserve la base locale** : les données de conduite hors ligne ne dépendent pas du compte ; supprime seulement les données personnelles listées dans `docs/DECISIONS.md`, vide au départ), `getValidAccessToken()`, `restore()`. **Renouvellement en vol unique** (un `Promise` partagé) ; renouvelle quand `expiresAt - now < 60 s` ; remplace le jeton de renouvellement à chaque rotation ; si le serveur répond `UNAUTHENTICATED` → session vidée, redirection vers `/login`, toast `auth.sessionExpired`. **Hors ligne** : si le renouvellement échoue pour une raison réseau, la session reste **valide localement** (le conducteur doit pouvoir naviguer) ; seule une réponse `UNAUTHENTICATED` du serveur la ferme.
- `use-session.ts` : hook `useSession()` pour les écrans et la garde de `app/_layout.tsx`.

### 7.9 Base locale et synchronisation — `core/database`, `core/sync`

- `database/client.ts` : ouvre la base `lightway.db` avec `expo-sqlite`, active `PRAGMA journal_mode = WAL` et `foreign_keys = ON`, expose l'instance Drizzle ; `migrate.ts` applique les migrations au démarrage (écran de chargement tant que ce n'est pas fini). Tables du socle : `outbox`, `kv`, `sync_state`.
- `outbox` : `id` (UUID, = `clientMutationId`), `type`, `payload` (JSON), `status` (`PENDING | SENDING | FAILED | DONE`), `attempts`, `nextAttemptAt`, `lastErrorCode`, `createdAt`. `OutboxRepository` : `enqueue`, `nextBatch(limit)`, `markSending/markDone/markFailed`, `purgeDone(olderThan)`.
- `MutationHandler` : `{ type: string; send(payload, clientMutationId): Promise<Result<void>> }`. Les modules enregistreront leurs gestionnaires plus tard ; le socle fournit seulement l'enregistrement (`SyncEngine.register(handler)`).
- `SyncEngine` : `flush()` envoie les éléments `PENDING` **un par un**, dans l'ordre de création, **seulement si** `ConnectivityMonitor` n'est pas `OFFLINE` et si le jeton est valide (renouvellement d'abord) ; succès → `DONE` ; erreur `retryable` → `PENDING` avec attente croissante (`RetryPolicy`) ; erreur définitive (`VALIDATION_FAILED`, `FORBIDDEN`, `CONFLICT`) → `FAILED` avec `lastErrorCode` ; `SENDING` restés bloqués au démarrage → `PENDING`. Un seul `flush` à la fois (verrou). Déclenché : au retour de la connectivité, au premier plan, et par la tâche d'arrière-plan.
- `background-sync-task.ts` : enregistre une tâche `expo-background-task` qui appelle `SyncEngine.flush()` ; la définition (`TaskManager.defineTask`) est faite **en portée globale** d'un module importé par `app/_layout.tsx`. Le système décide du moment d'exécution : ne rien promettre de précis dans l'interface.

### 7.10 Client GraphQL — `core/graphql`

```ts
export interface GraphqlExecutor {
  query<TData, TVars>(doc: TypedDocumentNode<TData, TVars>, vars?: TVars,
    opts?: { fetchPolicy?: 'cache-first' | 'network-only' }): Promise<Result<TData>>;
  mutate<TData, TVars>(doc: TypedDocumentNode<TData, TVars>, vars?: TVars): Promise<Result<TData>>;
}
export interface CacheResetter { reset(): Promise<void>; }
```
`ApolloGraphqlExecutor` est la seule classe qui appelle `client.query/mutate` ; elle convertit toute exception en `Result` via `ErrorMapper`. **Le cache Apollo n'est jamais la source de vérité** : SQLite l'est ; Apollo ne sert qu'à des lectures de confort, et aucun module de navigation ou d'alerte ne le lit.

`apollo-client.factory.ts` : `InMemoryCache` (identifiant par `id`) et chaîne de liens **dans cet ordre** :
1. `requestIdLink` : `x-request-id` ;
2. `connectivityLink` : si `OFFLINE`, échoue tout de suite avec `AppError('NETWORK_OFFLINE')` sans toucher au réseau ; sinon passe, puis rapporte succès/échec au `ConnectivityMonitor` ;
3. `authLink` : `Authorization: Bearer` via `SessionManager.getValidAccessToken()` ; sur `UNAUTHENTICATED`, un seul renouvellement puis **une** relecture ;
4. `retryLink` : `RetryPolicy` pour les lectures et les mutations avec `clientMutationId` ;
5. `errorMappingLink` : erreurs → `AppError` ;
6. `HttpLink` : `uri = gatewayUrl`, POST, `apollo-require-preflight: true`.
Délai de requête de 15 s (`AbortController`). Les requêtes persistées et le cache persistant sont **hors lot** : `// TODO(persisted-queries)`.

`codegen.ts` : schéma `./schema/schema.graphql` (copie du contrat backend, §5), documents `src/modules/**/infrastructure/remote/**/*.graphql`, sortie `src/core/graphql/generated/` (preset `client`). Script `pnpm codegen`, exécuté avant `tsc` et les tests (`pretest`, `pretsc`) car `generated/` n'est pas versionné (seul le `.gitkeep` l'est) ; l'absence du schéma ou de documents ne fait pas échouer. Les avertissements de dépréciation sont affichés, pas bloquants.

### 7.11 Droits — `core/permissions`

`PermissionPolicy { can(p: Permission): boolean }`, `type Permission = 'reports.create' | 'reports.confirm' | 'navigation.use' | 'settings.edit'`. `RolePermissionPolicy` : CONDUCTEUR a tout ce qui est listé ; les rôles ADMIN et SUPER_ADMIN n'utilisent pas l'application mobile (la connexion d'un compte non CONDUCTEUR affiche `auth.mobileOnlyForDrivers`, sans conserver de session). Confort d'interface : le serveur reste l'autorité.

### 7.12 Langue — `core/i18n`

`i18next` + `react-i18next`, langue initiale = locale de l'appareil (`expo-localization`) si `fr` ou `en`, sinon `fr` ; repli `fr` ; choix mémorisé via `KeyValueStore`. Fichiers JSON **empaquetés** (l'application doit fonctionner hors ligne). Clés minimales en `fr` et `en` :

```
common.{save,cancel,confirm,delete,close,retry,loading}
errors.{NETWORK_OFFLINE,NETWORK,TIMEOUT,UNAUTHENTICATED,FORBIDDEN,VALIDATION_FAILED,
        NOT_FOUND,CONFLICT,RATE_LIMITED,INTERNAL,PERMISSION_DENIED,STORAGE,UNKNOWN}
auth.{login.title,login.email,login.password,login.submit,sessionExpired,logout,mobileOnlyForDrivers}
connectivity.{offline,limited,restored}
sync.{pending,failed}
layout.{tabs.navigation,tabs.reports,tabs.profile,notFound.title,comingSoon}
```
Un test vérifie que `fr.json` et `en.json` ont les mêmes clés.

### 7.13 Composition — `core/di`

`container.ts` : fonction `createContainer(config): Container` qui construit **tous** les adaptateurs dans l'ordre de dépendance (config → clock/id → logger → storage/base → errorMapper/reporter → connectivity → tokenStore → authGateway → sessionManager → apollo → executor → outbox → syncEngine → notifier (ToastNotifier enveloppé par DrivingAwareNotifier) → permissions) et renvoie un objet typé. `container-context.tsx` : `ContainerProvider` et `useContainer()`. Aucun singleton global importé directement par les modules : ils reçoivent leurs ports par le conteneur (les modules futurs ajouteront leurs fabriques à la fin de `createContainer`).

### 7.14 Interface commune et routes — `src/ui`, `app/`

- `Screen` (zone sûre, défilement optionnel, `OfflineBanner` en tête), `Button` (hauteur ≥ 48 dp, état de chargement, `accessibilityRole`), `TextField` (étiquette, erreur, `accessibilityLabel`), `FormFieldError` (affiche `AppError.fields`), `EmptyState`, `LoadingView`, `ConfirmDialog`. Thèmes clair et sombre suivant `useColorScheme`, contraste suffisant, tailles de police qui respectent le réglage système.
- `app/_layout.tsx` : charge les migrations, crée le conteneur, monte `ContainerProvider`, `ErrorBoundary`, `ToastHost`, initialise `restore()` de la session, installe les gestionnaires globaux, importe la tâche d'arrière-plan, garde l'écran de démarrage (`expo-splash-screen`) jusqu'à ce que la base et la session soient prêtes ; redirige vers `/(auth)/login` si aucune session. `(tabs)` : trois onglets avec écrans « à venir » (`layout.comingSoon`).

## 8. Ce qui est volontairement laissé aux modules

Localisation en arrière-plan et service de premier plan, moteur de navigation, reconnaissance et synthèse vocale métier, enregistrement audio, cartes MapLibre hors ligne, paquets de zones, signalements et alertes. Ne crée **aucun** fichier de logique pour eux ; seulement leurs dossiers.

## 9. Règles de couches (à faire respecter par outil)

`.dependency-cruiser.cjs` interdit :
- `modules/*/domain` et `modules/*/application` : tout import de `react`, `react-native`, `expo-*`, `@apollo/*`, `drizzle-orm`, `src/ui`, `src/core/graphql`, `src/core/database`, `app/` ;
- `modules/*/presentation` : import de `infrastructure/` ;
- un module qui importe autre chose que `modules/<autre>/index.ts` ;
- `src/core/**` : import de `src/modules/**` ou de `app/` ;
- `src/ui/**` : import de `src/modules/**` ;
- cycles.
Script `pnpm lint:arch`. `AGENTS.md` reprend ces règles, la liste des ports de `core/`, et la consigne « un nouveau module = un dossier `src/modules/<nom>` avec ses quatre couches et sa façade `index.ts`, ses fabriques ajoutées à `createContainer`, ses gestionnaires de mutation enregistrés auprès de `SyncEngine` ».

## 10. Tests et vérifications

Écrire, avec les faux de `core/testing` (Jest avec `jest-expo`) :
1. `ConnectivityStateMachine` : anti-rebond 1,5 s ; deux échecs → `LIMITED` ; attente 15/30/60 s ; succès de requête → `ONLINE` ; `isInternetReachable=true` ne suffit pas.
2. `GraphqlErrorMapper` : chaque code, priorité entre plusieurs erreurs, erreur réseau, délai, `fields`.
3. `SessionManager` : renouvellement en vol unique, rotation du jeton de renouvellement, échec réseau → session conservée, `UNAUTHENTICATED` → session fermée.
4. `authLink` : un seul rejeu après `UNAUTHENTICATED` ; `connectivityLink` : `OFFLINE` → échec immédiat sans appel réseau.
5. `OutboxRepository` + `SyncEngine` (base SQLite en mémoire ou faux) : ordre de création, idempotence (même `clientMutationId` renvoyé tel quel), reprise des `SENDING` au démarrage, erreur définitive → `FAILED`, pas d'envoi hors ligne, un seul `flush` à la fois.
6. `toast-store` : dédoublonnage, file des erreurs ; `DrivingAwareNotifier` : en conduite, pas de toast, phrase dite pour `warning`/`error` seulement.
7. i18n : mêmes clés en `fr` et `en`.
8. Un test de composant de `OfflineBanner` (selon l'état).

Commandes à exécuter et dont tu rapporteras le résultat réel :

```bash
pnpm format:check
pnpm lint
pnpm lint:arch      # test d'architecture
pnpm tsc --noEmit
pnpm test --watchAll=false
npx expo-doctor
npx expo export --platform android   # vérifie que l'ensemble se compile
git status --short                   # aucun fichier inattendu
```
Si une commande échoue, corrige ; si tu ne peux pas, dis-le dans `docs/DECISIONS.md` et dans ta réponse finale. Tu ne peux sans doute pas lancer l'application sur un appareil : dis-le plutôt que de le laisser croire testé.

## 11. Critères d'acceptation

- [ ] Toute l'arborescence du §3 existe ; chaque dossier vide a un `.gitkeep` ; aucune logique métier dans `src/modules/*`.
- [ ] Tous les éléments `[IMPL]` existent, typés strictement, sans `any` non justifié.
- [ ] `lint`, `lint:arch`, `tsc`, tests, `expo-doctor` et l'export passent (ou l'écart est documenté).
- [ ] Aucun import de `core/` vers `modules/`, ni de `domain/` vers `react`/`expo-*`.
- [ ] Le jeton de renouvellement n'existe que dans `expo-secure-store` ; aucun jeton ni donnée personnelle dans SQLite, `AsyncStorage` ou les journaux.
- [ ] Tout texte visible passe par une clé de traduction.
- [ ] L'application démarre et affiche la connexion sans réseau (base migrée, langue chargée, bandeau « Hors ligne » visible).
- [ ] Le dépôt ne référence aucun paquet ou chemin d'un autre dépôt (backend et Angular compris) ; le schéma n'y figure que comme copie du contrat (§5).
- [ ] Aucun fichier généré ni dossier de construction n'est versionné ; aucun secret ; aucun code commenté.
- [ ] `commitlint`, `husky`, `lint-staged`, `.editorconfig`, Prettier, `ci.yml`, modèle de PR et `CODEOWNERS` existent ; tous les commits respectent le format (72 caractères maximum).
- [ ] Les hypothèses du §5 sont reprises dans `docs/DECISIONS.md` sous « À confirmer avec le backend ».
- [ ] `README.md`, `AGENTS.md` et `docs/DECISIONS.md` sont rédigés.

## 12. Hors périmètre de ce lot

Tous les modules métier ; mutation par lot ; requêtes persistées et cache Apollo persistant ; reconnaissance vocale ; MapLibre ; localisation en arrière-plan ; notifications push ; rapport d'erreurs vers un service externe ; tests de bout en bout sur appareil ; construction et distribution des applications (EAS ou autre).

## 12. Règles Git (celles de `lightway-backend`, sections 2 à 8, valables ici)

- **Branches protégées** : `dev` (intégration), `preprod`, `main`. Pas de poussée directe, pas de force push. Flux : `feature/*` → PR → `dev` → PR → `preprod` → PR → `main`. Tu **ne pousses jamais** sur ces trois branches et tu ne fusionnes rien. Si `dev` n'existe pas localement, crée-la depuis `main` et signale-le (la protection des branches est faite par un humain dans les réglages du dépôt).
- **Branches de travail** : toujours créées depuis `dev`. Préfixes : `feature/`, `fix/`, `refactor/`, `chore/`, `docs/`, `test/`, `hotfix/`. Nom : minuscules, tirets, sans accents, 3 à 5 mots, `type/<cas-ou-composant>-<description>`.
- **Commits** : Conventional Commits, `type(portée): résumé à l'impératif`, **72 caractères au maximum**. Types : `feat fix refactor test docs chore ci perf`. Portées du backend à reprendre quand elles s'appliquent : `auth`, `utilisateurs`, `referentiel`, `signalements`, `alertes`, `navigation`, `contracts`, `docs`. Portées **proposées** pour ce dépôt : `core`, `ui`, `i18n`, `config`, `sync`. Un commit = un changement cohérent ; pas de « wip » ni de « correction ».
- **Pull requests** : une PR = une fonctionnalité ou un correctif, idéalement **moins de 400 lignes** ; titre au format d'un commit ; description : quoi, pourquoi, comment tester, cas d'utilisation concerné ; une approbation minimum d'un coéquipier ; on ne valide jamais sa propre PR. Fusion en **squash** de `feature/*` vers `dev`, en **commit de fusion** de `dev` vers `preprod` et de `preprod` vers `main`. La branche est supprimée après fusion.
- **Dépendances** : une PR `chore` dédiée, jamais mêlée à une fonctionnalité.
- **Dépôt propre** : pas de code commenté, pas de fichiers générés, pas de dossier de construction (`node_modules/`, `.expo/`, `dist/`, `ios/`, `android/`, `src/core/graphql/generated/*` sauf `.gitkeep`). Aucun secret dans Git ; si un secret est poussé, le changer immédiatement puis nettoyer l'historique.
- **Langue** : identifiants et code en anglais ; messages de commit et documentation en français. Le document backend demande de trancher « une fois pour toutes » : retiens ce choix et signale-le dans `docs/DECISIONS.md` pour confirmation.
- **Outillage à mettre en place** : `.editorconfig`, Prettier, ESLint ; `commitlint` (`@commitlint/cli`, `@commitlint/config-conventional`) avec `header-max-length` à 72 et la liste des types ci-dessus ; `husky` + `lint-staged` (format et lint sur les fichiers modifiés, contrôle du message de commit). Scripts `pnpm format` et `pnpm format:check`.
- **Fichiers GitHub** : `.github/workflows/ci.yml` (déclenché sur les PR vers `dev`, `preprod` et `main` : installation à lockfile figé, `format:check`, `lint`, `lint:arch` — c'est le **test d'architecture** —, tests, `tsc --noEmit` ; `expo export` reste une vérification locale) ; `.github/pull_request_template.md` (quoi, pourquoi, comment tester, cas d'utilisation, composants touchés, cases : tests verts, test d'architecture vert, documentation à jour) ; `.github/CODEOWNERS` avec des lignes `TODO` à remplir par l'équipe (n'invente aucun identifiant de personne).

### Plan de branches pour ce lot

Tu travailles **localement**, une branche par étape, chacune créée depuis `dev` ou, si la précédente n'est pas fusionnée, depuis la précédente (empilées). Un commit propre par branche au minimum. À la fin, tu listes dans ta réponse les PR à ouvrir (titre, description) ; une PR d'initialisation peut dépasser 400 lignes : c'est la seule exception, à noter dans `docs/DECISIONS.md`.

| # | Branche | Contenu | Premier commit |
|---|---|---|---|
| 1 | `chore/mobile-init-project` | Projet Expo, dépendances, `app.config`, alias, thème, `.editorconfig`, Prettier, commitlint, husky | `chore(core): initialise le projet Expo et l'outillage` |
| 2 | `chore/mobile-folder-structure` | Arborescence et `.gitkeep`, `AGENTS.md` | `chore(core): crée l'arborescence et les .gitkeep` |
| 3 | `chore/mobile-ci-arch-rules` | `ci.yml`, modèle de PR, `CODEOWNERS`, règles de couches | `ci(core): ajoute la CI et le test d'architecture` |
| 4 | `feature/mobile-core-foundation` | `config`, `time`, `logging`, `storage`, `errors` + tests | `feat(core): ajoute erreurs, journal et configuration` |
| 5 | `feature/mobile-core-notify-network` | `notifications`, `connectivity` + tests | `feat(core): ajoute toasts et détection de connectivité` |
| 6 | `feature/mobile-core-database-sync` | `database`, `sync` + tests | `feat(sync): ajoute la base locale et l'outbox` |
| 7 | `feature/mobile-core-auth-graphql` | `auth`, `permissions`, `graphql`, `sync-schema` + tests | `feat(auth): ajoute la session et le client GraphQL` |
| 8 | `feature/mobile-shell-login` | `i18n`, `di`, `ui/`, routes `app/`, écran de connexion | `feat(auth): ajoute la coque et la connexion (UT02)` |
| 9 | `docs/mobile-readme-decisions` | `README.md`, `docs/DECISIONS.md` | `docs(docs): rédige le README et les décisions` |


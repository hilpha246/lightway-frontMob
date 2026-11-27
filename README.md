# LightWay Mobile 🚚

Application mobile chauffeur pour la plateforme LightWay, développée avec Expo SDK 52 / React Native, TypeScript en mode strict, Clean Architecture par module et fonctionnement **offline-first**.

---

## 🚀 Démarrage rapide

### Prérequis
- **Node.js** >= 20.x
- **pnpm** >= 9.x (`npm install -g pnpm`)
- **Android Studio** (pour le simulateur Android ou le build natif APK/AAB) ou **Xcode** (macOS pour iOS)

### Installation des dépendances
```bash
pnpm install
```

### Configuration d'environnement
Copiez le fichier `.env.example` en `.env` :
```bash
cp .env.example .env
```
Variables disponibles :
- `EXPO_PUBLIC_GATEWAY_URL` : URL du gateway GraphQL (ex: `http://10.0.2.2:4000/graphql` sur simulateur Android, ou `http://localhost:4000/graphql`)
- `EXPO_PUBLIC_MAPBOX_TOKEN` : Jeton public Mapbox
- `EXPO_PUBLIC_ENVIRONMENT` : `development` | `staging` | `production`

---

## 🛠️ Lancer le build de développement

Ce projet utilise un **development build** personnalisé (nécessaire pour Mapbox et SQLite moderne avec WAL). **Expo Go standard n'est pas supporté**.

### Génération des projets natifs (prebuild)
```bash
npx expo prebuild
```

### Lancement sur simulateur Android
```bash
npx expo run:android
```

### Lancement sur simulateur iOS (macOS)
```bash
npx expo run:ios
```

---

## 📋 Commandes disponibles

| Commande | Rôle |
|---|---|
| `pnpm start` | Lance le serveur de développement Expo Metro |
| `pnpm android` | Compile et exécute sur appareil/émulateur Android |
| `pnpm ios` | Compile et exécute sur simulateur iOS |
| `pnpm test` | Exécute la suite de tests Jest (unitaires et intégration) |
| `pnpm lint` | Vérifie le code avec ESLint |
| `pnpm lint:arch` | Vérifie les frontières d'architecture avec `dependency-cruiser` |
| `pnpm format` | Formate le code avec Prettier |
| `pnpm format:check` | Vérifie la conformité de formatage Prettier |
| `pnpm codegen` | Génère les types TypeScript à partir du schéma GraphQL backend |
| `pnpm schema:sync` | Récupère le schéma distant depuis le gateway GraphQL |

---

## 🏛️ Architecture et Structure des Dossiers

Le projet applique rigoureusement la **Clean Architecture** et les principes **SOLID** décrits dans [AGENTS.md](file:///c:/Users/dafta/OneDrive/Documents/projet_tutore/lightway-mobile/AGENTS.md) :

```text
lightway-mobile/
├── app/                      # Routes Expo Router (présentation / navigation racine)
│   ├── (auth)/               # Groupe authentification (connexion chauffeur)
│   ├── (tabs)/               # Groupe principal à onglets (Navigation, Signalements, Profil)
│   ├── _layout.tsx           # Layout racine avec ContainerProvider, ErrorBoundary, ToastHost
│   └── +not-found.tsx        # Écran d'erreur 404
├── src/
│   ├── core/                 # Socle technique transverse agnostique des modules métier
│   │   ├── auth/             # Session chauffeur, TokenStore, SessionManager
│   │   ├── config/           # Validation des variables d'environnement
│   │   ├── connectivity/     # Machine à états réseau, sonde gateway, bannière hors-ligne
│   │   ├── database/         # Client SQLite WAL, migrations Drizzle ORM
│   │   ├── di/               # Conteneur d'injection de dépendances (`createContainer`)
│   │   ├── errors/           # AppError typé, ErrorMapper, ErrorBoundary, handlers globaux
│   │   ├── graphql/          # Apollo Client factory, pipeline de 5 links, GraphQL executor
│   │   ├── i18n/             # i18next multilingue (FR/EN) et détection locale
│   │   ├── logging/          # BoundedLogBuffer (200 logs) & ConsoleLogger caviardé
│   │   ├── notifications/    # Notifieur contextuel (synthèse vocale en conduite, toasts à l'arrêt)
│   │   ├── permissions/      # PermissionPolicy RBAC
│   │   ├── storage/          # KeyValueStore SQLite chiffré/isolé
│   │   ├── sync/             # SyncEngine Outbox pattern, verrouillage synchrone, tâche de fond
│   │   ├── testing/          # Fakes et mocks en mémoire pour tests reproductibles
│   │   └── time/             # Horloge injectable, générateur UUID, politique de rejeu
│   ├── modules/              # 8 modules métier Clean Architecture
│   │   ├── alerts/
│   │   ├── auth/
│   │   ├── map/
│   │   ├── navigation/
│   │   ├── profile/
│   │   ├── referential/
│   │   ├── reports/
│   │   └── settings/
│   └── ui/                   # Composants design system et thème
│       ├── theme/            # Couleurs, espacements, typographies
│       ├── Button.tsx
│       ├── TextField.tsx
│       ├── FormFieldError.tsx
│       ├── Screen.tsx
│       ├── EmptyState.tsx
│       ├── LoadingView.tsx
│       └── ConfirmDialog.tsx
└── docs/
    └── DECISIONS.md          # Journal des décisions d'architecture (ADR)
```

---

## 📡 Philosophie Offline-First

L'application est conçue pour fonctionner de manière ininterrompue en zone blanche :
1. **Persistance locale obligatoire** : Les données critiques sont stockées localement dans SQLite (`lightway.db`) avec le mode WAL activé.
2. **Outbox Pattern** : Toute mutation créée hors-ligne est enregistrée dans la table `outbox` avec un statut `PENDING` et un `clientMutationId` unique. Le `SyncEngine` rejoue automatiquement la file d'attente dès la restauration de la connectivité.
3. **Session préservée hors-ligne** : Si le réseau échoue lors du rafraîchissement d'un jeton d'accès, la session locale reste active pour ne jamais bloquer la tournée du chauffeur. Seul un rejet `UNAUTHENTICATED` explicite du serveur termine la session.
4. **Bannière et retour visuel** : L'état de connectivité (`ONLINE`, `LIMITED`, `OFFLINE`) est affiché en haut d'écran avec un anti-rebond de 1,5 seconde pour éviter tout clignotement.

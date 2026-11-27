# Registre des Décisions d'Architecture (ADR) — LightWay Mobile

Ce document consigne les choix structurants, les arbitrages techniques et les hypothèses retenues lors de l'initialisation du projet mobile chauffeur.

---

## 1. Choix du gestionnaire de paquets : pnpm

- **Contexte** : Le projet nécessite une gestion stricte des dépendances avec des liaisons symboliques fiables et un cache performant pour React Native et Expo SDK 52.
- **Décision** : Utilisation exclusive de `pnpm` (>= 9.x).
- **Conséquences** :
  - Installation rapide et dédupliquée dans le monorepo.
  - Résolution stricte des dépendances fantômes.
  - Configuration de `shamefully-hoist=false` pour garantir l'étanchéité des modules.

---

## 2. Clean Architecture et découpage modulaire

- **Contexte** : L'application comporte 8 domaines métier distincts (authentification, profil, référentiel, signalements, alertes, navigation, cartographie, paramètres) et nécessite une testabilité maximale et une forte maintenabilité.
- **Décision** :
  - Chaque module est structuré en 4 couches concentriques : `domain/`, `application/`, `infrastructure/`, `presentation/`.
  - La couche `domain/` est en TypeScript pur, sans dépendance externe ni framework (aucun import React ou React Native).
  - Chaque module expose une façade publique stricte `index.ts`. Tout import direct dans les sous-dossiers internes d'un module par un autre module est interdit et vérifié en CI par `dependency-cruiser`.
  - Le socle `src/core/` regroupe les services transverses techniques et n'importe aucun module métier.

---

## 3. Persistance locale : SQLite via Drizzle ORM avec WAL

- **Contexte** : Le fonctionnement offline-first requiert une base de données relationnelle locale rapide, supportant des transactions ACID et des accès concurrents sans verrouillage bloquant de lecture.
- **Décision** :
  - Utilisation de `expo-sqlite` (API Next moderne avec `openDatabaseSync` et `execAsync`) couplé à `drizzle-orm`.
  - Activation systématique des PRAGMA :
    - `PRAGMA journal_mode = WAL;` (permet aux lectures et écritures de coexister)
    - `PRAGMA foreign_keys = ON;` (intégrité référentielle garantie)
  - Tables initiales du socle : `kv` (clé-valeur), `sync_state` (métadonnées de synchronisation), `outbox` (file d'attente de mutations).

---

## 4. Pipeline de communication GraphQL : Chaîne de 5 liens Apollo

- **Contexte** : Les requêtes GraphQL doivent intégrer des préoccupations transverses complexes : traçabilité, idempotence, résilience réseau, rafraîchissement silencieux de jeton et typage unifié des erreurs.
- **Décision** :
  - Mise en place d'un pipeline ordonné de 5 `ApolloLink` :
    1. **RequestIdLink** : Génère un en-tête `x-request-id` UUID unique par requête.
    2. **ConnectivityLink** : Bloque immédiatement les requêtes réseau si l'appareil est `OFFLINE` et retourne une `AppError` réseau sans tenter de socket.
    3. **AuthLink** : Injecte le Bearer token d'accès. En cas d'erreur `UNAUTHENTICATED` (401), il déclenche un rafraîchissement unique en vol (`SessionManager.getValidAccessToken()`) et rejoue la requête originale.
    4. **RetryLink** : Rejoue les erreurs réseau temporaires avec backoff exponentiel et jitter (400ms, 1200ms, 3000ms ± 20%). Les mutations ne sont rejouées que si elles disposent d'un `clientMutationId`.
    5. **ErrorMappingLink** : Traduit les erreurs GraphQL ou réseau en `AppError` du domaine.
  - Le transport final utilise `HttpLink` avec un timeout matériel de 15 secondes via `AbortController`.

---

## 5. Gestion des permissions de localisation en arrière-plan

- **Contexte** : Le système de navigation et suivi de tournée exigera à terme la géolocalisation en arrière-plan.
- **Décision** :
  - Les permissions d'arrière-plan (`ACCESS_BACKGROUND_LOCATION`) sont **volontairement omises** dans cette phase initiale de socle (`app.config.ts`).
  - Elles seront ajoutées lors de l'implémentation du module `navigation` afin de ne pas bloquer les validations préliminaires sur le Google Play Store / Apple App Store qui exigent une justification vidéo d'usage.

---

## 6. Hypothèses backend GraphQL à confirmer avec l'équipe Gateway (§5)

Les schémas et contrats suivants ont été formalisés et devront être confirmés lors de la synchronisation avec le schéma officiel (`schema/schema.graphql`) :

1. **Mutation de connexion** :
   ```graphql
   mutation Login($email: String!, $password: String!) {
     login(email: $email, password: $password) {
       accessToken
       refreshToken
       expiresIn
       user {
         id
         role
         displayName
       }
     }
   }
   ```
2. **Mutation de rafraîchissement de jeton** :
   ```graphql
   mutation RefreshToken($refreshToken: String!) {
     refreshToken(refreshToken: $refreshToken) {
       accessToken
       refreshToken
       expiresIn
       user {
         id
         role
         displayName
       }
     }
   }
   ```
3. **Mutation de déconnexion** :
   ```graphql
   mutation Logout($refreshToken: String!) {
     logout(refreshToken: $refreshToken)
   }
   ```
4. **Idempotence des mutations Outbox** : Le gateway doit accepter et dédupliquer sur l'argument ou l'en-tête `clientMutationId: String!`.

---

## 7. Dérogation de taille sur les Pull Requests initiales

- **Contexte** : La règle du projet limite les PR ordinaires à 400 lignes de code.
- **Décision** : Une exception explicite est accordée pour les PR d'initialisation du socle technique (`chore/mobile-init-project`, `chore/mobile-folder-structure`, `feature/mobile-core-foundation`, `feature/mobile-core-notify-network`, `feature/mobile-core-database-sync`, `feature/mobile-core-auth-graphql`, `feature/mobile-shell-login`), car elles mettent en place l'ensemble des fondations indispensables, les mocks et les configurations d'outillage.

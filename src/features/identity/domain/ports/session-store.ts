/**
 * Seul le jeton de renouvellement est persisté (expo-secure-store).
 * Le jeton d'accès reste en mémoire.
 */
export interface SessionStore {
  getRefreshToken(): Promise<string | null>;
  setRefreshToken(token: string): Promise<void>;
  clear(): Promise<void>;
}

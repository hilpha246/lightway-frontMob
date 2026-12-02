import type { SessionStore } from "../../domain/ports/session-store";

const REFRESH_TOKEN_KEY = "lightway.refreshToken";

/**
 * Web : expo-secure-store n'existe pas sur le web. Le jeton de renouvellement
 * est gardé dans sessionStorage : il disparaît à la fermeture de l'onglet.
 * Ce stockage est moins protégé qu'un Keychain/Keystore ; à réserver au développement web.
 */
export const secureSessionStore: SessionStore = {
  async getRefreshToken() {
    try {
      return window.sessionStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  async setRefreshToken(token) {
    try {
      window.sessionStorage.setItem(REFRESH_TOKEN_KEY, token);
    } catch {
      // Stockage indisponible (navigation privée stricte) : la session ne survivra pas au rechargement.
    }
  },
  async clear() {
    try {
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // Rien à effacer.
    }
  },
};

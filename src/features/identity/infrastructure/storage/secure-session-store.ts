import * as SecureStore from "expo-secure-store";
import type { SessionStore } from "../../domain/ports/session-store";

const REFRESH_TOKEN_KEY = "lightway.refreshToken";

export const secureSessionStore: SessionStore = {
  getRefreshToken: () => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  setRefreshToken: (token) => SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token),
  clear: () => SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
};

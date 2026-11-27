import * as SecureStore from 'expo-secure-store';
import { TokenStore } from './token-store';
import { Session } from './session';

const REFRESH_TOKEN_KEY = 'lw.refresh';

export class SecureStoreTokenStore implements TokenStore {
  private memorySession: Session | null = null;

  getAccess(): Session | null {
    return this.memorySession;
  }

  setAccess(s: Session | null): void {
    this.memorySession = s;
  }

  async getRefresh(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  async setRefresh(token: string | null): Promise<void> {
    try {
      if (token) {
        await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token, {
          keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
        });
      } else {
        await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
      }
    } catch {
      // Ignorer les erreurs de SecureStore en environnement restreint
    }
  }
}

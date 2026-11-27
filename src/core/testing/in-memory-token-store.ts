import { TokenStore } from '../auth/token-store';
import { Session } from '../auth/session';

export class InMemoryTokenStore implements TokenStore {
  private access: Session | null = null;
  private refresh: string | null = null;

  getAccess(): Session | null {
    return this.access;
  }

  setAccess(s: Session | null): void {
    this.access = s;
  }

  async getRefresh(): Promise<string | null> {
    return this.refresh;
  }

  async setRefresh(token: string | null): Promise<void> {
    this.refresh = token;
  }

  clear(): void {
    this.access = null;
    this.refresh = null;
  }
}

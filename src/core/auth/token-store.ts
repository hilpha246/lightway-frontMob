import { Session } from './session';

export interface TokenStore {
  getAccess(): Session | null;
  setAccess(s: Session | null): void;
  getRefresh(): Promise<string | null>;
  setRefresh(token: string | null): Promise<void>;
}

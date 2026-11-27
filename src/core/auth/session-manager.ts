import { Session } from './session';
import { TokenStore } from './token-store';
import { AuthGateway } from './auth-gateway';
import { Result, ok, fail, AppError } from '../errors/app-error';
import { Clock } from '../time/clock';
import { CacheResetter } from '../graphql/graphql-executor';

export interface SessionManagerDeps {
  tokenStore: TokenStore;
  authGateway: AuthGateway;
  clock: Clock;
  cacheResetter?: CacheResetter;
  onSessionExpired?: () => void;
}

export class SessionManager {
  private activeRefreshPromise: Promise<Result<string>> | null = null;
  private readonly listeners = new Set<(s: Session | null) => void>();

  constructor(private readonly deps: SessionManagerDeps) {}

  getSession(): Session | null {
    return this.deps.tokenStore.getAccess();
  }

  subscribe(listener: (s: Session | null) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async login(email: string, pass: string): Promise<Result<Session>> {
    const res = await this.deps.authGateway.login(email, pass);
    if (!res.ok) {
      return res;
    }

    const { session, refreshToken } = res.value;
    this.deps.tokenStore.setAccess(session);
    await this.deps.tokenStore.setRefresh(refreshToken);
    this.notify(session);
    return ok(session);
  }

  async logout(): Promise<Result<void>> {
    const refreshToken = await this.deps.tokenStore.getRefresh();
    try {
      if (refreshToken) {
        await this.deps.authGateway.logout(refreshToken);
      }
    } catch {
      // Ignorer l'échec réseau lors de la déconnexion
    } finally {
      this.deps.tokenStore.setAccess(null);
      await this.deps.tokenStore.setRefresh(null);
      if (this.deps.cacheResetter) {
        await this.deps.cacheResetter.reset().catch(() => {});
      }
      this.notify(null);
    }
    return ok(undefined);
  }

  async restore(): Promise<Session | null> {
    const refreshToken = await this.deps.tokenStore.getRefresh();
    if (!refreshToken) {
      this.notify(null);
      return null;
    }

    const res = await this.deps.authGateway.refresh(refreshToken);
    if (res.ok) {
      const { session, refreshToken: newRefresh } = res.value;
      this.deps.tokenStore.setAccess(session);
      await this.deps.tokenStore.setRefresh(newRefresh);
      this.notify(session);
      return session;
    }

    if (res.error.code === 'UNAUTHENTICATED') {
      await this.deps.tokenStore.setRefresh(null);
      this.deps.tokenStore.setAccess(null);
      this.notify(null);
      return null;
    }

    // Hors ligne / réseau instable : conserver la session si disponible
    const existing = this.deps.tokenStore.getAccess();
    if (existing) {
      this.notify(existing);
      return existing;
    }

    return null;
  }

  async getValidAccessToken(): Promise<Result<string>> {
    const current = this.deps.tokenStore.getAccess();
    const now = this.deps.clock.now().getTime();

    // 1. Si le token est encore valide pour au moins 60s
    if (current && current.expiresAt.getTime() - now >= 60000) {
      return ok(current.accessToken);
    }

    // 2. Renouvellement en vol unique (Promise partagée)
    if (this.activeRefreshPromise) {
      return this.activeRefreshPromise;
    }

    this.activeRefreshPromise = this.performRefresh(current);
    try {
      return await this.activeRefreshPromise;
    } finally {
      this.activeRefreshPromise = null;
    }
  }

  private async performRefresh(fallbackSession: Session | null): Promise<Result<string>> {
    const refreshToken = await this.deps.tokenStore.getRefresh();
    if (!refreshToken) {
      if (fallbackSession) return ok(fallbackSession.accessToken);
      return fail(new AppError('UNAUTHENTICATED', 'errors.UNAUTHENTICATED'));
    }

    const res = await this.deps.authGateway.refresh(refreshToken);
    if (res.ok) {
      const { session, refreshToken: newRefresh } = res.value;
      this.deps.tokenStore.setAccess(session);
      await this.deps.tokenStore.setRefresh(newRefresh);
      this.notify(session);
      return ok(session.accessToken);
    }

    // Si le serveur a rejeté explicitement l'authentification
    if (res.error.code === 'UNAUTHENTICATED') {
      await this.deps.tokenStore.setRefresh(null);
      this.deps.tokenStore.setAccess(null);
      this.notify(null);
      if (this.deps.onSessionExpired) {
        this.deps.onSessionExpired();
      }
      return fail(res.error);
    }

    // Si erreur réseau / hors ligne : la session reste valide localement
    if (fallbackSession) {
      return ok(fallbackSession.accessToken);
    }

    return fail(res.error);
  }

  private notify(s: Session | null): void {
    this.listeners.forEach((l) => l(s));
  }
}

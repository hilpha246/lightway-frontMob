import { SessionManager } from '../session-manager';
import { InMemoryTokenStore } from '../../testing/in-memory-token-store';
import { FakeClock } from '../../testing/fake-clock';
import { AuthGateway } from '../auth-gateway';
import { Session } from '../session';
import { ok, fail, AppError } from '../../errors/app-error';

describe('SessionManager', () => {
  let clock: FakeClock;
  let tokenStore: InMemoryTokenStore;
  let authGateway: jest.Mocked<AuthGateway>;
  let sessionManager: SessionManager;
  let onExpiredMock: jest.Mock;

  const mockSession: Session = {
    accessToken: 'initial-access-token',
    expiresAt: new Date('2026-01-01T00:15:00Z'),
    user: { id: 'usr-1', role: 'CONDUCTEUR', displayName: 'Driver Test' },
  };

  beforeEach(() => {
    clock = new FakeClock(new Date('2026-01-01T00:00:00Z'));
    tokenStore = new InMemoryTokenStore();
    onExpiredMock = jest.fn();

    authGateway = {
      login: jest.fn(),
      refresh: jest.fn(),
      logout: jest.fn(),
    };

    sessionManager = new SessionManager({
      tokenStore,
      authGateway,
      clock,
      onSessionExpired: onExpiredMock,
    });
  });

  it('renouvellement en vol unique (une seule requête HTTP pour plusieurs demandes simultanées)', async () => {
    tokenStore.setAccess(mockSession);
    await tokenStore.setRefresh('refresh-token-1');

    // Faire avancer l horloge à 14 min 30s (reste 30s < 60s -> renouvellement déclenché)
    clock.advance(14 * 60 * 1000 + 30 * 1000);

    const refreshedSession: Session = {
      accessToken: 'refreshed-token-2',
      expiresAt: new Date(clock.now().getTime() + 15 * 60 * 1000),
      user: mockSession.user,
    };

    authGateway.refresh.mockResolvedValue(
      ok({ session: refreshedSession, refreshToken: 'refresh-token-2' }),
    );

    // Déclencher deux appels simultanés à getValidAccessToken()
    const [p1, p2] = await Promise.all([
      sessionManager.getValidAccessToken(),
      sessionManager.getValidAccessToken(),
    ]);

    expect(p1.ok).toBe(true);
    expect(p2.ok).toBe(true);
    expect(authGateway.refresh).toHaveBeenCalledTimes(1);
    expect(p1.ok && p1.value).toBe('refreshed-token-2');
  });

  it('rotation du jeton de renouvellement à chaque rafraîchissement', async () => {
    tokenStore.setAccess(mockSession);
    await tokenStore.setRefresh('old-refresh-token');

    clock.advance(14 * 60 * 1000 + 30 * 1000);

    const newSession: Session = {
      accessToken: 'new-access-token',
      expiresAt: new Date(clock.now().getTime() + 15 * 60 * 1000),
      user: mockSession.user,
    };

    authGateway.refresh.mockResolvedValue(
      ok({ session: newSession, refreshToken: 'new-refresh-token' }),
    );

    await sessionManager.getValidAccessToken();

    expect(await tokenStore.getRefresh()).toBe('new-refresh-token');
  });

  it('échec réseau lors du refresh -> session conservée localement', async () => {
    tokenStore.setAccess(mockSession);
    await tokenStore.setRefresh('current-refresh-token');

    clock.advance(15 * 60 * 1000); // Expiré en temps

    authGateway.refresh.mockResolvedValue(
      fail(new AppError('NETWORK', 'errors.NETWORK', { retryable: true })),
    );

    const tokenRes = await sessionManager.getValidAccessToken();

    // La session reste valide localement pour permettre la conduite
    expect(tokenRes.ok).toBe(true);
    expect(sessionManager.getSession()).not.toBeNull();
  });

  it('UNAUTHENTICATED lors du refresh -> session fermée et notification d expiration', async () => {
    tokenStore.setAccess(mockSession);
    await tokenStore.setRefresh('invalid-refresh-token');

    clock.advance(15 * 60 * 1000);

    authGateway.refresh.mockResolvedValue(
      fail(new AppError('UNAUTHENTICATED', 'errors.UNAUTHENTICATED')),
    );

    const tokenRes = await sessionManager.getValidAccessToken();

    expect(tokenRes.ok).toBe(false);
    expect(sessionManager.getSession()).toBeNull();
    expect(await tokenStore.getRefresh()).toBeNull();
    expect(onExpiredMock).toHaveBeenCalledTimes(1);
  });
});

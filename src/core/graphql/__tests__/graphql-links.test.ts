import { execute, gql, ApolloLink, Observable } from '@apollo/client';
import { createConnectivityLink } from '../links/connectivity.link';
import { createAuthLink } from '../links/auth.link';
import { FakeConnectivityMonitor } from '../../testing/fake-connectivity-monitor';
import { SessionManager } from '../../auth/session-manager';
import { ok } from '../../errors/app-error';

describe('Apollo Links', () => {
  const TEST_QUERY = gql`
    query TestQuery {
      profile {
        id
      }
    }
  `;

  const dummyClient = {} as any;

  describe('createConnectivityLink', () => {
    it('si OFFLINE, échoue tout de suite avec NETWORK_OFFLINE sans appel réseau', (done) => {
      const monitor = new FakeConnectivityMonitor('OFFLINE');
      const networkCalled = jest.fn();

      const mockHttpLink = new ApolloLink(() => {
        networkCalled();
        return new Observable((obs) => {
          obs.next({ data: { profile: { id: '1' } } });
          obs.complete();
        });
      });

      const link = ApolloLink.from([createConnectivityLink(monitor), mockHttpLink]);

      execute(link, { query: TEST_QUERY }, { client: dummyClient }).subscribe({
        next: () => done(new Error('Devrait échouer car OFFLINE')),
        error: (err) => {
          expect(err.code).toBe('NETWORK_OFFLINE');
          expect(networkCalled).not.toHaveBeenCalled();
          done();
        },
      });
    });
  });

  describe('createAuthLink', () => {
    it('effectue un seul rejeu après UNAUTHENTICATED', (done) => {
      let callCount = 0;
      const sessionManager = {
        getValidAccessToken: jest.fn().mockResolvedValue(ok('access-token-1')),
      } as unknown as SessionManager;

      const mockDownstreamLink = new ApolloLink(() => {
        callCount += 1;
        if (callCount === 1) {
          // Premier appel : réponse UNAUTHENTICATED
          return new Observable((obs) => {
            obs.next({
              errors: [
                {
                  message: 'Non authentifié',
                  extensions: { code: 'UNAUTHENTICATED' },
                },
              ],
            });
            obs.complete();
          });
        }
        // Deuxième appel : succès
        return new Observable((obs) => {
          obs.next({ data: { profile: { id: 'recovered' } } });
          obs.complete();
        });
      });

      const link = ApolloLink.from([createAuthLink(sessionManager), mockDownstreamLink]);

      execute(link, { query: TEST_QUERY }, { client: dummyClient }).subscribe({
        next: (result) => {
          expect(callCount).toBe(2);
          expect(result.data?.profile?.id).toBe('recovered');
          done();
        },
        error: (err) => done(err),
      });
    });
  });
});

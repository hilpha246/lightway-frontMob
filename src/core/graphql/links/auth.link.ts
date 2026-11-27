import { ApolloLink, Observable } from '@apollo/client';
import { SessionManager } from '../../auth/session-manager';

export function createAuthLink(sessionManager: SessionManager): ApolloLink {
  return new ApolloLink((operation, forward) => {
    return new Observable((observer) => {
      let handle: { unsubscribe: () => void } | null = null;
      let hasRetried = false;

      const executeWithToken = async () => {
        const tokenRes = await sessionManager.getValidAccessToken();
        if (tokenRes.ok) {
          operation.setContext(({ headers = {} }) => ({
            headers: {
              ...headers,
              Authorization: `Bearer ${tokenRes.value}`,
            },
          }));
        }

        handle = forward(operation).subscribe({
          next: (result) => {
            // Détection UNAUTHENTICATED dans les graphQLErrors
            const unauth = result.errors?.some(
              (e) => (e.extensions as { code?: string })?.code === 'UNAUTHENTICATED',
            );

            if (unauth && !hasRetried) {
              hasRetried = true;
              // Tenter un renouvellement et une réexécution unique
              sessionManager
                .getValidAccessToken()
                .then((newTokenRes) => {
                  if (newTokenRes.ok) {
                    operation.setContext(({ headers = {} }) => ({
                      headers: {
                        ...headers,
                        Authorization: `Bearer ${newTokenRes.value}`,
                      },
                    }));
                    handle = forward(operation).subscribe(observer);
                  } else {
                    observer.next(result);
                    observer.complete();
                  }
                })
                .catch(() => {
                  observer.next(result);
                  observer.complete();
                });
            } else {
              observer.next(result);
            }
          },
          error: (err) => observer.error(err),
          complete: () => {
            if (!hasRetried) {
              observer.complete();
            }
          },
        });
      };

      executeWithToken().catch((err) => observer.error(err));

      return () => {
        if (handle) handle.unsubscribe();
      };
    });
  });
}

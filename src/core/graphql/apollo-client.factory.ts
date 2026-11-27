import { ApolloClient, InMemoryCache, from, HttpLink } from '@apollo/client';
import { IdGenerator } from '../time/id-generator';
import { ConnectivityMonitor } from '../connectivity/connectivity-monitor';
import { SessionManager } from '../auth/session-manager';
import { RetryPolicy } from '../time/retry-policy';
import { ErrorMapper } from '../errors/error-mapper';
import { createRequestIdLink } from './links/request-id.link';
import { createConnectivityLink } from './links/connectivity.link';
import { createAuthLink } from './links/auth.link';
import { createRetryLink } from './links/retry.link';
import { createErrorMappingLink } from './links/error-mapping.link';

export interface ApolloFactoryDeps {
  gatewayUrl: string;
  idGenerator: IdGenerator;
  connectivityMonitor: ConnectivityMonitor;
  sessionManager: SessionManager;
  retryPolicy: RetryPolicy;
  errorMapper: ErrorMapper;
}

export function createApolloClient(deps: ApolloFactoryDeps): ApolloClient {
  const httpLink = new HttpLink({
    uri: deps.gatewayUrl,
    headers: {
      'apollo-require-preflight': 'true',
    },
    fetch: (uri, options) => {
      // Timeout de 15s via AbortController
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      return fetch(uri, { ...options, signal: controller.signal }).finally(() => {
        clearTimeout(timeout);
      });
    },
  });

  const links = from([
    createRequestIdLink(deps.idGenerator),
    createConnectivityLink(deps.connectivityMonitor),
    createAuthLink(deps.sessionManager),
    createRetryLink(deps.retryPolicy),
    createErrorMappingLink(deps.errorMapper),
    httpLink,
  ]);

  return new ApolloClient({
    cache: new InMemoryCache({
      typePolicies: {
        User: {
          keyFields: ['id'],
        },
      },
    }),
    link: links,
    defaultOptions: {
      watchQuery: {
        fetchPolicy: 'cache-first',
      },
      query: {
        fetchPolicy: 'cache-first',
      },
    },
  });
}

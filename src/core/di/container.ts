import { AppConfig } from '../config/app-config';
import { Clock } from '../time/clock';
import { SystemClock } from '../time/system-clock';
import { IdGenerator } from '../time/id-generator';
import { UuidIdGenerator } from '../time/uuid-id-generator';
import { RetryPolicy, DefaultRetryPolicy } from '../time/retry-policy';
import { Logger } from '../logging/logger';
import { ConsoleLogger } from '../logging/console-logger';
import { BoundedLogBuffer } from '../logging/bounded-log-buffer';
import { KeyValueStore } from '../storage/key-value-store';
import { SqliteKeyValueStore } from '../storage/sqlite-key-value-store';
import { ErrorMapper, GraphqlErrorMapper } from '../errors/error-mapper';
import { ErrorReporter } from '../errors/error-reporter';
import { SpeechOutput } from '../notifications/speech-output';
import { ExpoSpeechOutput } from '../notifications/expo-speech-output';
import { ToastNotifier } from '../notifications/toast-notifier';
import { DrivingAwareNotifier } from '../notifications/driving-aware-notifier';
import { Notifier } from '../notifications/notifier';
import { DrivingState, DefaultDrivingState } from '../notifications/driving-state';
import { ConnectivityMonitor } from '../connectivity/connectivity-monitor';
import { NetInfoConnectivityMonitor } from '../connectivity/netinfo-connectivity-monitor';
import { GatewayProber, FetchGatewayProber } from '../connectivity/gateway-prober';
import { createDatabaseClient } from '../database/client';
import { OutboxRepository, SqliteOutboxRepository } from '../sync/outbox-repository';
import { SyncEngine } from '../sync/sync-engine';
import { TokenStore } from '../auth/token-store';
import { SecureStoreTokenStore } from '../auth/secure-store-token-store';
import { AuthGateway } from '../auth/auth-gateway';
import { GraphqlAuthGateway } from '../auth/graphql-auth-gateway';
import { SessionManager } from '../auth/session-manager';
import { PermissionPolicy } from '../permissions/permission-policy';
import { RolePermissionPolicy } from '../permissions/role-permission-policy';
import { createApolloClient } from '../graphql/apollo-client.factory';
import { ApolloGraphqlExecutor } from '../graphql/apollo-graphql-executor';
import { GraphqlExecutor, CacheResetter } from '../graphql/graphql-executor';
import { initI18n } from '../i18n/i18n';

export interface AppContainer {
  config: AppConfig;
  clock: Clock;
  idGenerator: IdGenerator;
  retryPolicy: RetryPolicy;
  logger: Logger;
  logBuffer: BoundedLogBuffer;
  databaseClient: ReturnType<typeof createDatabaseClient>;
  kvStore: KeyValueStore;
  errorMapper: ErrorMapper;
  errorReporter: ErrorReporter;
  speechOutput: SpeechOutput;
  drivingState: DrivingState;
  notifier: Notifier;
  connectivityMonitor: ConnectivityMonitor;
  gatewayProber: GatewayProber;
  outboxRepository: OutboxRepository;
  tokenStore: TokenStore;
  authGateway: AuthGateway;
  sessionManager: SessionManager;
  syncEngine: SyncEngine;
  permissionPolicy: PermissionPolicy;
  graphqlExecutor: GraphqlExecutor & CacheResetter;
}

export async function createContainer(config: AppConfig): Promise<AppContainer> {
  const clock = new SystemClock();
  const idGenerator = new UuidIdGenerator();
  const retryPolicy = new DefaultRetryPolicy();

  const logBuffer = new BoundedLogBuffer();
  const logger = new ConsoleLogger();

  const databaseClient = createDatabaseClient();
  const kvStore = new SqliteKeyValueStore(databaseClient.expoDb);

  await initI18n(kvStore);

  const errorReporter: ErrorReporter = {
    report: (error, context) => {
      logger.error('AppError reported', {
        code: error.code,
        message: error.message,
        context,
      });
    },
  };

  const errorMapper = new GraphqlErrorMapper();

  const speechOutput = new ExpoSpeechOutput();
  const drivingState = new DefaultDrivingState();
  const baseNotifier = new ToastNotifier();
  const notifier = new DrivingAwareNotifier(baseNotifier, drivingState, speechOutput);

  const gatewayProber = new FetchGatewayProber(config.gatewayUrl);
  const connectivityMonitor = new NetInfoConnectivityMonitor(gatewayProber, clock);

  const outboxRepository = new SqliteOutboxRepository(databaseClient.expoDb, idGenerator, clock);
  const tokenStore = new SecureStoreTokenStore();
  const authGateway = new GraphqlAuthGateway(config.gatewayUrl, errorMapper, idGenerator);

  const sessionManager = new SessionManager({
    tokenStore,
    authGateway,
    clock,
  });

  const syncEngine = new SyncEngine({
    outboxRepository,
    connectivityMonitor,
    retryPolicy,
    clock,
    hasValidSession: async () => {
      const res = await sessionManager.getValidAccessToken();
      return res.ok;
    },
  });

  const permissionPolicy = new RolePermissionPolicy(() => {
    const session = sessionManager.getSession();
    return session?.user?.role ?? null;
  });

  const apolloClient = createApolloClient({
    gatewayUrl: config.gatewayUrl,
    idGenerator,
    connectivityMonitor,
    sessionManager,
    retryPolicy,
    errorMapper,
  });

  const graphqlExecutor = new ApolloGraphqlExecutor(apolloClient, errorMapper);

  return {
    config,
    clock,
    idGenerator,
    retryPolicy,
    logger,
    logBuffer,
    databaseClient,
    kvStore,
    errorMapper,
    errorReporter,
    speechOutput,
    drivingState,
    notifier,
    connectivityMonitor,
    gatewayProber,
    outboxRepository,
    tokenStore,
    authGateway,
    sessionManager,
    syncEngine,
    permissionPolicy,
    graphqlExecutor,
  };
}

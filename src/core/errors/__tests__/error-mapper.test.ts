import { GraphqlErrorMapper } from '../error-mapper';
import { AppError } from '../app-error';

describe('GraphqlErrorMapper', () => {
  const mapper = new GraphqlErrorMapper();

  it('renvoie AppError telle quelle si déjà une instance', () => {
    const error = new AppError('UNAUTHENTICATED', 'errors.UNAUTHENTICATED');
    expect(mapper.map(error)).toBe(error);
  });

  it('mappe un AbortError ou timeout en TIMEOUT avec retryable true', () => {
    const abortError = { name: 'AbortError', message: 'The user aborted a request.' };
    const mapped = mapper.map(abortError);
    expect(mapped.code).toBe('TIMEOUT');
    expect(mapped.messageKey).toBe('errors.TIMEOUT');
    expect(mapped.retryable).toBe(true);
  });

  it('mappe une erreur réseau en NETWORK avec retryable true', () => {
    const networkError = { networkError: { message: 'Failed to fetch' } };
    const mapped = mapper.map(networkError);
    expect(mapped.code).toBe('NETWORK');
    expect(mapped.messageKey).toBe('errors.NETWORK');
    expect(mapped.retryable).toBe(true);
  });

  it('mappe une erreur SQLite en STORAGE', () => {
    const sqliteErr = new Error('SQLiteError: table not found');
    const mapped = mapper.map(sqliteErr);
    expect(mapped.code).toBe('STORAGE');
    expect(mapped.messageKey).toBe('errors.STORAGE');
  });

  it('mappe une erreur GraphQL standard avec code, fields et traceId', () => {
    const gqlError = {
      graphQLErrors: [
        {
          message: 'Validation failed',
          extensions: {
            code: 'VALIDATION_FAILED',
            fields: { email: ['email invalide'] },
            traceId: 'trace-1234',
          },
        },
      ],
    };
    const mapped = mapper.map(gqlError);
    expect(mapped.code).toBe('VALIDATION_FAILED');
    expect(mapped.messageKey).toBe('errors.VALIDATION_FAILED');
    expect(mapped.fields).toEqual({ email: ['email invalide'] });
    expect(mapped.traceId).toBe('trace-1234');
    expect(mapped.retryable).toBe(false);
  });

  it('applique la priorité : UNAUTHENTICATED > FORBIDDEN > VALIDATION_FAILED > autres', () => {
    const multipleErrors = {
      graphQLErrors: [
        { extensions: { code: 'INTERNAL' } },
        { extensions: { code: 'FORBIDDEN' } },
        { extensions: { code: 'VALIDATION_FAILED' } },
        { extensions: { code: 'UNAUTHENTICATED' } },
      ],
    };
    const mapped = mapper.map(multipleErrors);
    expect(mapped.code).toBe('UNAUTHENTICATED');
  });

  it('marque retryable=true pour RATE_LIMITED', () => {
    const gqlError = {
      graphQLErrors: [{ extensions: { code: 'RATE_LIMITED' } }],
    };
    const mapped = mapper.map(gqlError);
    expect(mapped.code).toBe('RATE_LIMITED');
    expect(mapped.retryable).toBe(true);
  });

  it('replie sur UNKNOWN pour une erreur non reconnue', () => {
    const mapped = mapper.map('random error string');
    expect(mapped.code).toBe('UNKNOWN');
    expect(mapped.messageKey).toBe('errors.UNKNOWN');
  });
});

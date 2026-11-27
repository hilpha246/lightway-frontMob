import { AppError } from './app-error';
import { ErrorCode } from './error-code';

export interface ErrorMapper {
  map(error: unknown): AppError;
}

const ERROR_PRIORITY: Record<string, number> = {
  UNAUTHENTICATED: 100,
  FORBIDDEN: 90,
  VALIDATION_FAILED: 80,
  CONFLICT: 70,
  RATE_LIMITED: 60,
  NOT_FOUND: 50,
  INTERNAL: 40,
  UNKNOWN: 10,
};

export class GraphqlErrorMapper implements ErrorMapper {
  map(error: unknown): AppError {
    if (error instanceof AppError) {
      return error;
    }

    if (!error || typeof error !== 'object') {
      return new AppError('UNKNOWN', 'errors.UNKNOWN', { cause: error });
    }

    const err = error as Record<string, unknown>;

    // 1. Timeout / AbortError
    if (
      err.name === 'AbortError' ||
      err.code === 'TIMEOUT' ||
      String(err.message).includes('timeout')
    ) {
      return new AppError('TIMEOUT', 'errors.TIMEOUT', { retryable: true, cause: error });
    }

    // 2. Erreur réseau brute
    if (err.networkError) {
      const netErr = err.networkError as { name?: string; message?: string };
      if (netErr.name === 'AbortError') {
        return new AppError('TIMEOUT', 'errors.TIMEOUT', { retryable: true, cause: error });
      }
      return new AppError('NETWORK', 'errors.NETWORK', { retryable: true, cause: error });
    }

    // 3. Erreurs SQLite
    if (
      String(err.message).includes('SQLite') ||
      String(err.message).includes('sqlite') ||
      err.name === 'SQLiteError'
    ) {
      return new AppError('STORAGE', 'errors.STORAGE', { cause: error });
    }

    // 4. Erreurs GraphQL retournées par la gateway
    const graphQLErrors = Array.isArray(err.graphQLErrors)
      ? (err.graphQLErrors as Record<string, unknown>[])
      : [];
    if (graphQLErrors.length > 0) {
      // Trier par priorité : UNAUTHENTICATED > FORBIDDEN > VALIDATION_FAILED > autres
      const sorted = [...graphQLErrors].sort((a, b) => {
        const codeA = (a.extensions as { code?: string })?.code ?? 'UNKNOWN';
        const codeB = (b.extensions as { code?: string })?.code ?? 'UNKNOWN';
        const pA = ERROR_PRIORITY[codeA] ?? 20;
        const pB = ERROR_PRIORITY[codeB] ?? 20;
        return pB - pA;
      });

      const primary = sorted[0];
      const extensions = (primary.extensions as Record<string, unknown>) ?? {};
      const rawCode = (extensions.code as string) || 'INTERNAL';

      const code: ErrorCode = this.toErrorCode(rawCode);
      const fields = extensions.fields as Record<string, string[]> | undefined;
      const traceId = extensions.traceId as string | undefined;

      return new AppError(code, `errors.${code}`, {
        fields,
        traceId,
        retryable: code === 'NETWORK' || code === 'TIMEOUT' || code === 'RATE_LIMITED',
        cause: error,
      });
    }

    return new AppError('UNKNOWN', 'errors.UNKNOWN', { cause: error });
  }

  private toErrorCode(code: string): ErrorCode {
    const validCodes: Set<string> = new Set([
      'NETWORK_OFFLINE',
      'NETWORK',
      'TIMEOUT',
      'UNAUTHENTICATED',
      'FORBIDDEN',
      'VALIDATION_FAILED',
      'NOT_FOUND',
      'CONFLICT',
      'RATE_LIMITED',
      'INTERNAL',
      'PERMISSION_DENIED',
      'STORAGE',
      'UNKNOWN',
    ]);
    return validCodes.has(code) ? (code as ErrorCode) : 'UNKNOWN';
  }
}

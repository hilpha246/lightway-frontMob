import { ErrorCode } from './error-code';

export interface AppErrorOptions {
  fields?: Record<string, string[]>;
  traceId?: string;
  retryable?: boolean;
  cause?: unknown;
}

export class AppError extends Error {
  readonly fields?: Record<string, string[]>;
  readonly traceId?: string;
  readonly retryable: boolean;

  constructor(
    readonly code: ErrorCode,
    readonly messageKey: string,
    options: AppErrorOptions = {},
  ) {
    super(code);
    this.name = 'AppError';
    this.fields = options.fields;
    this.traceId = options.traceId;
    this.retryable =
      options.retryable ?? (code === 'NETWORK' || code === 'TIMEOUT' || code === 'RATE_LIMITED');
    if (options.cause) {
      this.cause = options.cause;
    }
  }
}

export type Result<T, E = AppError> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const fail = <E = AppError>(error: E): Result<never, E> => ({ ok: false, error });

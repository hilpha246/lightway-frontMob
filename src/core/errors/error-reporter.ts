import { AppError } from './app-error';
import { Logger } from '../logging/logger';

export interface ErrorReporter {
  report(error: AppError, context?: Record<string, unknown>): void;
}

export class ConsoleErrorReporter implements ErrorReporter {
  constructor(private readonly logger: Logger) {}

  report(error: AppError, context?: Record<string, unknown>): void {
    this.logger.error(`[AppError: ${error.code}] ${error.messageKey}`, {
      code: error.code,
      messageKey: error.messageKey,
      traceId: error.traceId,
      fields: error.fields,
      retryable: error.retryable,
      ...context,
    });
  }
}

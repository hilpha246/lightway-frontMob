import { Logger } from './logger';

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'accesstoken',
  'refreshtoken',
  'email',
  'latitude',
  'longitude',
]);

export class ConsoleLogger implements Logger {
  private sanitize(ctx?: Record<string, unknown>): Record<string, unknown> | undefined {
    if (!ctx) return undefined;
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(ctx)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        sanitized[key] = '[REDACTED]';
      } else if (value && typeof value === 'object' && !Array.isArray(value)) {
        sanitized[key] = this.sanitize(value as Record<string, unknown>);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  }

  debug(msg: string, ctx?: Record<string, unknown>): void {
    console.debug(`[DEBUG] ${msg}`, this.sanitize(ctx) ?? '');
  }

  info(msg: string, ctx?: Record<string, unknown>): void {
    console.info(`[INFO] ${msg}`, this.sanitize(ctx) ?? '');
  }

  warn(msg: string, ctx?: Record<string, unknown>): void {
    console.warn(`[WARN] ${msg}`, this.sanitize(ctx) ?? '');
  }

  error(msg: string, ctx?: Record<string, unknown>): void {
    console.error(`[ERROR] ${msg}`, this.sanitize(ctx) ?? '');
  }
}

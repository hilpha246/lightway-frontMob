import { Logger } from './logger';

export interface LogEntry {
  level: 'debug' | 'info' | 'warn' | 'error';
  msg: string;
  ctx?: Record<string, unknown>;
  timestamp: Date;
}

export class BoundedLogBuffer implements Logger {
  private readonly buffer: LogEntry[] = [];
  private readonly maxSize: number = 200;

  constructor(maxSize: number = 200) {
    this.maxSize = maxSize;
  }

  private push(
    level: 'debug' | 'info' | 'warn' | 'error',
    msg: string,
    ctx?: Record<string, unknown>,
  ) {
    if (this.buffer.length >= this.maxSize) {
      this.buffer.shift();
    }
    this.buffer.push({ level, msg, ctx, timestamp: new Date() });
  }

  debug(msg: string, ctx?: Record<string, unknown>): void {
    this.push('debug', msg, ctx);
  }

  info(msg: string, ctx?: Record<string, unknown>): void {
    this.push('info', msg, ctx);
  }

  warn(msg: string, ctx?: Record<string, unknown>): void {
    this.push('warn', msg, ctx);
  }

  error(msg: string, ctx?: Record<string, unknown>): void {
    this.push('error', msg, ctx);
  }

  getEntries(): readonly LogEntry[] {
    return [...this.buffer];
  }

  clear(): void {
    this.buffer.length = 0;
  }
}

export interface RetryPolicy {
  nextDelayMs(attempt: number): number | null;
  isRetryable(
    error: { code?: string; retryable?: boolean },
    hasClientMutationId?: boolean,
  ): boolean;
}

export class DefaultRetryPolicy implements RetryPolicy {
  constructor(
    private readonly baseDelaysMs: number[] = [400, 1200, 3000],
    private readonly jitterFactor: number = 0.2,
  ) {}

  nextDelayMs(attempt: number): number | null {
    if (attempt < 1 || attempt > this.baseDelaysMs.length) {
      return null;
    }
    const base = this.baseDelaysMs[attempt - 1];
    // Aléa +/- 20%
    const variation = (Math.random() * 2 - 1) * this.jitterFactor;
    return Math.round(base * (1 + variation));
  }

  isRetryable(
    error: { code?: string; retryable?: boolean },
    hasClientMutationId?: boolean,
  ): boolean {
    if (error.retryable) return true;
    if (error.code === 'NETWORK' || error.code === 'TIMEOUT' || error.code === 'RATE_LIMITED') {
      return true;
    }
    if (hasClientMutationId && (error.code === 'NETWORK' || error.code === 'TIMEOUT')) {
      return true;
    }
    return false;
  }
}

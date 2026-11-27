import { DefaultRetryPolicy } from '../retry-policy';
import { FakeClock } from '../../testing/fake-clock';

describe('Time and RetryPolicy', () => {
  describe('FakeClock', () => {
    it('permet de simuler l écoulement du temps', () => {
      const clock = new FakeClock(new Date('2026-01-01T10:00:00Z'));
      expect(clock.now().toISOString()).toBe('2026-01-01T10:00:00.000Z');

      clock.advance(1500);
      expect(clock.now().toISOString()).toBe('2026-01-01T10:00:01.500Z');
    });
  });

  describe('DefaultRetryPolicy', () => {
    const policy = new DefaultRetryPolicy([400, 1200, 3000], 0.2);

    it('renvoie les délais attendus avec jitter pour 3 tentatives', () => {
      const d1 = policy.nextDelayMs(1);
      expect(d1).toBeGreaterThanOrEqual(320);
      expect(d1).toBeLessThanOrEqual(480);

      const d2 = policy.nextDelayMs(2);
      expect(d2).toBeGreaterThanOrEqual(960);
      expect(d2).toBeLessThanOrEqual(1440);

      const d3 = policy.nextDelayMs(3);
      expect(d3).toBeGreaterThanOrEqual(2400);
      expect(d3).toBeLessThanOrEqual(3600);

      const d4 = policy.nextDelayMs(4);
      expect(d4).toBeNull();
    });

    it('détermine correctement les erreurs rejouables', () => {
      expect(policy.isRetryable({ code: 'NETWORK' })).toBe(true);
      expect(policy.isRetryable({ code: 'TIMEOUT' })).toBe(true);
      expect(policy.isRetryable({ code: 'RATE_LIMITED' })).toBe(true);
      expect(policy.isRetryable({ code: 'UNAUTHENTICATED' })).toBe(false);
      expect(policy.isRetryable({ code: 'VALIDATION_FAILED' })).toBe(false);
    });
  });
});

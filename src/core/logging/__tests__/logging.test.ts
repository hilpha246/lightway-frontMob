import { ConsoleLogger } from '../console-logger';
import { BoundedLogBuffer } from '../bounded-log-buffer';

describe('Logging', () => {
  describe('ConsoleLogger', () => {
    let logger: ConsoleLogger;
    let consoleSpy: jest.SpyInstance;

    beforeEach(() => {
      logger = new ConsoleLogger();
      consoleSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
    });

    afterEach(() => {
      consoleSpy.mockRestore();
    });

    it('masque les clés sensibles (token, password, email, latitude, longitude)', () => {
      logger.info('Connexion utilisateur', {
        email: 'driver@lightway.cm',
        password: 'secret_password_123',
        token: 'jwt.token.here',
        latitude: 3.848,
        longitude: 11.502,
        action: 'login',
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        '[INFO] Connexion utilisateur',
        expect.objectContaining({
          email: '[REDACTED]',
          password: '[REDACTED]',
          token: '[REDACTED]',
          latitude: '[REDACTED]',
          longitude: '[REDACTED]',
          action: 'login',
        }),
      );
    });
  });

  describe('BoundedLogBuffer', () => {
    it('garde un maximum de N logs en mémoire', () => {
      const buffer = new BoundedLogBuffer(5);
      for (let i = 1; i <= 10; i++) {
        buffer.info(`Message ${i}`);
      }

      const entries = buffer.getEntries();
      expect(entries).toHaveLength(5);
      expect(entries[0].msg).toBe('Message 6');
      expect(entries[4].msg).toBe('Message 10');
    });
  });
});

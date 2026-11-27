import { Notifier, Notification } from '../notifications/notifier';

export class FakeNotifier implements Notifier {
  readonly notifications: Notification[] = [];
  readonly dismissedKeys: string[] = [];

  show(n: Notification): void {
    this.notifications.push(n);
  }

  success(key: string, params?: Record<string, unknown>): void {
    this.show({ level: 'success', messageKey: key, params });
  }

  info(key: string, params?: Record<string, unknown>): void {
    this.show({ level: 'info', messageKey: key, params });
  }

  warning(key: string, params?: Record<string, unknown>): void {
    this.show({ level: 'warning', messageKey: key, params });
  }

  error(key: string, params?: Record<string, unknown>): void {
    this.show({ level: 'error', messageKey: key, params });
  }

  dismiss(dedupeKey: string): void {
    this.dismissedKeys.push(dedupeKey);
  }

  clear(): void {
    this.notifications.length = 0;
    this.dismissedKeys.length = 0;
  }
}

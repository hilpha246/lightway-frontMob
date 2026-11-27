import { Notifier, Notification } from './notifier';
import { toastStore } from './toast-store';

export class ToastNotifier implements Notifier {
  show(n: Notification): void {
    toastStore.show(n);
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
    toastStore.dismiss(dedupeKey);
  }
}

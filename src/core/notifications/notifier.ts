export type NotificationLevel = 'success' | 'info' | 'warning' | 'error';

export interface NotificationAction {
  labelKey: string;
  run: () => void;
}

export interface Notification {
  level: NotificationLevel;
  messageKey: string;
  params?: Record<string, unknown>;
  dedupeKey?: string;
  durationMs?: number;
  spokenKey?: string;
  action?: NotificationAction;
}

export interface Notifier {
  show(n: Notification): void;
  success(key: string, params?: Record<string, unknown>): void;
  info(key: string, params?: Record<string, unknown>): void;
  warning(key: string, params?: Record<string, unknown>): void;
  error(key: string, params?: Record<string, unknown>): void;
  dismiss(dedupeKey: string): void;
}

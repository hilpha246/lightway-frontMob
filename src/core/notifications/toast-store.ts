import { Notification } from './notifier';

export interface ToastItem extends Notification {
  id: string;
}

type Listener = () => void;

class ToastStore {
  private currentToast: ToastItem | null = null;
  private readonly queue: ToastItem[] = [];
  private readonly seenKeys = new Map<string, number>();
  private readonly listeners = new Set<Listener>();
  private dismissTimer: ReturnType<typeof setTimeout> | null = null;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): ToastItem | null => {
    return this.currentToast;
  };

  show = (notification: Notification): void => {
    const now = Date.now();
    const dedupeKey =
      notification.dedupeKey ||
      (notification.params?.dedupeKey as string | undefined) ||
      notification.messageKey;

    // Dédoublonnage : ignorer si affiché récemment (< 3 s)
    const lastSeen = this.seenKeys.get(dedupeKey);
    if (lastSeen && now - lastSeen < 3000) {
      return;
    }
    this.seenKeys.set(dedupeKey, now);

    const item: ToastItem = {
      ...notification,
      id: `${now}-${Math.random()}`,
      dedupeKey,
    };

    if (this.currentToast === null) {
      this.setCurrentToast(item);
    } else {
      // Pour les erreurs, mettre en file d'attente
      if (item.level === 'error') {
        this.queue.push(item);
      } else {
        // Remplacer si non critique
        this.setCurrentToast(item);
      }
    }
  };

  dismiss = (dedupeKey?: string): void => {
    if (!this.currentToast) return;
    if (dedupeKey && this.currentToast.dedupeKey !== dedupeKey) return;

    if (this.dismissTimer) {
      clearTimeout(this.dismissTimer);
      this.dismissTimer = null;
    }

    if (this.queue.length > 0) {
      const next = this.queue.shift()!;
      this.setCurrentToast(next);
    } else {
      this.currentToast = null;
      this.notify();
    }
  };

  private setCurrentToast(item: ToastItem) {
    if (this.dismissTimer) {
      clearTimeout(this.dismissTimer);
    }
    this.currentToast = item;
    const duration = item.durationMs ?? (item.level === 'error' ? 7000 : 4000);
    this.dismissTimer = setTimeout(() => {
      this.dismiss();
    }, duration);
    this.notify();
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  clear(): void {
    if (this.dismissTimer) {
      clearTimeout(this.dismissTimer);
      this.dismissTimer = null;
    }
    this.currentToast = null;
    this.queue.length = 0;
    this.seenKeys.clear();
    this.notify();
  }
}

export const toastStore = new ToastStore();

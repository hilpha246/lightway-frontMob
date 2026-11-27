import { Notifier, Notification } from './notifier';
import { DrivingState } from './driving-state';
import { SpeechOutput } from './speech-output';

export class DrivingAwareNotifier implements Notifier {
  constructor(
    private readonly inner: Notifier,
    private readonly drivingState: DrivingState,
    private readonly speechOutput?: SpeechOutput,
    private readonly translate?: (key: string, params?: Record<string, unknown>) => string,
  ) {}

  show(n: Notification): void {
    if (this.drivingState.isDriving()) {
      // En conduite : aucune notification visuelle
      // Niveaux success et info sont ignorés
      if (n.level === 'success' || n.level === 'info') {
        return;
      }

      // warning ou error : synthèse vocale
      const keyToSpeak = n.spokenKey || (n.params?.spokenKey as string) || n.messageKey;
      const textToSpeak = this.translate ? this.translate(keyToSpeak, n.params) : keyToSpeak;
      if (this.speechOutput && textToSpeak) {
        this.speechOutput.say(textToSpeak).catch(() => {});
      }
      return;
    }

    // À l'arrêt : déléguer au notifieur visuel
    this.inner.show(n);
  }

  success(key: string, params?: Record<string, unknown>): void {
    this.show({ level: 'success', messageKey: key, params });
  }

  info(key: string, params?: Record<string, unknown>): void {
    this.show({ level: 'info', messageKey: key, params });
  }

  warning(key: string, params?: Record<string, unknown>): void {
    const spokenKey = params?.spokenKey as string | undefined;
    this.show({ level: 'warning', messageKey: key, params, spokenKey });
  }

  error(key: string, params?: Record<string, unknown>): void {
    const spokenKey = params?.spokenKey as string | undefined;
    this.show({ level: 'error', messageKey: key, params, spokenKey });
  }

  dismiss(dedupeKey: string): void {
    this.inner.dismiss(dedupeKey);
  }
}

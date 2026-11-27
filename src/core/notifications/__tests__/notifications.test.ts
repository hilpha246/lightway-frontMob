import { toastStore } from '../toast-store';
import { ToastNotifier } from '../toast-notifier';
import { DrivingAwareNotifier } from '../driving-aware-notifier';
import { DefaultDrivingState } from '../driving-state';
import { SpeechOutput } from '../speech-output';

describe('Notifications', () => {
  beforeEach(() => {
    toastStore.clear();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('ToastStore', () => {
    it('dédoublonne les notifications ayant la même clé dans un intervalle de 3 secondes', () => {
      const notifier = new ToastNotifier();

      notifier.error('errors.NETWORK', { dedupeKey: 'net-err' });
      const first = toastStore.getSnapshot();
      expect(first?.messageKey).toBe('errors.NETWORK');

      // Deuxième appel immédiat avec même clé : ignoré
      notifier.error('errors.NETWORK', { dedupeKey: 'net-err' });
      expect(toastStore.getSnapshot()?.id).toBe(first?.id);
    });

    it('enfile les erreurs critiques lorsqu une toast est déjà affichée', () => {
      const notifier = new ToastNotifier();

      notifier.error('errors.FIRST', { dedupeKey: 'err1' });
      expect(toastStore.getSnapshot()?.messageKey).toBe('errors.FIRST');

      notifier.error('errors.SECOND', { dedupeKey: 'err2' });
      // La première est toujours visible
      expect(toastStore.getSnapshot()?.messageKey).toBe('errors.FIRST');

      // Fermeture de la première toast -> la deuxième apparaît
      toastStore.dismiss('err1');
      expect(toastStore.getSnapshot()?.messageKey).toBe('errors.SECOND');
    });
  });

  describe('DrivingAwareNotifier', () => {
    let drivingState: DefaultDrivingState;
    let spokenTexts: string[];
    let speechOutput: SpeechOutput;
    let toastNotifier: ToastNotifier;
    let awareNotifier: DrivingAwareNotifier;

    beforeEach(() => {
      drivingState = new DefaultDrivingState();
      spokenTexts = [];
      speechOutput = {
        say: async (text) => {
          spokenTexts.push(text);
        },
        stop: async () => {},
      };
      toastNotifier = new ToastNotifier();
      awareNotifier = new DrivingAwareNotifier(
        toastNotifier,
        drivingState,
        speechOutput,
        (key) => `Traduit: ${key}`,
      );
    });

    it('à l arrêt, affiche les toasts visuelles normales', () => {
      drivingState.setDriving(false);

      awareNotifier.info('common.loading');
      expect(toastStore.getSnapshot()?.messageKey).toBe('common.loading');
      expect(spokenTexts).toHaveLength(0);
    });

    it('en conduite, n affiche aucun toast et supprime success/info', () => {
      drivingState.setDriving(true);

      awareNotifier.success('sync.done');
      awareNotifier.info('common.loading');

      expect(toastStore.getSnapshot()).toBeNull();
      expect(spokenTexts).toHaveLength(0);
    });

    it('en conduite, lit les warnings et erreurs par synthèse vocale', () => {
      drivingState.setDriving(true);

      awareNotifier.warning('alerts.dangerAhead', { spokenKey: 'alerts.dangerAheadSpoken' });
      awareNotifier.error('errors.NETWORK');

      expect(toastStore.getSnapshot()).toBeNull();
      expect(spokenTexts).toEqual(['Traduit: alerts.dangerAheadSpoken', 'Traduit: errors.NETWORK']);
    });
  });
});

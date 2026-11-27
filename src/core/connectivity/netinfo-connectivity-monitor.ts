import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { AppState, AppStateStatus } from 'react-native';
import { ConnectivityMonitor, ConnectivityStatus } from './connectivity-monitor';
import { ConnectivityStateMachine } from './connectivity-state-machine';
import { GatewayProber } from './gateway-prober';
import { Clock } from '../time/clock';

export class NetInfoConnectivityMonitor implements ConnectivityMonitor {
  private readonly stateMachine: ConnectivityStateMachine;
  private probeTimer: ReturnType<typeof setTimeout> | null = null;
  private debounceInterval: ReturnType<typeof setInterval> | null = null;
  private isAppInForeground = true;

  constructor(
    private readonly prober: GatewayProber,
    private readonly clock: Clock,
  ) {
    this.stateMachine = new ConnectivityStateMachine(
      clock,
      (delayMs) => this.scheduleProbe(delayMs),
      'LIMITED',
    );

    this.init();
  }

  private init(): void {
    // Écouter NetInfo
    NetInfo.addEventListener((state: NetInfoState) => {
      this.stateMachine.rawSignal({
        isConnected: state.isConnected,
        isInternetReachable: state.isInternetReachable,
      });
    });

    // Écouter AppState
    AppState.addEventListener('change', (nextState: AppStateStatus) => {
      const wasInForeground = this.isAppInForeground;
      this.isAppInForeground = nextState === 'active';

      if (!wasInForeground && this.isAppInForeground) {
        // Retour au premier plan : sonde immédiate
        this.checkNow();
      } else if (!this.isAppInForeground && this.probeTimer) {
        // Arrière-plan : suspendre les sondes
        clearTimeout(this.probeTimer);
        this.probeTimer = null;
      }
    });

    // Intervalle d'évaluation pour l'anti-rebond offline (toutes les 500 ms)
    this.debounceInterval = setInterval(() => {
      this.stateMachine.checkDebouncedOffline();
    }, 500);

    // Première sonde
    this.scheduleProbe(0);
  }

  getStatus(): ConnectivityStatus {
    return this.stateMachine.getStatus();
  }

  subscribe(listener: (s: ConnectivityStatus) => void): () => void {
    return this.stateMachine.subscribe(listener);
  }

  recordRequestSuccess(): void {
    this.stateMachine.recordRequestSuccess();
  }

  recordRequestFailure(kind: 'NETWORK' | 'TIMEOUT'): void {
    this.stateMachine.recordRequestFailure(kind);
  }

  async checkNow(): Promise<ConnectivityStatus> {
    const ok = await this.prober.probe();
    this.stateMachine.probeResult(ok);
    return this.stateMachine.getStatus();
  }

  private scheduleProbe(delayMs: number): void {
    if (!this.isAppInForeground) return;
    if (this.probeTimer) {
      clearTimeout(this.probeTimer);
    }
    this.probeTimer = setTimeout(async () => {
      await this.checkNow();
    }, delayMs);
  }

  dispose(): void {
    if (this.probeTimer) clearTimeout(this.probeTimer);
    if (this.debounceInterval) clearInterval(this.debounceInterval);
  }
}

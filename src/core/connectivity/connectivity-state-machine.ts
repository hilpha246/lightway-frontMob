import { ConnectivityStatus } from './connectivity-monitor';
import { Clock } from '../time/clock';

export interface RawNetworkSignal {
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
}

export type ProbeScheduler = (delayMs: number) => void;

export class ConnectivityStateMachine {
  private status: ConnectivityStatus = 'LIMITED';
  private consecutiveFailures = 0;
  private probeBackoffDelays = [15000, 30000, 60000];
  private backoffIndex = 0;
  private isConnected = false;
  private offlineDebounceTimer: number | null = null;
  private readonly listeners = new Set<(status: ConnectivityStatus) => void>();

  constructor(
    private readonly clock: Clock,
    private readonly scheduleProbeCallback?: ProbeScheduler,
    initialStatus: ConnectivityStatus = 'LIMITED',
  ) {
    this.status = initialStatus;
  }

  getStatus(): ConnectivityStatus {
    return this.status;
  }

  subscribe(listener: (status: ConnectivityStatus) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  rawSignal(signal: RawNetworkSignal): void {
    const connected = Boolean(signal.isConnected);

    if (!connected) {
      this.isConnected = false;
      // Anti-rebond 1,5s
      if (this.offlineDebounceTimer === null) {
        this.offlineDebounceTimer = this.clock.now().getTime();
      }
      return;
    }

    // Réseau présent
    this.isConnected = true;
    this.offlineDebounceTimer = null;

    // Si on était OFFLINE ou LIMITED, état provisoire LIMITED et demande de sonde immédiate
    if (this.status === 'OFFLINE' || this.status === 'LIMITED') {
      this.setStatus('LIMITED');
      this.scheduleProbe(0);
    }
  }

  checkDebouncedOffline(): void {
    if (!this.isConnected && this.offlineDebounceTimer !== null) {
      const elapsed = this.clock.now().getTime() - this.offlineDebounceTimer;
      if (elapsed >= 1500) {
        this.setStatus('OFFLINE');
      }
    }
  }

  probeResult(ok: boolean): void {
    if (ok) {
      this.handleSuccess();
    } else {
      this.handleFailure();
    }
  }

  recordRequestSuccess(): void {
    this.handleSuccess();
  }

  recordRequestFailure(_kind: 'NETWORK' | 'TIMEOUT'): void {
    this.handleFailure();
  }

  private handleSuccess(): void {
    this.consecutiveFailures = 0;
    this.backoffIndex = 0;
    this.offlineDebounceTimer = null;
    this.setStatus('ONLINE');
  }

  private handleFailure(): void {
    this.consecutiveFailures += 1;
    if (this.status === 'ONLINE' && this.consecutiveFailures >= 2) {
      this.setStatus('LIMITED');
    }

    // Planifier la prochaine sonde avec backoff si réseau connecté
    if (this.isConnected) {
      const delay = this.probeBackoffDelays[this.backoffIndex];
      if (this.backoffIndex < this.probeBackoffDelays.length - 1) {
        this.backoffIndex += 1;
      }
      this.scheduleProbe(delay);
    }
  }

  private setStatus(newStatus: ConnectivityStatus): void {
    if (this.status !== newStatus) {
      this.status = newStatus;
      this.listeners.forEach((l) => l(newStatus));
    }
  }

  private scheduleProbe(delayMs: number): void {
    if (this.scheduleProbeCallback) {
      this.scheduleProbeCallback(delayMs);
    }
  }
}

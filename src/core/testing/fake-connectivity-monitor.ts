import { ConnectivityMonitor, ConnectivityStatus } from '../connectivity/connectivity-monitor';

export class FakeConnectivityMonitor implements ConnectivityMonitor {
  private status: ConnectivityStatus;
  private readonly listeners = new Set<(s: ConnectivityStatus) => void>();

  constructor(initialStatus: ConnectivityStatus = 'ONLINE') {
    this.status = initialStatus;
  }

  getStatus(): ConnectivityStatus {
    return this.status;
  }

  setStatus(newStatus: ConnectivityStatus): void {
    if (this.status !== newStatus) {
      this.status = newStatus;
      this.listeners.forEach((l) => l(newStatus));
    }
  }

  subscribe(listener: (s: ConnectivityStatus) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  recordRequestSuccess(): void {
    this.setStatus('ONLINE');
  }

  recordRequestFailure(_kind: 'NETWORK' | 'TIMEOUT'): void {
    this.setStatus('LIMITED');
  }

  async checkNow(): Promise<ConnectivityStatus> {
    return this.status;
  }
}

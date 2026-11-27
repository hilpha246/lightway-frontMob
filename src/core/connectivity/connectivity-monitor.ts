export type ConnectivityStatus = 'ONLINE' | 'LIMITED' | 'OFFLINE';

export interface ConnectivityMonitor {
  getStatus(): ConnectivityStatus;
  subscribe(listener: (s: ConnectivityStatus) => void): () => void;
  recordRequestSuccess(): void;
  recordRequestFailure(kind: 'NETWORK' | 'TIMEOUT'): void;
  checkNow(): Promise<ConnectivityStatus>;
}

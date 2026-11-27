import { useSyncExternalStore } from 'react';
import { ConnectivityMonitor, ConnectivityStatus } from './connectivity-monitor';

export interface ConnectivityState {
  status: ConnectivityStatus;
  isOnline: boolean;
  canSync: boolean;
}

export function useConnectivity(monitor: ConnectivityMonitor): ConnectivityState {
  const status = useSyncExternalStore(
    (listener) => monitor.subscribe(listener),
    () => monitor.getStatus(),
  );

  return {
    status,
    isOnline: status === 'ONLINE',
    canSync: status !== 'OFFLINE',
  };
}

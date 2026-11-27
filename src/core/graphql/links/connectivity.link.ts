import { ApolloLink, Observable } from '@apollo/client';
import { ConnectivityMonitor } from '../../connectivity/connectivity-monitor';
import { AppError } from '../../errors/app-error';

export function createConnectivityLink(monitor: ConnectivityMonitor): ApolloLink {
  return new ApolloLink((operation, forward) => {
    // Si OFFLINE : échec immédiat sans toucher au réseau
    if (monitor.getStatus() === 'OFFLINE') {
      return new Observable((observer) => {
        observer.error(new AppError('NETWORK_OFFLINE', 'errors.NETWORK_OFFLINE'));
      });
    }

    return new Observable((observer) => {
      const sub = forward(operation).subscribe({
        next: (result) => {
          monitor.recordRequestSuccess();
          observer.next(result);
        },
        error: (err) => {
          monitor.recordRequestFailure('NETWORK');
          observer.error(err);
        },
        complete: () => observer.complete(),
      });

      return () => sub.unsubscribe();
    });
  });
}

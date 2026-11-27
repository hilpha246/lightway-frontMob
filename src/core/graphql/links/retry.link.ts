import { ApolloLink, Observable } from '@apollo/client';
import { RetryPolicy } from '../../time/retry-policy';

export function createRetryLink(retryPolicy: RetryPolicy): ApolloLink {
  return new ApolloLink((operation, forward) => {
    const isMutation = operation.query.definitions.some(
      (def) => def.kind === 'OperationDefinition' && def.operation === 'mutation',
    );
    const clientMutationId = (operation.variables as { clientMutationId?: string })
      ?.clientMutationId;

    return new Observable((observer) => {
      let attempt = 0;
      let currentSub: { unsubscribe: () => void } | null = null;

      const tryRun = () => {
        attempt += 1;
        currentSub = forward(operation).subscribe({
          next: (result) => observer.next(result),
          error: (err) => {
            const isRetryable = retryPolicy.isRetryable(
              err,
              isMutation ? Boolean(clientMutationId) : true,
            );
            const delay = retryPolicy.nextDelayMs(attempt);

            if (isRetryable && delay !== null) {
              setTimeout(() => tryRun(), delay);
            } else {
              observer.error(err);
            }
          },
          complete: () => observer.complete(),
        });
      };

      tryRun();

      return () => {
        if (currentSub) currentSub.unsubscribe();
      };
    });
  });
}

import { ApolloLink, Observable } from '@apollo/client';
import { ErrorMapper } from '../../errors/error-mapper';

export function createErrorMappingLink(errorMapper: ErrorMapper): ApolloLink {
  return new ApolloLink((operation, forward) => {
    return new Observable((observer) => {
      const sub = forward(operation).subscribe({
        next: (result) => {
          if (result.errors && result.errors.length > 0) {
            const appError = errorMapper.map({ graphQLErrors: result.errors });
            observer.error(appError);
          } else {
            observer.next(result);
          }
        },
        error: (networkOrOtherError) => {
          const appError = errorMapper.map(networkOrOtherError);
          observer.error(appError);
        },
        complete: () => observer.complete(),
      });

      return () => sub.unsubscribe();
    });
  });
}

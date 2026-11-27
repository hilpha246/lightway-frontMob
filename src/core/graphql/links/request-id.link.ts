import { ApolloLink } from '@apollo/client';
import { IdGenerator } from '../../time/id-generator';

export function createRequestIdLink(idGenerator: IdGenerator): ApolloLink {
  return new ApolloLink((operation, forward) => {
    operation.setContext(({ headers = {} }) => ({
      headers: {
        ...headers,
        'x-request-id': idGenerator.uuid(),
      },
    }));
    return forward(operation);
  });
}

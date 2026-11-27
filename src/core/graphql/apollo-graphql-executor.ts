import { ApolloClient, OperationVariables, TypedDocumentNode } from '@apollo/client';
import { GraphqlExecutor, CacheResetter } from './graphql-executor';
import { Result, ok, fail } from '../errors/app-error';
import { ErrorMapper } from '../errors/error-mapper';

export class ApolloGraphqlExecutor implements GraphqlExecutor, CacheResetter {
  constructor(
    private readonly client: ApolloClient,
    private readonly errorMapper: ErrorMapper,
  ) {}

  async query<TData, TVars>(
    doc: TypedDocumentNode<TData, TVars>,
    vars?: TVars,
    opts?: { fetchPolicy?: 'cache-first' | 'network-only' },
  ): Promise<Result<TData>> {
    try {
      const result = await this.client.query<TData, OperationVariables>({
        query: doc,
        variables: (vars as OperationVariables) ?? undefined,
        fetchPolicy: opts?.fetchPolicy ?? 'cache-first',
      });
      if (result.data === undefined) {
        return fail(this.errorMapper.map(new Error('Query returned no data')));
      }
      return ok(result.data);
    } catch (error) {
      return fail(this.errorMapper.map(error));
    }
  }

  async mutate<TData, TVars>(
    doc: TypedDocumentNode<TData, TVars>,
    vars?: TVars,
  ): Promise<Result<TData>> {
    try {
      const result = await this.client.mutate<TData, OperationVariables>({
        mutation: doc,
        variables: (vars as OperationVariables) ?? undefined,
      });
      if (!result.data) {
        return fail(this.errorMapper.map(new Error('Mutation returned no data')));
      }
      return ok(result.data);
    } catch (error) {
      return fail(this.errorMapper.map(error));
    }
  }

  async reset(): Promise<void> {
    await this.client.clearStore();
  }
}

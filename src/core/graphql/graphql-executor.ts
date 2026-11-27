import { TypedDocumentNode } from '@apollo/client';
import { Result } from '../errors/app-error';

export interface GraphqlExecutor {
  query<TData, TVars>(
    doc: TypedDocumentNode<TData, TVars>,
    vars?: TVars,
    opts?: { fetchPolicy?: 'cache-first' | 'network-only' },
  ): Promise<Result<TData>>;
  mutate<TData, TVars>(doc: TypedDocumentNode<TData, TVars>, vars?: TVars): Promise<Result<TData>>;
}

export interface CacheResetter {
  reset(): Promise<void>;
}

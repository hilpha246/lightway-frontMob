import { Result } from '../errors/app-error';

export interface MutationHandler {
  readonly type: string;
  send(payload: Record<string, unknown>, clientMutationId: string): Promise<Result<void>>;
}

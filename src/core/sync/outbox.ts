export type OutboxStatus = 'PENDING' | 'SENDING' | 'FAILED' | 'DONE';

export interface OutboxItem {
  id: string; // UUID = clientMutationId
  type: string;
  payload: Record<string, unknown>;
  status: OutboxStatus;
  attempts: number;
  nextAttemptAt: Date | null;
  lastErrorCode?: string;
  createdAt: Date;
}

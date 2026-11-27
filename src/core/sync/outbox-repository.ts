import { OutboxItem } from './outbox';
import { SQLiteDatabase } from 'expo-sqlite';
import { IdGenerator } from '../time/id-generator';
import { Clock } from '../time/clock';

export interface OutboxRepository {
  enqueue(type: string, payload: Record<string, unknown>, id?: string): Promise<OutboxItem>;
  nextBatch(limit: number): Promise<OutboxItem[]>;
  markSending(ids: string[]): Promise<void>;
  markDone(id: string): Promise<void>;
  markFailed(id: string, errorCode: string, nextAttemptAt?: Date | null): Promise<void>;
  resetSendingToPending(): Promise<void>;
  purgeDone(olderThan: Date): Promise<void>;
}

export class SqliteOutboxRepository implements OutboxRepository {
  constructor(
    private readonly db: SQLiteDatabase,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async enqueue(type: string, payload: Record<string, unknown>, id?: string): Promise<OutboxItem> {
    const itemId = id || this.idGenerator.uuid();
    const now = this.clock.now();

    const item: OutboxItem = {
      id: itemId,
      type,
      payload,
      status: 'PENDING',
      attempts: 0,
      nextAttemptAt: null,
      createdAt: now,
    };

    await this.db.runAsync(
      `INSERT INTO outbox (id, type, payload, status, attempts, next_attempt_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.type,
        JSON.stringify(item.payload),
        item.status,
        item.attempts,
        null,
        now.getTime(),
      ],
    );

    return item;
  }

  async nextBatch(limit: number): Promise<OutboxItem[]> {
    const nowMs = this.clock.now().getTime();
    const rows = await this.db.getAllAsync<{
      id: string;
      type: string;
      payload: string;
      status: string;
      attempts: number;
      next_attempt_at: number | null;
      last_error_code: string | null;
      created_at: number;
    }>(
      `SELECT * FROM outbox
       WHERE status = 'PENDING' AND (next_attempt_at IS NULL OR next_attempt_at <= ?)
       ORDER BY created_at ASC
       LIMIT ?`,
      [nowMs, limit],
    );

    return rows.map((r) => ({
      id: r.id,
      type: r.type,
      payload: JSON.parse(r.payload),
      status: r.status as OutboxItem['status'],
      attempts: r.attempts,
      nextAttemptAt: r.next_attempt_at ? new Date(r.next_attempt_at) : null,
      lastErrorCode: r.last_error_code ?? undefined,
      createdAt: new Date(r.created_at),
    }));
  }

  async markSending(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const placeholders = ids.map(() => '?').join(',');
    await this.db.runAsync(
      `UPDATE outbox SET status = 'SENDING' WHERE id IN (${placeholders})`,
      ids,
    );
  }

  async markDone(id: string): Promise<void> {
    await this.db.runAsync(`UPDATE outbox SET status = 'DONE' WHERE id = ?`, [id]);
  }

  async markFailed(id: string, errorCode: string, nextAttemptAt?: Date | null): Promise<void> {
    const nextMs = nextAttemptAt ? nextAttemptAt.getTime() : null;
    const newStatus = nextAttemptAt ? 'PENDING' : 'FAILED';
    await this.db.runAsync(
      `UPDATE outbox
       SET status = ?, attempts = attempts + 1, last_error_code = ?, next_attempt_at = ?
       WHERE id = ?`,
      [newStatus, errorCode, nextMs, id],
    );
  }

  async resetSendingToPending(): Promise<void> {
    await this.db.runAsync(`UPDATE outbox SET status = 'PENDING' WHERE status = 'SENDING'`);
  }

  async purgeDone(olderThan: Date): Promise<void> {
    await this.db.runAsync(`DELETE FROM outbox WHERE status = 'DONE' AND created_at < ?`, [
      olderThan.getTime(),
    ]);
  }
}

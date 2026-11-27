import { OutboxRepository } from '../sync/outbox-repository';
import { OutboxItem } from '../sync/outbox';
import { IdGenerator } from '../time/id-generator';
import { Clock } from '../time/clock';

export class InMemoryOutbox implements OutboxRepository {
  private readonly items = new Map<string, OutboxItem>();

  constructor(
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async enqueue(type: string, payload: Record<string, unknown>, id?: string): Promise<OutboxItem> {
    const itemId = id || this.idGenerator.uuid();
    const item: OutboxItem = {
      id: itemId,
      type,
      payload,
      status: 'PENDING',
      attempts: 0,
      nextAttemptAt: null,
      createdAt: this.clock.now(),
    };
    this.items.set(itemId, item);
    return item;
  }

  async nextBatch(limit: number): Promise<OutboxItem[]> {
    const nowMs = this.clock.now().getTime();
    const pending = Array.from(this.items.values())
      .filter(
        (i) =>
          i.status === 'PENDING' &&
          (i.nextAttemptAt === null || i.nextAttemptAt.getTime() <= nowMs),
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(0, limit);

    return pending;
  }

  async markSending(ids: string[]): Promise<void> {
    ids.forEach((id) => {
      const item = this.items.get(id);
      if (item) item.status = 'SENDING';
    });
  }

  async markDone(id: string): Promise<void> {
    const item = this.items.get(id);
    if (item) item.status = 'DONE';
  }

  async markFailed(id: string, errorCode: string, nextAttemptAt?: Date | null): Promise<void> {
    const item = this.items.get(id);
    if (item) {
      item.attempts += 1;
      item.lastErrorCode = errorCode;
      item.nextAttemptAt = nextAttemptAt ?? null;
      item.status = nextAttemptAt ? 'PENDING' : 'FAILED';
    }
  }

  async resetSendingToPending(): Promise<void> {
    this.items.forEach((item) => {
      if (item.status === 'SENDING') {
        item.status = 'PENDING';
      }
    });
  }

  async purgeDone(olderThan: Date): Promise<void> {
    const threshold = olderThan.getTime();
    this.items.forEach((item, id) => {
      if (item.status === 'DONE' && item.createdAt.getTime() < threshold) {
        this.items.delete(id);
      }
    });
  }

  getItem(id: string): OutboxItem | undefined {
    return this.items.get(id);
  }

  clear(): void {
    this.items.clear();
  }
}

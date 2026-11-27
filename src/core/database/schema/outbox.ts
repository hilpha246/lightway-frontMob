import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const outboxTable = sqliteTable('outbox', {
  id: text('id').primaryKey(), // clientMutationId (UUID)
  type: text('type').notNull(),
  payload: text('payload').notNull(), // JSON stringifié
  status: text('status', { enum: ['PENDING', 'SENDING', 'FAILED', 'DONE'] })
    .notNull()
    .default('PENDING'),
  attempts: integer('attempts').notNull().default(0),
  nextAttemptAt: integer('next_attempt_at', { mode: 'timestamp_ms' }),
  lastErrorCode: text('last_error_code'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

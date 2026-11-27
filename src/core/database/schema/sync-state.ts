import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const syncStateTable = sqliteTable('sync_state', {
  key: text('key').primaryKey(),
  lastSyncAt: integer('last_sync_at', { mode: 'timestamp_ms' }),
  value: text('value'),
});

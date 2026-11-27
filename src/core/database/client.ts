import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

export type AppDatabase = ReturnType<typeof createDatabaseClient>['db'];

export function createDatabaseClient(databaseName: string = 'lightway.db') {
  const expoDb = SQLite.openDatabaseSync(databaseName);

  // Configuration des PRAGMA obligatoires
  expoDb.execSync('PRAGMA journal_mode = WAL;');
  expoDb.execSync('PRAGMA foreign_keys = ON;');

  const db = drizzle(expoDb, { schema });

  return {
    expoDb,
    db,
  };
}

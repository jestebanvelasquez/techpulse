import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

export { schema };

export function getDb(dbPath?: string) {
  const sqlite = new Database(dbPath ?? process.env.DATABASE_URL ?? "./dev.db");
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return drizzle(sqlite, { schema });
}

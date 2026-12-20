import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { SCHEMA_SQL } from "./schema";

type DbGlobal = typeof globalThis & { __techstackDb?: Database.Database };

export function getDbPath(): string {
  return process.env.TECHSTACK_DB_PATH || path.join(process.cwd(), "data", "techstack.db");
}

export function getDb(): Database.Database {
  const g = globalThis as DbGlobal;
  if (!g.__techstackDb) {
    const file = getDbPath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const db = new Database(file);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.pragma("busy_timeout = 5000");
    db.exec(SCHEMA_SQL);
    const postColumns = db.prepare("PRAGMA table_info(posts)").all() as Array<{ name: string }>;
    if (!postColumns.some((column) => column.name === "hn_checked_at")) {
      db.exec("ALTER TABLE posts ADD COLUMN hn_checked_at TEXT");
    }
    g.__techstackDb = db;
  }
  return g.__techstackDb;
}

export function closeDb(): void {
  const g = globalThis as DbGlobal;
  if (g.__techstackDb) {
    g.__techstackDb.close();
    g.__techstackDb = undefined;
  }
}

import Database from "better-sqlite3";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SCHEMA_SQL } from "./schema";

type DbGlobal = typeof globalThis & {
  __techstackDb?: Database.Database;
  __techstackDbSig?: string;
  __techstackStaleDbs?: Database.Database[];
};

export function getDbPath(): string {
  return process.env.TECHSTACK_DB_PATH || path.join(process.cwd(), "data", "techstack.db");
}

function statPart(file: string): string {
  try {
    const s = fs.statSync(file);
    return `${s.ino}:${s.size}`;
  } catch {
    return "0:0";
  }
}

/**
 * Identity of the on-disk database files. External writers (ingest,
 * backfill, db:reset) can checkpoint or unlink/recreate the DB, WAL, and
 * SHM files while a long-lived server connection is cached; that cached
 * connection then keeps reading a stale snapshot through deleted inodes.
 * Comparing signatures lets getDb() reopen onto the current files.
 */
function dbSignature(file: string): string {
  return [statPart(file), statPart(`${file}-wal`), statPart(`${file}-shm`)].join("|");
}

function signatureInodes(signature: string): number[] {
  return signature.split("|").map((part) => Number(part.split(":")[0]));
}

/**
 * A cached connection is "orphaned" when the DB or WAL file it has open was
 * unlinked and recreated (inode changed, or no signature was recorded).
 * Closing an orphaned connection could checkpoint frames from its deleted
 * WAL over the current database, so it is kept open (pinned) instead; the
 * process exit releases it without a checkpoint.
 */
function isOrphaned(previous: string | undefined, current: string): boolean {
  if (!previous) return true;
  const before = signatureInodes(previous);
  const now = signatureInodes(current);
  const dbReplaced = before[0] !== 0 && now[0] !== before[0];
  const walReplaced = before[1] !== 0 && now[1] !== before[1];
  return dbReplaced || walReplaced;
}

export function getDb(): Database.Database {
  const g = globalThis as DbGlobal;
  const file = getDbPath();
  const signature = dbSignature(file);
  if (g.__techstackDb && g.__techstackDbSig === signature) {
    return g.__techstackDb;
  }
  if (g.__techstackDb) {
    if (isOrphaned(g.__techstackDbSig, signature)) {
      g.__techstackStaleDbs = [...(g.__techstackStaleDbs ?? []), g.__techstackDb];
    } else {
      try {
        g.__techstackDb.close();
      } catch {
        // Already closed; reopening below.
      }
    }
    g.__techstackDb = undefined;
    g.__techstackDbSig = undefined;
  }
  let openFile = file;
  if (process.env.TECHSTACK_DB_READONLY === "1" || process.env.VERCEL === "1") {
    // Serverless hosts (Vercel) mount the deployment read-only outside
    // /tmp, so WAL mode cannot create its -wal/-shm files next to the
    // bundled DB. Run against a per-process copy instead; writes made
    // through it (sessions, follows, favorites) last only as long as
    // this instance does.
    openFile = path.join(os.tmpdir(), `techstack-${process.pid}.db`);
    fs.copyFileSync(file, openFile);
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  const db = new Database(openFile);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(SCHEMA_SQL);
  const postColumns = db.prepare("PRAGMA table_info(posts)").all() as Array<{ name: string }>;
  if (!postColumns.some((column) => column.name === "hn_checked_at")) {
    db.exec("ALTER TABLE posts ADD COLUMN hn_checked_at TEXT");
  }
  const publicationColumns = db
    .prepare("PRAGMA table_info(publications)")
    .all() as Array<{ name: string }>;
  if (!publicationColumns.some((column) => column.name === "kind")) {
    db.exec("ALTER TABLE publications ADD COLUMN kind TEXT NOT NULL DEFAULT 'company'");
  }
  g.__techstackDb = db;
  g.__techstackDbSig = dbSignature(file);
  return db;
}

export function closeDb(): void {
  const g = globalThis as DbGlobal;
  if (g.__techstackDb) {
    g.__techstackDb.close();
    g.__techstackDb = undefined;
    g.__techstackDbSig = undefined;
  }
}

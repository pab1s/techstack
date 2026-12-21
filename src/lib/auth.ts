import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import type { User } from "@/lib/types";

export const SESSION_COOKIE = "techstack_session";
export const DEMO_EMAIL = "demo@techstack.dev";
// The demo account is public by design (published in the README), so its
// session token is a fixed, seeded row rather than a random one. That
// makes one-click demo login survive serverless instances whose SQLite
// copy is ephemeral: every fresh copy of the bundled DB already
// contains this session.
export const DEMO_SESSION_TOKEN = "techstack-demo-session-v1";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SECONDS * 1000;
const DEMO_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 400;
const DEMO_SESSION_TTL_MS = 10 * 365 * 24 * 60 * 60 * 1000;

type UserRow = {
  id: number;
  email: string;
  name: string;
  avatar_color: string;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarColor: row.avatar_color,
  };
}

function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}

export async function getUserById(userId: number): Promise<User | null> {
  try {
    const row = getDb()
      .prepare("SELECT id, email, name, avatar_color FROM users WHERE id = ?")
      .get(userId) as UserRow | undefined;
    return row ? mapUserRow(row) : null;
  } catch (error) {
    console.error("getUserById failed", error);
    return null;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const tokenHash = hashToken(token);
    const nowIso = new Date().toISOString();
    const row = getDb()
      .prepare(
        `SELECT u.id AS id, u.email AS email, u.name AS name, u.avatar_color AS avatar_color
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?
         LIMIT 1`,
      )
      .get(tokenHash, nowIso) as UserRow | undefined;

    return row ? mapUserRow(row) : null;
  } catch (error) {
    console.error("getCurrentUser failed", error);
    return null;
  }
}

export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_MS).toISOString();

  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now.toISOString());
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
  ).run(tokenHash, userId, expiresAt);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    ...sessionCookieOptions(),
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function getDemoSessionTokenHash(): string {
  return hashToken(DEMO_SESSION_TOKEN);
}

export async function createDemoSession(userId: number): Promise<void> {
  const db = getDb();
  const expiresAt = new Date(Date.now() + DEMO_SESSION_TTL_MS).toISOString();
  db.prepare("INSERT OR IGNORE INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    getDemoSessionTokenHash(),
    userId,
    expiresAt,
  );
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, DEMO_SESSION_TOKEN, {
    ...sessionCookieOptions(),
    maxAge: DEMO_SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    try {
      getDb()
        .prepare("DELETE FROM sessions WHERE token_hash = ?")
        .run(hashToken(token));
    } catch (error) {
      console.error("destroySession failed to delete session row", error);
    }
  }

  cookieStore.set(SESSION_COOKIE, "", {
    ...sessionCookieOptions(),
    maxAge: 0,
  });
}

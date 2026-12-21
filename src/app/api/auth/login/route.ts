import { verifyPassword } from "@/lib/password";
import { DEMO_EMAIL, createDemoSession, createSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

const INVALID_CREDENTIALS =
  "That email and password don’t match. Try again or use the demo account.";

function jsonError(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) return jsonError("Invalid request. Please try again.", 400);

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return jsonError("Enter your email and password to sign in.", 400);
  }

  try {
    const row = getDb()
      .prepare(
        "SELECT id, email, name, avatar_color, password_hash FROM users WHERE email = ? LIMIT 1",
      )
      .get(email) as
      | {
          id: number;
          email: string;
          name: string;
          avatar_color: string;
          password_hash: string;
        }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      return jsonError(INVALID_CREDENTIALS, 401);
    }

    if (row.email === DEMO_EMAIL) {
      await createDemoSession(row.id);
    } else {
      await createSession(row.id);
    }

    return Response.json({
      ok: true,
      user: {
        id: row.id,
        email: row.email,
        name: row.name,
        avatarColor: row.avatar_color,
      },
    });
  } catch (error) {
    console.error("POST /api/auth/login failed", error);
    return jsonError("Something went wrong. Please try again.", 500);
  }
}

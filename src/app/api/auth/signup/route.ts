import { hashPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

const AVATAR_COLORS = [
  "#D9582B",
  "#2F6B5C",
  "#3F63B5",
  "#7655A6",
  "#A67A2C",
  "#B5527A",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 2 || name.length > 60) {
    return jsonError("Please enter a name between 2 and 60 characters.", 400);
  }
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return jsonError("Please enter a valid email address.", 400);
  }
  if (password.length < 8 || password.length > 128) {
    return jsonError("Password must be between 8 and 128 characters.", 400);
  }

  try {
    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM users WHERE email = ? LIMIT 1")
      .get(email) as { id: number } | undefined;
    if (existing) {
      return jsonError("An account with this email already exists.", 409);
    }

    const avatarColor =
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)] ?? AVATAR_COLORS[0];
    const passwordHash = hashPassword(password);

    let result;
    try {
      result = db
        .prepare(
          "INSERT INTO users (email, name, password_hash, avatar_color) VALUES (?, ?, ?, ?)",
        )
        .run(email, name, passwordHash, avatarColor);
    } catch (insertError) {
      const message = insertError instanceof Error ? insertError.message : "";
      if (message.includes("UNIQUE") || message.includes("constraint")) {
        return jsonError("An account with this email already exists.", 409);
      }
      throw insertError;
    }

    const id = Number(result.lastInsertRowid);
    await createSession(id);

    return Response.json(
      {
        ok: true,
        user: { id, name, email, avatarColor },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/auth/signup failed", error);
    return jsonError("Something went wrong. Please try again.", 500);
  }
}

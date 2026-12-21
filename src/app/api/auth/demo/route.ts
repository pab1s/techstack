import { createDemoSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

const DEMO_EMAIL = "demo@techstack.dev";

function jsonError(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

export async function POST() {
  try {
    const row = getDb()
      .prepare("SELECT id FROM users WHERE email = ? LIMIT 1")
      .get(DEMO_EMAIL) as { id: number } | undefined;

    if (!row) {
      return jsonError("Demo account is not seeded yet.", 404);
    }

    await createDemoSession(row.id);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("POST /api/auth/demo failed", error);
    return jsonError("Something went wrong. Please try again.", 500);
  }
}

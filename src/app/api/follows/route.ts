import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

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
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Sign in to follow publications.", 401);

    const body = await readJsonObject(request);
    if (!body) return jsonError("Invalid request.", 400);

    const publicationId = body.publicationId;
    if (
      typeof publicationId !== "number" ||
      !Number.isInteger(publicationId) ||
      publicationId <= 0
    ) {
      return jsonError("Invalid publication id.", 400);
    }

    const followingInput = body.following;
    if (followingInput !== undefined && typeof followingInput !== "boolean") {
      return jsonError("Invalid follow state.", 400);
    }

    const db = getDb();
    const publication = db
      .prepare("SELECT id FROM publications WHERE id = ? AND active = 1 LIMIT 1")
      .get(publicationId) as { id: number } | undefined;
    if (!publication) {
      return jsonError("That publication could not be found.", 400);
    }

    const existing = db
      .prepare(
        "SELECT 1 AS present FROM follows WHERE user_id = ? AND publication_id = ? LIMIT 1",
      )
      .get(user.id, publicationId) as { present: number } | undefined;

    const desired =
      typeof followingInput === "boolean" ? followingInput : !existing;

    if (desired) {
      db.prepare(
        "INSERT OR IGNORE INTO follows (user_id, publication_id) VALUES (?, ?)",
      ).run(user.id, publicationId);
    } else {
      db.prepare("DELETE FROM follows WHERE user_id = ? AND publication_id = ?").run(
        user.id,
        publicationId,
      );
    }

    return Response.json({ following: desired });
  } catch (error) {
    console.error("POST /api/follows failed", error);
    return jsonError("Something went wrong. Please try again.", 500);
  }
}

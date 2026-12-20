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
    if (!user) return jsonError("Sign in to save favorites.", 401);

    const body = await readJsonObject(request);
    if (!body) return jsonError("Invalid request.", 400);

    const postId = body.postId;
    if (typeof postId !== "number" || !Number.isInteger(postId) || postId <= 0) {
      return jsonError("Invalid post id.", 400);
    }

    const favoritedInput = body.favorited;
    if (favoritedInput !== undefined && typeof favoritedInput !== "boolean") {
      return jsonError("Invalid favorite state.", 400);
    }

    const db = getDb();
    const post = db.prepare("SELECT id FROM posts WHERE id = ? LIMIT 1").get(postId) as
      | { id: number }
      | undefined;
    if (!post) return jsonError("That post could not be found.", 400);

    const existing = db
      .prepare("SELECT 1 AS present FROM favorites WHERE user_id = ? AND post_id = ? LIMIT 1")
      .get(user.id, postId) as { present: number } | undefined;

    const desired =
      typeof favoritedInput === "boolean" ? favoritedInput : !existing;

    if (desired) {
      db.prepare("INSERT OR IGNORE INTO favorites (user_id, post_id) VALUES (?, ?)").run(
        user.id,
        postId,
      );
    } else {
      db.prepare("DELETE FROM favorites WHERE user_id = ? AND post_id = ?").run(
        user.id,
        postId,
      );
    }

    return Response.json({ favorited: desired });
  } catch (error) {
    console.error("POST /api/favorites failed", error);
    return jsonError("Something went wrong. Please try again.", 500);
  }
}

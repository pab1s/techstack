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
    const body = await readJsonObject(request);
    if (!body) return jsonError("Invalid request.", 400);

    const honeypot = typeof body.website === "string" ? body.website.trim() : "";
    if (honeypot) {
      // Silently accept bot submissions without writing anything.
      return Response.json({ ok: true }, { status: 201 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const url = typeof body.url === "string" ? body.url.trim() : "";
    const note = typeof body.note === "string" ? body.note.trim() : "";

    if (name.length < 2) {
      return jsonError("Please enter the publication's name.", 400);
    }
    if (name.length > 120) {
      return jsonError("Keep the publication name under 120 characters.", 400);
    }
    if (!url) {
      return jsonError("Please enter the publication's URL.", 400);
    }
    if (url.length > 400) {
      return jsonError("That URL is too long.", 400);
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return jsonError("Enter a valid URL, including https://.", 400);
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return jsonError("Only http and https URLs are accepted.", 400);
    }

    if (note.length > 600) {
      return jsonError("Keep the note under 600 characters.", 400);
    }

    getDb()
      .prepare("INSERT INTO source_suggestions (name, url, note) VALUES (?, ?, ?)")
      .run(name, parsed.toString(), note || null);

    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/suggestions failed", error);
    return jsonError("Something went wrong. Please try again.", 500);
  }
}

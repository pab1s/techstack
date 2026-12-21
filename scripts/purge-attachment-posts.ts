import fs from "node:fs";
import path from "node:path";
import { closeDb, getDb } from "../src/lib/db";
import type { SnapshotFile } from "../src/lib/ingest/types";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "posts-snapshot.json");

/**
 * Remove WordPress media attachment pages mistaken for articles
 * (canonical URLs with an /attachment/ path segment, e.g. Meta's
 * engineering.fb.com sitemap enumerates every uploaded image's page).
 * Favorites cascade via FK; snapshot rows are removed to match.
 */
function isAttachmentUrl(canonicalUrl: string): boolean {
  try {
    return new URL(canonicalUrl).pathname.toLowerCase().split("/").includes("attachment");
  } catch {
    return false;
  }
}

function main() {
  const db = getDb();
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8")) as SnapshotFile;

  const rows = db.prepare("SELECT id, canonical_url FROM posts").all() as Array<{
    id: number;
    canonical_url: string;
  }>;
  const victims = rows.filter((r) => isAttachmentUrl(r.canonical_url));
  const victimCanonicals = new Set(victims.map((r) => r.canonical_url));
  console.log(`[purge-attachment-posts] removing ${victims.length} attachment posts`);

  const deleteTopics = db.prepare("DELETE FROM post_topics WHERE post_id = ?");
  const deletePost = db.prepare("DELETE FROM posts WHERE id = ?");
  const run = db.transaction(() => {
    for (const victim of victims) {
      deleteTopics.run(victim.id);
      deletePost.run(victim.id);
    }
  });
  run();

  snapshot.posts = snapshot.posts.filter((p) => !victimCanonicals.has(p.canonicalUrl));
  snapshot.generatedAt = new Date().toISOString();
  snapshot.posts.sort(
    (a, b) =>
      a.publicationSlug.localeCompare(b.publicationSlug) ||
      Date.parse(b.publishedAt) - Date.parse(a.publishedAt) ||
      a.canonicalUrl.localeCompare(b.canonicalUrl),
  );
  fs.writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  db.pragma("wal_checkpoint(TRUNCATE)");
  closeDb();
  console.log(`[purge-attachment-posts] done; snapshot now has ${snapshot.posts.length} posts`);
}

main();

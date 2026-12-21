import fs from "node:fs";
import path from "node:path";
import { closeDb, getDb } from "../src/lib/db";
import { stripIndexHtmlSuffix } from "../src/lib/ingest/text";
import type { SnapshotFile } from "../src/lib/ingest/types";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "posts-snapshot.json");

type Row = {
  id: number;
  canonical_url: string;
  score: number;
  excerpt: string;
  image_url: string | null;
};

/**
 * Merge duplicate posts whose canonical URLs differ only by a trailing
 * /index.html (Transformer Circuits threads indexed once via sitemap and
 * once via feed/HN). Keeps the bare variant (or the richer row), moves
 * favorites over, and removes losers from DB + snapshot.
 */
function main() {
  const db = getDb();
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8")) as SnapshotFile;

  const rows = db
    .prepare("SELECT id, canonical_url, score, excerpt, image_url FROM posts")
    .all() as Row[];
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const key = stripIndexHtmlSuffix(row.canonical_url);
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }

  const moveFavorites = db.prepare(
    "INSERT OR IGNORE INTO favorites (user_id, post_id, created_at) SELECT user_id, ?, created_at FROM favorites WHERE post_id = ?",
  );
  const deleteTopics = db.prepare("DELETE FROM post_topics WHERE post_id = ?");
  const deletePost = db.prepare("DELETE FROM posts WHERE id = ?");
  const loserCanonicals = new Set<string>();
  let merged = 0;

  const run = db.transaction(() => {
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      const sorted = [...group].sort((a, b) => {
        const bareA = a.canonical_url.endsWith("/index.html") ? 1 : 0;
        const bareB = b.canonical_url.endsWith("/index.html") ? 1 : 0;
        return (
          bareA - bareB ||
          b.score - a.score ||
          b.excerpt.length - a.excerpt.length ||
          Number(Boolean(b.image_url)) - Number(Boolean(a.image_url)) ||
          a.id - b.id
        );
      });
      const [keeper, ...losers] = sorted as [Row, ...Row[]];
      for (const loser of losers) {
        moveFavorites.run(keeper.id, loser.id);
        deleteTopics.run(loser.id);
        deletePost.run(loser.id);
        loserCanonicals.add(loser.canonical_url);
        merged += 1;
        console.log(`[merge-index-duplicates] kept ${keeper.canonical_url}, removed ${loser.canonical_url}`);
      }
    }
  });
  run();

  if (loserCanonicals.size > 0) {
    snapshot.posts = snapshot.posts.filter((p) => !loserCanonicals.has(p.canonicalUrl));
    snapshot.generatedAt = new Date().toISOString();
    snapshot.posts.sort(
      (a, b) =>
        a.publicationSlug.localeCompare(b.publicationSlug) ||
        Date.parse(b.publishedAt) - Date.parse(a.publishedAt) ||
        a.canonicalUrl.localeCompare(b.canonicalUrl),
    );
    fs.writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  }
  db.pragma("wal_checkpoint(TRUNCATE)");
  closeDb();
  console.log(`[merge-index-duplicates] merged ${merged} duplicates; snapshot now has ${snapshot.posts.length} posts`);
}

main();

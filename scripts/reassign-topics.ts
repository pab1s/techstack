import fs from "node:fs";
import path from "node:path";
import { PUBLICATION_BY_SLUG, TOPIC_BY_SLUG } from "../src/lib/catalog";
import { closeDb, getDb } from "../src/lib/db";
import { assignTopics } from "../src/lib/ingest/topics";
import type { SnapshotFile } from "../src/lib/ingest/types";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "posts-snapshot.json");

/**
 * Recompute topic assignment for every indexed post with the current
 * keyword sets (notably the new `research` topic) and publication
 * defaults. Updates post_topics in the DB and the topics array in the
 * snapshot so db:reset reproduces the same assignments.
 */
function main() {
  const db = getDb();
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8")) as SnapshotFile;
  const snapByCanonical = new Map(snapshot.posts.map((p) => [p.canonicalUrl, p]));

  const rows = db
    .prepare(
      `SELECT p.canonical_url, p.title, p.excerpt, pub.slug AS pub_slug
       FROM posts p JOIN publications pub ON pub.id = p.publication_id`,
    )
    .all() as Array<{ canonical_url: string; title: string; excerpt: string; pub_slug: string }>;

  const deleteTopics = db.prepare("DELETE FROM post_topics WHERE post_id = (SELECT id FROM posts WHERE canonical_url = ?)");
  const postId = db.prepare("SELECT id FROM posts WHERE canonical_url = ?");
  const insertTopic = db.prepare(
    "INSERT OR IGNORE INTO post_topics (post_id, topic_id) VALUES (?, (SELECT id FROM topics WHERE slug = ?))",
  );

  let changed = 0;
  let researchCount = 0;
  const apply = db.transaction(() => {
    for (const row of rows) {
      const snap = snapByCanonical.get(row.canonical_url);
      if (!snap) continue;
      const defaults = PUBLICATION_BY_SLUG.get(snap.publicationSlug)?.defaultTopics ?? [];
      const slugs = assignTopics({
        title: row.title,
        excerpt: row.excerpt,
        categories: [],
        defaultTopics: defaults,
      });
      if (slugs.includes("research")) researchCount += 1;
      const before = (snap.topics ?? []).join(",");
      if (before === slugs.join(",")) continue;
      changed += 1;
      snap.topics = slugs.filter((slug) => TOPIC_BY_SLUG.has(slug));
      const idRow = postId.get(row.canonical_url) as { id: number } | undefined;
      if (!idRow) continue;
      deleteTopics.run(row.canonical_url);
      for (const slug of slugs) insertTopic.run(idRow.id, slug);
    }
  });
  apply();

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
  console.log(`[reassign-topics] checked ${rows.length} posts, changed ${changed}, research posts now ${researchCount}`);
}

main();

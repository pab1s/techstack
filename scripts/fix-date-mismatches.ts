import fs from "node:fs";
import path from "node:path";
import { closeDb, getDb } from "../src/lib/db";
import { Limiter, fetchText, mapLimit } from "../src/lib/ingest/http";
import { extractPageData } from "../src/lib/ingest/page";
import type { SnapshotFile } from "../src/lib/ingest/types";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "posts-snapshot.json");
const DAY_MS = 86_400_000;

/**
 * Repair wrong published_at values left by using sitemap <lastmod> as the
 * publish date (publisher site migrations stamp thousands of old posts
 * with the migration/update date). A post is suspicious when either:
 *  - it was discussed on HN more than 180 days before its published_at, or
 *  - it belongs to a large same-timestamp cluster in a known-affected
 *    publication (Google Research / OpenAI migration batches).
 * Correction: the live page's extracted date, unless that still postdates
 * the HN submission by >180d (e.g. Discord migration dates), in which
 * case the HN submission date wins. Snapshot is fully re-synced from DB.
 */
async function main() {
  const db = getDb();
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8")) as SnapshotFile;

  const rows = db
    .prepare(
      `SELECT p.id, p.title, p.source_url, p.canonical_url, p.published_at, p.hn_submitted_at,
              pub.slug AS pub_slug
       FROM posts p JOIN publications pub ON pub.id = p.publication_id
       WHERE (
         (p.hn_submitted_at IS NOT NULL
           AND julianday(p.published_at) - julianday(p.hn_submitted_at) > 180)
         OR (
           pub.slug IN ('google-research', 'openai-news', 'airbnb-tech', 'lyft-engineering', 'netflix-techblog', 'instacart-tech')
           AND (
             SELECT COUNT(*) FROM posts p2
             WHERE p2.publication_id = p.publication_id AND p2.published_at = p.published_at
           ) >= 15
         )
       )
       ORDER BY pub.slug, p.published_at`,
    )
    .all() as Array<{
    id: number;
    title: string;
    source_url: string;
    canonical_url: string;
    published_at: string;
    hn_submitted_at: string | null;
    pub_slug: string;
  }>;
  console.log(`[fix-date-mismatches] ${rows.length} suspicious posts`);

  const limiter = new Limiter(3, 120);
  const updatePost = db.prepare("UPDATE posts SET published_at = ? WHERE id = ?");
  const correctedByCanonical = new Map<string, string>();
  let fixed = 0;
  let checked = 0;

  await mapLimit(rows, 3, async (row) => {
    checked += 1;
    let pageDate: string | null = null;
    try {
      const res = await limiter.run(() =>
        fetchText(row.source_url, { timeoutMs: 25_000, retries: 2 }),
      );
      pageDate = extractPageData(res.text, res.finalUrl || row.source_url).publishedAt;
    } catch {
      // Fall through to HN date below.
    }
    const hnDate = row.hn_submitted_at;
    let corrected: string | null = null;
    if (pageDate && (!hnDate || Date.parse(pageDate) - Date.parse(hnDate) <= 180 * DAY_MS)) {
      corrected = pageDate;
    } else if (hnDate) {
      corrected = hnDate;
    } else {
      corrected = pageDate;
    }
    if (corrected && corrected.slice(0, 10) !== row.published_at.slice(0, 10)) {
      updatePost.run(corrected, row.id);
      correctedByCanonical.set(row.canonical_url, corrected);
      fixed += 1;
      console.log(
        `[fix-date-mismatches] ${row.pub_slug} "${row.title.slice(0, 50)}": ${row.published_at.slice(0, 10)} -> ${corrected.slice(0, 10)} (${checked}/${rows.length})`,
      );
    }
  });

  // Re-sync every snapshot date from the DB (canonical source of truth here).
  const allDates = db
    .prepare("SELECT canonical_url, published_at FROM posts")
    .all() as Array<{ canonical_url: string; published_at: string }>;
  const dateByCanonical = new Map(allDates.map((r) => [r.canonical_url, r.published_at]));
  for (const post of snapshot.posts) {
    const fresh = dateByCanonical.get(post.canonicalUrl);
    if (fresh) post.publishedAt = fresh;
  }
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
  console.log(`[fix-date-mismatches] done: fixed ${fixed}/${rows.length} checked`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

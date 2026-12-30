import fs from "node:fs";
import path from "node:path";
import { closeDb, getDb } from "../src/lib/db";
import { Limiter, fetchText } from "../src/lib/ingest/http";
import { extractPageData } from "../src/lib/ingest/page";
import type { SnapshotFile } from "../src/lib/ingest/types";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "posts-snapshot.json");

/**
 * Repair posts whose published_at is in the future. Cause: a publisher
 * sitemap <lastmod> recorded at site-migration time (OpenAI, Dec 2026)
 * was used as the publish date when the article page exposed none. A
 * second cause: a future event/pricing date scraped from a landing page
 * body (Sakana's /fugu, "Jan 5, 2027" rates announcement).
 * Re-extracts the date from the live page (display byline), falling back
 * to the HN submission timestamp, and updates DB + snapshot.
 */
async function main() {
  const db = getDb();
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8")) as SnapshotFile;
  const byCanonical = new Map(snapshot.posts.map((p) => [p.canonicalUrl, p]));

  const rows = db
    .prepare(
      `SELECT p.id, p.title, p.source_url, p.canonical_url, p.published_at, p.hn_submitted_at
       FROM posts p
       WHERE p.published_at > datetime('now')
       ORDER BY p.published_at`,
    )
    .all() as Array<{
    id: number;
    title: string;
    source_url: string;
    canonical_url: string;
    published_at: string;
    hn_submitted_at: string | null;
  }>;
  console.log(`[fix-future-dates] ${rows.length} future-dated posts`);

  const limiter = new Limiter(2, 200);
  const updatePost = db.prepare("UPDATE posts SET published_at = ? WHERE id = ?");
  let fixed = 0;

  for (const row of rows) {
    let corrected: string | null = null;
    try {
      const res = await limiter.run(() =>
        fetchText(row.source_url, { timeoutMs: 25_000, retries: 1 }),
      );
      corrected = extractPageData(res.text, res.finalUrl || row.source_url).publishedAt;
    } catch (error) {
      console.warn(`[fix-future-dates] fetch failed for ${row.title}: ${(error as Error).message}`);
    }
    // Re-extraction may return the same bad date (it is still on the page,
    // e.g. Sakana's /fugu "From Jan 5, 2027" pricing text); only accept it
    // if it is earlier and no longer in the future, else fall back to HN.
    if (
      (!corrected || corrected >= row.published_at || Date.parse(corrected) > Date.now()) &&
      row.hn_submitted_at &&
      row.hn_submitted_at < row.published_at
    ) {
      corrected = row.hn_submitted_at;
    }
    if (!corrected || corrected >= row.published_at) {
      console.log(`[fix-future-dates] SKIP ${row.title} (no earlier date found)`);
      continue;
    }
    updatePost.run(corrected, row.id);
    const snap = byCanonical.get(row.canonical_url);
    if (snap) snap.publishedAt = corrected;
    fixed += 1;
    console.log(`[fix-future-dates] ${row.title}: ${row.published_at} -> ${corrected}`);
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
  console.log(`[fix-future-dates] fixed ${fixed}/${rows.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

import fs from "node:fs";
import path from "node:path";
import { closeDb, getDb } from "../src/lib/db";
import { Limiter, fetchText, mapLimit } from "../src/lib/ingest/http";
import { extractPageData } from "../src/lib/ingest/page";
import { normalizeCanonicalUrl } from "../src/lib/ingest/text";
import type { SnapshotFile } from "../src/lib/ingest/types";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "posts-snapshot.json");

/**
 * Fill in missing preview images (`image_url IS NULL`) for already-indexed
 * posts by fetching each article page's og:image / twitter:image.
 * Updates both the snapshot (so `npm run db:reset` keeps the images) and
 * the live database. Idempotent: only imageless posts are fetched.
 */
async function main(): Promise<void> {
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8")) as SnapshotFile;
  const missing = snapshot.posts.filter((post) => !post.imageUrl);
  console.log(`[backfill-images] ${missing.length}/${snapshot.posts.length} posts have no preview image`);

  if (missing.length === 0) return;

  const pageLimiter = new Limiter(3, 80);
  let filled = 0;
  let stillMissing = 0;
  let failed = 0;

  const enriched = await mapLimit(missing, 6, async (post) => {
    const target = post.sourceUrl || post.canonicalUrl;
    try {
      const pageRes = await pageLimiter.run(() => fetchText(target, { timeoutMs: 20_000, retries: 1 }));
      const page = extractPageData(pageRes.text, pageRes.finalUrl || target);
      return { post, imageUrl: page?.imageUrl ?? null, error: null as string | null };
    } catch (error) {
      return { post, imageUrl: null, error: (error as Error).message };
    }
  });

  const byCanonical = new Map<string, string>();
  for (const { post, imageUrl, error } of enriched) {
    if (error) {
      failed += 1;
      console.warn(`[backfill-images] fetch failed for ${post.canonicalUrl}: ${error}`);
      continue;
    }
    if (!imageUrl) {
      stillMissing += 1;
      continue;
    }
    post.imageUrl = imageUrl;
    byCanonical.set(post.canonicalUrl, imageUrl);
    filled += 1;
  }

  snapshot.generatedAt = new Date().toISOString();
  fs.writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");

  const db = getDb();
  const update = db.prepare(
    "UPDATE posts SET image_url = ? WHERE canonical_url = ? AND (image_url IS NULL OR image_url = '')",
  );
  const updateMany = db.transaction((rows: Array<[string, string]>) => {
    let updated = 0;
    for (const [canonicalUrl, imageUrl] of rows) {
      updated += update.run(imageUrl, canonicalUrl).changes;
    }
    return updated;
  });
  const rows: Array<[string, string]> = [];
  for (const [canonicalUrl, imageUrl] of byCanonical) {
    const normalized = normalizeCanonicalUrl(canonicalUrl) ?? canonicalUrl;
    rows.push([normalized, imageUrl]);
    // Snapshot canonical URLs are stored normalized, but tolerate a
    // non-normalized spelling in the DB by also trying the raw form.
    if (normalized !== canonicalUrl) rows.push([canonicalUrl, imageUrl]);
  }
  const dbUpdated = updateMany(rows);
  db.pragma("wal_checkpoint(TRUNCATE)");
  closeDb();

  console.log(
    `[backfill-images] filled ${filled} (db rows updated: ${dbUpdated}), still imageless ${stillMissing}, fetch failed ${failed}`,
  );
}

main().catch((error) => {
  console.error("[backfill-images] Fatal error:", error);
  process.exitCode = 1;
});

import fs from "node:fs";
import path from "node:path";
import { PUBLICATION_BY_SLUG, PUBLICATION_SEEDS, TOPIC_BY_SLUG } from "../src/lib/catalog";
import { closeDb, getDb } from "../src/lib/db";
import { syncCatalog } from "../src/lib/ingest/catalog-db";
import { discoverHistoricalPosts, enrichPostsWithHn } from "../src/lib/ingest/hn";
import { Limiter } from "../src/lib/ingest/http";
import { fetchAllSources, type SourceResult } from "../src/lib/ingest/sources";
import { buildPostSlug, normalizeCanonicalUrl, sha1Hex, slugifyTitle, stripIndexHtmlSuffix } from "../src/lib/ingest/text";
import { assignTopics } from "../src/lib/ingest/topics";
import type { CandidatePost, SnapshotFile, SnapshotPost } from "../src/lib/ingest/types";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "posts-snapshot.json");

function contentSignal(post: CandidatePost): number {
  return (
    Math.min(post.excerpt.length, 400) +
    Math.min(post.wordCount ?? 0, 4000) / 4 +
    (post.imageUrl ? 120 : 0) +
    (post.author ? 25 : 0) +
    post.categories.length * 6
  );
}

/** Dedupe by normalized canonical URL, keeping the higher-signal copy. */
function dedupePosts(posts: CandidatePost[]): CandidatePost[] {
  const byCanonical = new Map<string, CandidatePost>();
  for (const post of posts) {
    const existing = byCanonical.get(post.canonicalUrl);
    if (!existing) {
      byCanonical.set(post.canonicalUrl, post);
      continue;
    }
    if (contentSignal(post) > contentSignal(existing)) {
      byCanonical.set(post.canonicalUrl, post);
    }
  }
  return Array.from(byCanonical.values());
}

function toSnapshotPost(post: CandidatePost): SnapshotPost {
  const hnPoints = Math.max(0, Math.round(post.hnPoints || 0));
  const hnComments = Math.max(0, Math.round(post.hnComments || 0));
  return {
    publicationSlug: post.publicationSlug,
    title: post.title,
    excerpt: post.excerpt,
    author: post.author,
    sourceUrl: post.sourceUrl,
    canonicalUrl: post.canonicalUrl,
    imageUrl: post.imageUrl,
    publishedAt: post.publishedAt,
    readingMinutes: post.readingMinutes,
    wordCount: post.wordCount,
    hnPoints,
    hnComments,
    hnStoryId: post.hnStoryId,
    hnStoryUrl: post.hnStoryUrl,
    hnSubmittedAt: post.hnSubmittedAt,
    score: hnPoints + 2 * hnComments,
    topics: post.topics.slice(0, 3),
  };
}

function ensureTopicsForPost(post: CandidatePost, defaultTopics: string[]): string[] {
  const pub = PUBLICATION_BY_SLUG.get(post.publicationSlug);
  const topics = assignTopics({
    title: post.title,
    excerpt: post.excerpt,
    categories: post.categories,
    defaultTopics: pub?.defaultTopics ?? defaultTopics,
  }).filter((slug) => TOPIC_BY_SLUG.has(slug));
  if (topics.length === 0) {
    for (const slug of pub?.defaultTopics ?? []) {
      if (TOPIC_BY_SLUG.has(slug) && !topics.includes(slug)) topics.push(slug);
      if (topics.length >= 2) break;
    }
  }
  return topics.slice(0, 3);
}

async function main(): Promise<void> {
  const startedAt = new Date().toISOString();
  const startedMs = Date.now();
  const db = getDb();
  syncCatalog(db);

  const feedLimiter = new Limiter(6);
  const pageLimiter = new Limiter(3, 80);
  const algoliaLimiter = new Limiter(3, 80);

  console.log("[ingest] Fetching publisher feeds and HTML adapters...");
  const sourceResults: SourceResult[] = await fetchAllSources(feedLimiter, pageLimiter);
  const allErrors: string[] = [];
  const allWarnings: string[] = [];
  const nativeCountByPub = new Map<string, number>();
  const pubErrorsBySlug = new Map<string, string[]>();
  let nativePosts: CandidatePost[] = [];
  const fetchedAt = new Date().toISOString();

  for (const result of sourceResults) {
    nativeCountByPub.set(result.publicationSlug, result.posts.length);
    const errs = result.errors.map((e) => `${result.publicationSlug}: ${e}`);
    pubErrorsBySlug.set(result.publicationSlug, result.errors);
    allErrors.push(...errs);
    for (const warning of result.warnings) {
      allWarnings.push(`${result.publicationSlug}: ${warning}`);
    }
    nativePosts.push(...result.posts);
  }
  nativePosts = dedupePosts(nativePosts);
  const nativePubsWithPosts = PUBLICATION_SEEDS.filter((pub) => (nativeCountByPub.get(pub.slug) ?? 0) > 0).length;
  console.log(
    `[ingest] Native posts: ${nativePosts.length} across ${nativePubsWithPosts}/${PUBLICATION_SEEDS.length} publications`,
  );

  console.log("[ingest] Discovering historical HN-discussed posts (Algolia domain search)...");
  const historical = await discoverHistoricalPosts(nativePosts, pageLimiter);
  allErrors.push(...historical.errors);
  allWarnings.push(...historical.warnings);
  const histCountByPub = new Map(historical.stats.map((s) => [s.slug, s.added]));
  console.log(
    `[ingest] Historical posts added: ${historical.posts.length} (cap ${250}); candidates total: ${nativePosts.length + historical.posts.length}`,
  );

  const posts = dedupePosts([...nativePosts, ...historical.posts]);

  // Incremental HN refresh: only re-check Algolia for posts that are new
  // or whose last HN check is older than 48h (posts.hn_checked_at).
  // Everything else keeps its stored HN data, so a routine run costs a
  // few dozen Algolia calls rather than one per post.
  const HN_REFRESH_TTL_MS = 48 * 60 * 60 * 1000;
  const hnCheckedAtIso = new Date().toISOString();
  const hnCheckedAtMs = Date.parse(hnCheckedAtIso);
  type ExistingHnRow = {
    canonical_url: string;
    hn_points: number;
    hn_comments: number;
    hn_story_id: string | null;
    hn_story_url: string | null;
    hn_submitted_at: string | null;
    score: number;
    hn_checked_at: string | null;
  };
  const existingHnByCanonical = new Map<string, ExistingHnRow>();
  for (const row of db.prepare(
    "SELECT canonical_url, hn_points, hn_comments, hn_story_id, hn_story_url, hn_submitted_at, score, hn_checked_at FROM posts",
  ).all() as ExistingHnRow[]) {
    existingHnByCanonical.set(row.canonical_url, row);
  }
  // Map /index.html variants onto the already-indexed canonical so a
  // feed entry never duplicates a sitemap-indexed article (and vice versa).
  const existingByStrippedKey = new Map<string, string>();
  for (const canonical of existingHnByCanonical.keys()) {
    existingByStrippedKey.set(stripIndexHtmlSuffix(canonical), canonical);
  }
  for (const post of posts) {
    const existingCanonical = existingByStrippedKey.get(stripIndexHtmlSuffix(post.canonicalUrl));
    if (existingCanonical && existingCanonical !== post.canonicalUrl) {
      post.canonicalUrl = existingCanonical;
    }
  }
  const hnCheckedAtByCanonical = new Map<string, string>();
  const needsHnCheck: CandidatePost[] = [];
  for (const post of posts) {
    const existing = existingHnByCanonical.get(post.canonicalUrl);
    if (existing && !post.hnStoryId) {
      post.hnPoints = existing.hn_points;
      post.hnComments = existing.hn_comments;
      post.hnStoryId = existing.hn_story_id;
      post.hnStoryUrl = existing.hn_story_url;
      post.hnSubmittedAt = existing.hn_submitted_at;
      post.score = existing.score;
    }
    if (post.hnStoryId) {
      // Fresh thread from historical discovery in this very run.
      hnCheckedAtByCanonical.set(post.canonicalUrl, hnCheckedAtIso);
      continue;
    }
    const checkedAt = existing?.hn_checked_at ?? null;
    const checkedMs = checkedAt ? Date.parse(checkedAt) : NaN;
    if (!existing || Number.isNaN(checkedMs) || hnCheckedAtMs - checkedMs > HN_REFRESH_TTL_MS) {
      needsHnCheck.push(post);
    } else if (checkedAt) {
      hnCheckedAtByCanonical.set(post.canonicalUrl, checkedAt);
    }
  }
  console.log(
    `[ingest] Refreshing Hacker News threads for ${needsHnCheck.length} of ${posts.length} posts via Algolia (48h cache)...`,
  );
  const hnResult = await enrichPostsWithHn(needsHnCheck, algoliaLimiter);
  for (const post of needsHnCheck) hnCheckedAtByCanonical.set(post.canonicalUrl, hnCheckedAtIso);
  allErrors.push(...hnResult.errors);
  console.log(
    `[ingest] HN matched: ${hnResult.matched}/${needsHnCheck.length} checked (${posts.length - needsHnCheck.length} served from cache)`,
  );

  // Topic classification
  for (const post of posts) {
    post.topics = ensureTopicsForPost(post, []);
  }

  // Final deterministic snapshot ordering: publication slug, then publishedAt desc
  posts.sort(
    (a, b) =>
      a.publicationSlug.localeCompare(b.publicationSlug) ||
      Date.parse(b.publishedAt) - Date.parse(a.publishedAt) ||
      a.canonicalUrl.localeCompare(b.canonicalUrl),
  );
  const snapshotPosts: SnapshotPost[] = posts.map(toSnapshotPost);

  // --- Database upserts -------------------------------------------------
  const pubIdBySlug = new Map<string, number>(
    (db.prepare("SELECT id, slug FROM publications").all() as Array<{ id: number; slug: string }>).map(
      (row) => [row.slug, row.id],
    ),
  );
  const topicIdBySlug = new Map<string, number>(
    (db.prepare("SELECT id, slug FROM topics").all() as Array<{ id: number; slug: string }>).map(
      (row) => [row.slug, row.id],
    ),
  );
  const existingUrlHashes = new Set(
    (db.prepare("SELECT url_hash FROM posts").all() as Array<{ url_hash: string }>).map((row) => row.url_hash),
  );
  const existingSlugOwners = new Map<string, string>(
    (db.prepare("SELECT slug, url_hash FROM posts").all() as Array<{ slug: string; url_hash: string }>).map(
      (row) => [row.slug, row.url_hash],
    ),
  );

  const upsertPost = db.prepare(`
    INSERT INTO posts (
      publication_id, slug, title, excerpt, author, source_url, canonical_url, url_hash,
      image_url, published_at, reading_minutes, word_count,
      hn_points, hn_comments, hn_story_id, hn_story_url, hn_submitted_at, score, hn_checked_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(url_hash) DO UPDATE SET
      publication_id = excluded.publication_id,
      slug = excluded.slug,
      title = excluded.title,
      excerpt = excluded.excerpt,
      author = excluded.author,
      source_url = excluded.source_url,
      canonical_url = excluded.canonical_url,
      image_url = excluded.image_url,
      published_at = excluded.published_at,
      reading_minutes = excluded.reading_minutes,
      word_count = excluded.word_count,
      hn_points = excluded.hn_points,
      hn_comments = excluded.hn_comments,
      hn_story_id = excluded.hn_story_id,
      hn_story_url = excluded.hn_story_url,
      hn_submitted_at = excluded.hn_submitted_at,
      score = excluded.score,
      hn_checked_at = excluded.hn_checked_at
  `);
  const getPostId = db.prepare("SELECT id FROM posts WHERE url_hash = ?");
  const deletePostTopics = db.prepare("DELETE FROM post_topics WHERE post_id = ?");
  const insertPostTopic = db.prepare("INSERT OR IGNORE INTO post_topics (post_id, topic_id) VALUES (?, ?)");

  let postsAdded = 0;
  let postsUpdated = 0;

  const persist = db.transaction(() => {
    for (const post of snapshotPosts) {
      const publicationId = pubIdBySlug.get(post.publicationSlug);
      if (!publicationId) {
        allErrors.push(`unknown publication slug ${post.publicationSlug}`);
        continue;
      }
      const canonical = normalizeCanonicalUrl(post.canonicalUrl) ?? post.canonicalUrl;
      const urlHash = sha1Hex(canonical);
      let slug = buildPostSlug(post.title, canonical);
      const owner = existingSlugOwners.get(slug);
      if (owner && owner !== urlHash) {
        const base = slugifyTitle(post.title).slice(0, 68).replace(/-+$/g, "") || "post";
        slug = `${base}-${urlHash.slice(0, 12)}`;
        if (existingSlugOwners.has(slug) && existingSlugOwners.get(slug) !== urlHash) {
          slug = `${slugifyTitle(post.title).slice(0, 56).replace(/-+$/g, "") || "post"}-${urlHash}`;
        }
      }
      existingSlugOwners.set(slug, urlHash);

      const wasExisting = existingUrlHashes.has(urlHash);
      upsertPost.run(
        publicationId,
        slug,
        post.title,
        post.excerpt,
        post.author,
        post.sourceUrl,
        canonical,
        urlHash,
        post.imageUrl,
        post.publishedAt,
        post.readingMinutes,
        post.wordCount,
        post.hnPoints,
        post.hnComments,
        post.hnStoryId,
        post.hnStoryUrl,
        post.hnSubmittedAt,
        post.score,
        hnCheckedAtByCanonical.get(canonical) ?? hnCheckedAtIso,
      );
      if (wasExisting) postsUpdated += 1;
      else {
        postsAdded += 1;
        existingUrlHashes.add(urlHash);
      }
      const row = getPostId.get(urlHash) as { id: number } | undefined;
      if (!row) continue;
      deletePostTopics.run(row.id);
      for (const topicSlug of post.topics) {
        const topicId = topicIdBySlug.get(topicSlug);
        if (topicId) insertPostTopic.run(row.id, topicId);
      }
    }

    const updateSuccess = db.prepare(
      "UPDATE publications SET last_fetched_at = ?, last_success_at = ?, last_error = NULL WHERE slug = ?",
    );
    const updateError = db.prepare(
      "UPDATE publications SET last_fetched_at = ?, last_error = ? WHERE slug = ?",
    );
    for (const pub of PUBLICATION_SEEDS) {
      const fetchedCount = nativeCountByPub.get(pub.slug) ?? 0;
      if (fetchedCount > 0) {
        updateSuccess.run(fetchedAt, fetchedAt, pub.slug);
      } else {
        const errs = pubErrorsBySlug.get(pub.slug) ?? [];
        const message = errs.length > 0 ? errs.join("; ") : "No posts returned";
        updateError.run(fetchedAt, message.slice(0, 1000), pub.slug);
      }
    }
  });
  persist();

  // --- Snapshot file ----------------------------------------------------
  const finishedAt = new Date().toISOString();
  let mergedPosts = snapshotPosts;
  try {
    const existingSnapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8")) as SnapshotFile;
    const freshCanonicals = new Set(
      snapshotPosts.map((post) => normalizeCanonicalUrl(post.canonicalUrl) ?? post.canonicalUrl),
    );
    const archived = existingSnapshot.posts.filter(
      (post) => !freshCanonicals.has(normalizeCanonicalUrl(post.canonicalUrl) ?? post.canonicalUrl),
    );
    if (archived.length > 0) {
      mergedPosts = [...snapshotPosts, ...archived].sort(
        (a, b) =>
          a.publicationSlug.localeCompare(b.publicationSlug) ||
          Date.parse(b.publishedAt) - Date.parse(a.publishedAt) ||
          a.canonicalUrl.localeCompare(b.canonicalUrl),
      );
      console.log(`[ingest] Merged ${archived.length} archived posts into snapshot (${mergedPosts.length} total)`);
    }
  } catch {
    // No existing snapshot yet; the fresh window becomes the snapshot.
  }
  const snapshot: SnapshotFile = { generatedAt: finishedAt, posts: mergedPosts };
  fs.mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  fs.writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");

  // --- Ingest run row ---------------------------------------------------
  const status = allErrors.length > 0 ? "partial" : "success";
  const runErrors = JSON.stringify({
    errors: allErrors.slice(0, 200),
    warnings: allWarnings.slice(0, 200),
  });
  db.prepare(
    `INSERT INTO ingest_runs
       (started_at, finished_at, status, publications_checked, posts_added, posts_updated, errors)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(startedAt, finishedAt, status, sourceResults.length, postsAdded, postsUpdated, runErrors);

  // --- Summary ----------------------------------------------------------
  const finalCountByPub = new Map<string, number>();
  for (const post of mergedPosts) {
    finalCountByPub.set(post.publicationSlug, (finalCountByPub.get(post.publicationSlug) ?? 0) + 1);
  }
  const discussed = mergedPosts.filter((p) => p.hnPoints + p.hnComments > 0);
  const pubsWithPosts = PUBLICATION_SEEDS.filter((pub) => (finalCountByPub.get(pub.slug) ?? 0) > 0).length;

  console.log("\n=== Ingest summary ===");
  console.log(`Duration: ${((Date.now() - startedMs) / 1000).toFixed(1)}s`);
  console.log(`Publications checked: ${sourceResults.length}; with posts: ${pubsWithPosts}/${PUBLICATION_SEEDS.length}`);
  console.log(`Posts total: ${mergedPosts.length} (added ${postsAdded}, updated ${postsUpdated})`);
  console.log(`HN-discussed posts: ${discussed.length}; top score: ${Math.max(0, ...mergedPosts.map((p) => p.score))}`);
  console.log("\nPosts by publication:");
  for (const pub of PUBLICATION_SEEDS) {
    const total = finalCountByPub.get(pub.slug) ?? 0;
    const native = nativeCountByPub.get(pub.slug) ?? 0;
    const hist = histCountByPub.get(pub.slug) ?? 0;
    const flag = total === 0 ? "  <-- EMPTY" : native === 0 && total > 0 ? "  <-- historical only" : "";
    console.log(
      `  ${pub.slug.padEnd(28)} total ${String(total).padStart(3)}  (native ${String(native).padStart(2)}, historical ${String(hist).padStart(2)})${flag}`,
    );
  }
  console.log("\nTop 5 popular:");
  const top5 = mergedPosts
    .filter((p) => p.hnPoints + p.hnComments > 0)
    .slice()
    .sort((a, b) => b.score - a.score || b.hnPoints - a.hnPoints)
    .slice(0, 5);
  for (const post of top5) {
    console.log(`  [${post.score.toFixed(0)}] ${post.title} (${post.hnPoints} pts, ${post.hnComments} comments) - ${post.publicationSlug}`);
  }
  if (allErrors.length > 0) {
    console.log(`\nErrors (${allErrors.length}):`);
    for (const error of allErrors.slice(0, 40)) console.log(`  - ${error}`);
    if (allErrors.length > 40) console.log(`  ... ${allErrors.length - 40} more`);
  } else {
    console.log("\nErrors: none");
  }
  if (allWarnings.length > 0) {
    console.log(`\nWarnings (${allWarnings.length}):`);
    for (const warning of allWarnings.slice(0, 25)) console.log(`  - ${warning}`);
    if (allWarnings.length > 25) console.log(`  ... ${allWarnings.length - 25} more (see ingest_runs.errors)`);
  }
  console.log(`\nSnapshot written: ${SNAPSHOT_PATH}`);

  db.pragma("wal_checkpoint(TRUNCATE)");
  closeDb();
}

main().catch((error) => {
  console.error("[ingest] Fatal error:", error);
  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO ingest_runs (started_at, finished_at, status, publications_checked, posts_added, posts_updated, errors)
       VALUES (datetime('now'), datetime('now'), 'failed', 0, 0, 0, ?)`,
    ).run(JSON.stringify({ fatal: String(error instanceof Error ? error.stack ?? error.message : error) }));
    closeDb();
  } catch {
    // ignore secondary failure
  }
  process.exitCode = 1;
});

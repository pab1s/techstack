import fs from "node:fs";
import path from "node:path";
import { PUBLICATION_BY_SLUG, PUBLICATION_SEEDS, TOPIC_BY_SLUG } from "../src/lib/catalog";
import { closeDb, getDb } from "../src/lib/db";
import { syncCatalog } from "../src/lib/ingest/catalog-db";
import {
  GENERIC_PAGE_TITLE_RE,
  enrichPostsWithHn,
  enumerateHnCandidates,
  isRedirectToDifferentPage,
  ruleForPublication,
} from "../src/lib/ingest/hn";
import { enumerateAwsListing, enumerateUberListing } from "../src/lib/ingest/adapters";
import { Limiter, fetchText, mapLimit } from "../src/lib/ingest/http";
import { extractMetaRefreshUrl, extractPageData } from "../src/lib/ingest/page";
import { enumerateSitemapCandidates, type SitemapCandidate } from "../src/lib/ingest/sitemap";
import { assignTopics } from "../src/lib/ingest/topics";
import { buildPostSlug, extractDateFromUrl, normalizeCanonicalUrl, sha1Hex, slugifyTitle, stripIndexHtmlSuffix } from "../src/lib/ingest/text";
import { buildCandidatePost } from "../src/lib/ingest/assemble";
import type { CandidatePost, SnapshotFile, SnapshotPost } from "../src/lib/ingest/types";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "posts-snapshot.json");

/**
 * Archive backfill: enumerate every post URL a publication exposes via
 * sitemap(s), fetch and validate the ones not yet indexed, enrich them
 * with Hacker News discussion, and insert into DB + snapshot.
 *
 * Complements the daily feed ingest (recent window only). Resumable:
 * already-indexed canonical URLs are skipped, and progress is checkpointed
 * to the snapshot after every publication.
 *
 *   --census              enumerate only; print candidate counts, fetch nothing else
 *   --pub=<slug>          limit to one publication
 *   --limit-per-pub=<n>   cap new posts per publication (newest first)
 */

type Args = { census: boolean; pub: string | null; limitPerPub: number | null };

function parseArgs(argv: string[]): Args {
  const args: Args = { census: false, pub: null, limitPerPub: null };
  for (const arg of argv) {
    if (arg === "--census") args.census = true;
    else if (arg.startsWith("--pub=")) args.pub = arg.slice("--pub=".length);
    else if (arg.startsWith("--limit-per-pub=")) {
      const n = Number(arg.slice("--limit-per-pub=".length));
      if (Number.isFinite(n) && n > 0) args.limitPerPub = Math.floor(n);
    }
  }
  return args;
}

function ensureTopicsForPost(post: CandidatePost): string[] {
  const pub = PUBLICATION_BY_SLUG.get(post.publicationSlug);
  const topics = assignTopics({
    title: post.title,
    excerpt: post.excerpt,
    categories: post.categories,
    defaultTopics: pub?.defaultTopics ?? [],
  }).filter((slug) => TOPIC_BY_SLUG.has(slug));
  if (topics.length === 0) {
    for (const slug of pub?.defaultTopics ?? []) {
      if (TOPIC_BY_SLUG.has(slug) && !topics.includes(slug)) topics.push(slug);
      if (topics.length >= 2) break;
    }
  }
  return topics.slice(0, 3);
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

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const db = getDb();
  syncCatalog(db);

  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8")) as SnapshotFile;
  const known = new Set<string>();
  for (const row of db.prepare("SELECT canonical_url FROM posts").all() as Array<{ canonical_url: string }>) {
    known.add(row.canonical_url);
  }
  for (const post of snapshot.posts) known.add(post.canonicalUrl);

  const pageLimiter = new Limiter(8, 30);
  // Uber's edge and Medium both 429 sustained article bursts; pace their
  // fetches sequentially at ~3.5s spacing. Substack-hosted blogs throttle
  // similarly; pace them sequentially at ~1.8s spacing.
  const slowLimiter = new Limiter(1, 3500);
  const substackLimiter = new Limiter(1, 1800);
  const SUBSTACK_SLUGS = new Set([
    "astral-codex-ten",
    "exponential-view",
    "the-zvi",
    "bilal-chughtai",
    "nathan-lambert",
    "chinai",
    "import-ai",
    "ethan-mollick",
  ]);
  const algoliaLimiter = new Limiter(5, 50);

  const pubs = PUBLICATION_SEEDS.filter((pub) => !args.pub || pub.slug === args.pub);
  if (args.pub && pubs.length === 0) {
    console.error(`[backfill-archive] unknown publication slug: ${args.pub}`);
    process.exitCode = 1;
    closeDb();
    return;
  }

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
  const slugOwners = new Map<string, string>(
    (db.prepare("SELECT slug, url_hash FROM posts").all() as Array<{ slug: string; url_hash: string }>).map(
      (row) => [row.slug, row.url_hash],
    ),
  );

  const insertPost = db.prepare(`
    INSERT INTO posts (
      publication_id, slug, title, excerpt, author, source_url, canonical_url, url_hash,
      image_url, published_at, reading_minutes, word_count,
      hn_points, hn_comments, hn_story_id, hn_story_url, hn_submitted_at, score, hn_checked_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(url_hash) DO UPDATE SET
      publication_id = excluded.publication_id, slug = excluded.slug, title = excluded.title,
      excerpt = excluded.excerpt, author = excluded.author, source_url = excluded.source_url,
      canonical_url = excluded.canonical_url, image_url = excluded.image_url,
      published_at = excluded.published_at, reading_minutes = excluded.reading_minutes,
      word_count = excluded.word_count, hn_points = excluded.hn_points,
      hn_comments = excluded.hn_comments, hn_story_id = excluded.hn_story_id,
      hn_story_url = excluded.hn_story_url, hn_submitted_at = excluded.hn_submitted_at,
      score = excluded.score, hn_checked_at = excluded.hn_checked_at
  `);
  const getPostId = db.prepare("SELECT id FROM posts WHERE url_hash = ?");
  const deletePostTopics = db.prepare("DELETE FROM post_topics WHERE post_id = ?");
  const insertPostTopic = db.prepare("INSERT OR IGNORE INTO post_topics (post_id, topic_id) VALUES (?, ?)");

  const hnCheckedAtIso = new Date().toISOString();

  const persistPosts = db.transaction((posts: SnapshotPost[]) => {
    let inserted = 0;
    for (const post of posts) {
      const publicationId = pubIdBySlug.get(post.publicationSlug);
      if (!publicationId) continue;
      const canonical = normalizeCanonicalUrl(post.canonicalUrl) ?? post.canonicalUrl;
      const urlHash = sha1Hex(canonical);
      let slug = buildPostSlug(post.title, canonical);
      const owner = slugOwners.get(slug);
      if (owner && owner !== urlHash) {
        const base = slugifyTitle(post.title).slice(0, 68).replace(/-+$/g, "") || "post";
        slug = `${base}-${urlHash.slice(0, 12)}`;
        if (slugOwners.has(slug) && slugOwners.get(slug) !== urlHash) {
          slug = `${slugifyTitle(post.title).slice(0, 56).replace(/-+$/g, "") || "post"}-${urlHash}`;
        }
      }
      slugOwners.set(slug, urlHash);
      insertPost.run(
        publicationId, slug, post.title, post.excerpt, post.author, post.sourceUrl, canonical, urlHash,
        post.imageUrl, post.publishedAt, post.readingMinutes, post.wordCount,
        post.hnPoints, post.hnComments, post.hnStoryId, post.hnStoryUrl, post.hnSubmittedAt, post.score,
        hnCheckedAtIso,
      );
      inserted += 1;
      const row = getPostId.get(urlHash) as { id: number } | undefined;
      if (!row) continue;
      deletePostTopics.run(row.id);
      for (const topicSlug of post.topics) {
        const topicId = topicIdBySlug.get(topicSlug);
        if (topicId) insertPostTopic.run(row.id, topicId);
      }
    }
    return inserted;
  });

  const writeSnapshot = () => {
    snapshot.generatedAt = new Date().toISOString();
    snapshot.posts.sort(
      (a, b) =>
        a.publicationSlug.localeCompare(b.publicationSlug) ||
        Date.parse(b.publishedAt) - Date.parse(a.publishedAt) ||
        a.canonicalUrl.localeCompare(b.canonicalUrl),
    );
    fs.writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  };

  let totalAdded = 0;
  let totalHnMatched = 0;
  let grandCandidates = 0;
  let grandNew = 0;

  for (const pub of pubs) {
    // Uber's sitemap index is thousands of SEO geo sitemaps with no usable
    // blog subset; enumerating it only burns the fetch budget (and the
    // publisher rate limit) before the listing enumeration below.
    const enumeration =
      pub.adapter === "uber"
        ? { candidates: [] as SitemapCandidate[], filesFetched: 0, warnings: [] as string[] }
        : await enumerateSitemapCandidates(pub, pageLimiter);
    for (const warning of enumeration.warnings) console.warn(`[backfill-archive] ${warning}`);

    // Publications without a usable sitemap (Uber, Slack, LinkedIn, …)
    // fall back to exhaustively enumerating HN submissions for their
    // domains. Coverage is then limited to posts discussed on HN.
    // Uber is the exception: its paginated engineering listing enumerates
    // the full archive precisely, so prefer it over the HN fallback.
    let source = "sitemap";
    if (enumeration.candidates.length === 0 && pub.adapter === "uber") {
      const listing = await enumerateUberListing(pageLimiter);
      if (listing.length > 0) {
        source = "uber-listing";
        enumeration.candidates = listing;
        console.log(
          `[backfill-archive] ${pub.slug}: enumerating ${listing.length} posts from the engineering listing`,
        );
      }
    }
    if (enumeration.candidates.length === 0 && pub.slug === "aws-architecture") {
      const listing = await enumerateAwsListing(pageLimiter);
      if (listing.length > 0) {
        source = "aws-listing";
        enumeration.candidates = listing;
        console.log(
          `[backfill-archive] ${pub.slug}: enumerating ${listing.length} posts from the paginated listing`,
        );
      }
    }
    // Merge exhaustive HN enumeration with the sitemap/listing candidates:
    // sitemaps miss older archives after platform migrations (e.g. Airbnb's
    // pre-2023 Medium posts), while HN only covers discussed posts. Dedupe
    // by canonical URL, preferring the sitemap/listing entry (real lastmod).
    // Skipped for Uber, whose listing is the complete engineering archive
    // and whose HN rule also matches non-engineering blog posts.
    if (pub.adapter !== "uber") {
      const hadSitemapCandidates = enumeration.candidates.length > 0;
      const hnCandidates = await enumerateHnCandidates(pub, algoliaLimiter);
      if (hnCandidates.length > 0) {
        const byCanonical = new Map(
          enumeration.candidates.map((c) => [stripIndexHtmlSuffix(c.canonicalUrl), c]),
        );
        let merged = 0;
        for (const c of hnCandidates) {
          const key = stripIndexHtmlSuffix(c.canonicalUrl);
          if (byCanonical.has(key)) continue;
          byCanonical.set(key, { canonicalUrl: c.canonicalUrl, lastmod: c.lastmod });
          merged += 1;
        }
        enumeration.candidates = Array.from(byCanonical.values());
        source = hadSitemapCandidates ? "sitemap+hn" : "hn";
        console.log(
          `[backfill-archive] ${pub.slug}: ${hadSitemapCandidates ? "merged" : "enumerating"} ${merged} HN posts (${source})`,
        );
      }
    }

    // Variant-aware freshness: a candidate whose /index.html-stripped key
    // is already indexed (in either variant) is not new.
    const knownKeys = new Set([...known].map((canonical) => stripIndexHtmlSuffix(canonical)));
    const fresh = enumeration.candidates.filter(
      (c) => !known.has(c.canonicalUrl) && !knownKeys.has(stripIndexHtmlSuffix(c.canonicalUrl)),
    );
    grandCandidates += enumeration.candidates.length;
    grandNew += fresh.length;

    if (args.census) {
      console.log(
        `[census] ${pub.slug.padEnd(28)} source=${source} sitemaps=${enumeration.filesFetched} candidates=${enumeration.candidates.length} new=${fresh.length}`,
      );
      continue;
    }

    const targets = args.limitPerPub ? fresh.slice(0, args.limitPerPub) : fresh;
    if (targets.length === 0) {
      console.log(`[backfill-archive] ${pub.slug}: nothing new (source=${source} candidates=${enumeration.candidates.length})`);
      continue;
    }

    const rule = ruleForPublication(pub);
    const stats = { added: 0, noDate: 0, noExcerpt: 0, nonArticle: 0, failedFetch: 0 };
    const collected: CandidatePost[] = [];

    // Uber's edge rate-limits sustained bursts (HTTP 429 after a handful of
    // requests, even at concurrency 2); fetch sequentially there at a wider
    // spacing, which is the pace the listing enumeration itself passed at.
    // Medium-backed and Stripe targets also throttle at full concurrency.
    const isSlow =
      pub.adapter === "uber" || pub.slug === "netflix-techblog" || SUBSTACK_SLUGS.has(pub.slug);
    const concurrency = isSlow ? 1 : pub.slug === "stripe-engineering" ? 3 : 8;
    const fetchLimiter = SUBSTACK_SLUGS.has(pub.slug)
      ? substackLimiter
      : pub.adapter === "uber" || pub.slug === "netflix-techblog"
        ? slowLimiter
        : pageLimiter;
    const results = await mapLimit(targets, concurrency, async (candidate: SitemapCandidate) => {
      try {
        let res;
        try {
          res = await fetchLimiter.run(() =>
            fetchText(candidate.canonicalUrl, { timeoutMs: 20_000, retries: 3 }),
          );
        } catch (error) {
          // Some apex hosts do not resolve in this environment while their
          // www host does (oneusefulthing.org); retry once via www. The
          // stored canonical stays unchanged.
          const alt = candidate.canonicalUrl.replace(
            /^https:\/\/([^/]+)/,
            (whole, host: string) => (host.startsWith("www.") ? whole : `https://www.${host}`),
          );
          if (alt === candidate.canonicalUrl) throw error;
          res = await fetchLimiter.run(() => fetchText(alt, { timeoutMs: 20_000, retries: 3 }));
        }
        let page = extractPageData(res.text, res.finalUrl || candidate.canonicalUrl);
        // Follow meta-refresh stubs (e.g. githubengineering.com) to the article.
        for (let hop = 0; hop < 2; hop += 1) {
          const target = extractMetaRefreshUrl(res.text, res.finalUrl || candidate.canonicalUrl);
          if (!target || target === (res.finalUrl || candidate.canonicalUrl)) break;
          res = await fetchLimiter.run(() =>
            fetchText(target, { timeoutMs: 20_000, retries: 3 }),
          );
          page = extractPageData(res.text, res.finalUrl || target);
        }
        if (isRedirectToDifferentPage(candidate.canonicalUrl, res.finalUrl || candidate.canonicalUrl, rule)) {
          return { post: null, skip: "nonArticle" as const };
        }
        if (!page.title || page.title.length < 4 || GENERIC_PAGE_TITLE_RE.test(page.title)) {
          return { post: null, skip: "nonArticle" as const };
        }
        const publishedAt = page.publishedAt ?? extractDateFromUrl(candidate.canonicalUrl) ?? candidate.lastmod;
        if (!publishedAt) return { post: null, skip: "noDate" as const };
        if (!page.excerpt) return { post: null, skip: "noExcerpt" as const };
        const post = buildCandidatePost({
          publicationSlug: pub.slug,
          title: page.title,
          link: candidate.canonicalUrl,
          descriptionText: page.excerpt,
          author: page.author,
          categories: [],
          publishedAt,
          imageUrl: page.imageUrl,
          origin: "historical",
          wordCount: page.wordCount,
          readingMinutes: page.readingMinutes,
        });
        return { post, skip: null };
      } catch {
        return { post: null, skip: "failedFetch" as const };
      }
    });

    for (const { post, skip } of results) {
      if (skip) {
        stats[skip] += 1;
        continue;
      }
      if (post) collected.push(post);
    }

    if (collected.length > 0) {
      const hn = await enrichPostsWithHn(collected, algoliaLimiter);
      totalHnMatched += hn.matched;
      for (const err of hn.errors.slice(0, 5)) console.warn(`[backfill-archive] ${err}`);
      for (const post of collected) post.topics = ensureTopicsForPost(post);
      const snapshotPosts = collected.map(toSnapshotPost);
      persistPosts(snapshotPosts);
      for (const post of snapshotPosts) {
        snapshot.posts.push(post);
        known.add(post.canonicalUrl);
      }
      stats.added = snapshotPosts.length;
      totalAdded += snapshotPosts.length;
      writeSnapshot();
    }

    console.log(
      `[backfill-archive] ${pub.slug} (source=${source}): candidates=${enumeration.candidates.length} new=${fresh.length} added=${stats.added} ` +
        `(noDate=${stats.noDate} noExcerpt=${stats.noExcerpt} nonArticle=${stats.nonArticle} failedFetch=${stats.failedFetch})`,
    );
  }

  if (args.census) {
    console.log(`[census] TOTAL candidates=${grandCandidates} new=${grandNew} alreadyKnown=${known.size}`);
  } else {
    console.log(`[backfill-archive] done: added ${totalAdded} posts (HN matched ${totalHnMatched})`);
    console.log(`[backfill-archive] snapshot now has ${snapshot.posts.length} posts`);
  }

  db.pragma("wal_checkpoint(TRUNCATE)");
  closeDb();
}

main().catch((error) => {
  console.error("[backfill-archive] Fatal error:", error);
  process.exitCode = 1;
});

import fs from "node:fs";
import path from "node:path";
import { COMPANY_SEEDS, PUBLICATION_BY_SLUG, PUBLICATION_SEEDS, TOPIC_BY_SLUG, TOPIC_SEEDS } from "../src/lib/catalog";
import { closeDb, getDb, getDbPath } from "../src/lib/db";
import { syncCatalog } from "../src/lib/ingest/catalog-db";
import { buildPostSlug, normalizeCanonicalUrl, parseDateToIso, sha1Hex, slugifyTitle } from "../src/lib/ingest/text";
import type { SnapshotFile, SnapshotPost } from "../src/lib/ingest/types";
import { getDemoSessionTokenHash } from "../src/lib/auth";
import { hashPassword } from "../src/lib/password";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "posts-snapshot.json");
const DEMO_EMAIL = "demo@techstack.dev";
const DEMO_NAME = "Maya Chen";
const DEMO_PASSWORD = "demo1234";
const DEMO_AVATAR_COLOR = "#D9582B";

const FOLLOW_SLUGS = [
  "uber-engineering",
  "netflix-techblog",
  "meta-engineering",
  "stripe-engineering",
  "airbnb-tech",
  "spotify-engineering",
  "cloudflare-blog",
];

function parseOptionalPositiveInt(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num);
}

function safeTopics(rawTopics: unknown, publicationSlug: string): string[] {
  const list: string[] = [];
  if (Array.isArray(rawTopics)) {
    for (const item of rawTopics) {
      if (typeof item !== "string") continue;
      if (!TOPIC_BY_SLUG.has(item) || list.includes(item)) continue;
      list.push(item);
      if (list.length >= 3) break;
    }
  }
  if (list.length === 0) {
    const pub = PUBLICATION_BY_SLUG.get(publicationSlug);
    for (const slug of pub?.defaultTopics ?? []) {
      if (TOPIC_BY_SLUG.has(slug) && !list.includes(slug)) list.push(slug);
      if (list.length >= 2) break;
    }
  }
  if (list.length === 0) list.push("culture");
  return list.slice(0, 3);
}

function main(): void {
  const snapshotPath = process.env.TECHSTACK_SNAPSHOT_PATH || SNAPSHOT_PATH;
  if (!fs.existsSync(snapshotPath)) {
    console.error(`[seed] Snapshot not found at ${snapshotPath}. Run "npm run ingest" first.`);
    process.exit(1);
  }
  let snapshot: SnapshotFile;
  try {
    snapshot = JSON.parse(fs.readFileSync(snapshotPath, "utf8")) as SnapshotFile;
  } catch (error) {
    console.error(`[seed] Failed to parse snapshot ${snapshotPath}: ${(error as Error).message}`);
    process.exit(1);
  }
  if (!snapshot || !Array.isArray(snapshot.posts)) {
    console.error("[seed] Snapshot has no posts array");
    process.exit(1);
  }

  // 1. Remove existing database files before opening.
  const dbPath = getDbPath();
  for (const file of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`, `${dbPath}-journal`]) {
    fs.rmSync(file, { force: true });
  }
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = getDb();
  syncCatalog(db);
  const seededAt = new Date().toISOString();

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

  const insertPost = db.prepare(`
    INSERT INTO posts (
      publication_id, slug, title, excerpt, author, source_url, canonical_url, url_hash,
      image_url, published_at, reading_minutes, word_count,
      hn_points, hn_comments, hn_story_id, hn_story_url, hn_submitted_at, score
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertPostTopic = db.prepare("INSERT OR IGNORE INTO post_topics (post_id, topic_id) VALUES (?, ?)");

  const skipped: string[] = [];
  const seenUrlHashes = new Set<string>();
  const seenSlugs = new Set<string>();
  const postCountByPub = new Map<string, number>();
  let insertedPosts = 0;

  const insertAll = db.transaction(() => {
    for (const raw of snapshot.posts as SnapshotPost[]) {
      if (!raw || typeof raw !== "object") continue;
      const publicationSlug = typeof raw.publicationSlug === "string" ? raw.publicationSlug : "";
      const publicationId = pubIdBySlug.get(publicationSlug);
      if (!publicationId) {
        skipped.push(`unknown publicationSlug "${publicationSlug}"`);
        continue;
      }
      const title = typeof raw.title === "string" ? raw.title.trim() : "";
      const canonicalUrl = normalizeCanonicalUrl(raw.canonicalUrl || raw.sourceUrl);
      if (!title || !canonicalUrl) {
        skipped.push(`missing title/canonicalUrl for "${title || publicationSlug}"`);
        continue;
      }
      const publishedAt = parseDateToIso(raw.publishedAt);
      if (!publishedAt) {
        skipped.push(`invalid publishedAt for "${title}"`);
        continue;
      }
      const urlHash = sha1Hex(canonicalUrl);
      if (seenUrlHashes.has(urlHash)) {
        skipped.push(`duplicate url_hash for "${title}"`);
        continue;
      }
      let slug = buildPostSlug(title, canonicalUrl);
      if (seenSlugs.has(slug)) {
        const base = slugifyTitle(title).slice(0, 68).replace(/-+$/g, "") || "post";
        slug = `${base}-${urlHash.slice(0, 12)}`;
        if (seenSlugs.has(slug)) slug = `${slugifyTitle(title).slice(0, 56).replace(/-+$/g, "") || "post"}-${urlHash}`;
      }
      seenUrlHashes.add(urlHash);
      seenSlugs.add(slug);

      const sourceUrl =
        typeof raw.sourceUrl === "string" && /^https?:\/\//i.test(raw.sourceUrl.trim())
          ? raw.sourceUrl.trim()
          : canonicalUrl;
      const excerpt = typeof raw.excerpt === "string" ? raw.excerpt.trim() : "";
      const author = typeof raw.author === "string" && raw.author.trim() ? raw.author.trim() : null;
      const imageUrl =
        typeof raw.imageUrl === "string" && /^https?:\/\//i.test(raw.imageUrl.trim()) ? raw.imageUrl.trim() : null;
      const hnPoints = Math.max(0, Math.round(Number(raw.hnPoints) || 0));
      const hnComments = Math.max(0, Math.round(Number(raw.hnComments) || 0));
      const hnStoryId = typeof raw.hnStoryId === "string" && raw.hnStoryId ? raw.hnStoryId : null;
      const hnStoryUrl = typeof raw.hnStoryUrl === "string" && raw.hnStoryUrl ? raw.hnStoryUrl : null;
      const hnSubmittedAt = raw.hnSubmittedAt ? parseDateToIso(raw.hnSubmittedAt) : null;
      const score = hnPoints + 2 * hnComments;

      const result = insertPost.run(
        publicationId,
        slug,
        title,
        excerpt,
        author,
        sourceUrl,
        canonicalUrl,
        urlHash,
        imageUrl,
        publishedAt,
        parseOptionalPositiveInt(raw.readingMinutes),
        parseOptionalPositiveInt(raw.wordCount),
        hnPoints,
        hnComments,
        hnStoryId,
        hnStoryUrl,
        hnSubmittedAt,
        score,
      );
      const postId = Number(result.lastInsertRowid);
      const topics = safeTopics(raw.topics, publicationSlug);
      for (const topicSlug of topics) {
        const topicId = topicIdBySlug.get(topicSlug);
        if (topicId) insertPostTopic.run(postId, topicId);
      }
      insertedPosts += 1;
      postCountByPub.set(publicationSlug, (postCountByPub.get(publicationSlug) ?? 0) + 1);
    }

    const markFetched = db.prepare(
      "UPDATE publications SET last_fetched_at = ?, last_success_at = ?, last_error = NULL WHERE slug = ?",
    );
    for (const [slug, count] of postCountByPub) {
      if (count > 0) markFetched.run(seededAt, seededAt, slug);
    }
  });
  insertAll();

  // 2. Demo account
  const insertUser = db.prepare(
    "INSERT OR IGNORE INTO users (email, name, password_hash, avatar_color) VALUES (?, ?, ?, ?)",
  );
  insertUser.run(DEMO_EMAIL, DEMO_NAME, hashPassword(DEMO_PASSWORD), DEMO_AVATAR_COLOR);
  const user = db.prepare("SELECT id, email, name FROM users WHERE email = ?").get(DEMO_EMAIL) as
    | { id: number; email: string; name: string }
    | undefined;
  if (!user) throw new Error("Failed to create demo user");

  // Seeded demo session (fixed token, see src/lib/auth.ts) so one-click
  // demo login works on any fresh copy of this database, including
  // ephemeral serverless instances.
  const demoSessionExpiry = new Date(Date.now() + 10 * 365 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("INSERT OR IGNORE INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    getDemoSessionTokenHash(),
    user.id,
    demoSessionExpiry,
  );

  // 3. Follows (~7 strong publications)
  const insertFollow = db.prepare("INSERT OR IGNORE INTO follows (user_id, publication_id) VALUES (?, ?)");
  let followsCreated = 0;
  for (const slug of FOLLOW_SLUGS) {
    const publicationId = pubIdBySlug.get(slug);
    if (!publicationId) continue;
    const info = insertFollow.run(user.id, publicationId);
    followsCreated += info.changes;
  }

  // 4. Favorites: 5 varied posts chosen by SQL (popular, distinct publications and primary topics)
  const favoriteCandidates = db
    .prepare(
      `SELECT p.id, p.publication_id, p.title, p.score, p.published_at,
              (SELECT t.slug FROM post_topics pt JOIN topics t ON t.id = pt.topic_id
               WHERE pt.post_id = p.id ORDER BY t.id LIMIT 1) AS primary_topic
       FROM posts p
       ORDER BY p.score DESC, p.published_at DESC, p.id ASC
       LIMIT 150`,
    )
    .all() as Array<{
    id: number;
    publication_id: number;
    title: string;
    score: number;
    published_at: string;
    primary_topic: string | null;
  }>;

  const chosenFavorites: typeof favoriteCandidates = [];
  const usedPubs = new Set<number>();
  const usedTopics = new Set<string | null>();
  for (const row of favoriteCandidates) {
    if (chosenFavorites.length >= 5) break;
    if (usedPubs.has(row.publication_id)) continue;
    if (row.primary_topic && usedTopics.has(row.primary_topic)) continue;
    chosenFavorites.push(row);
    usedPubs.add(row.publication_id);
    if (row.primary_topic) usedTopics.add(row.primary_topic);
  }
  if (chosenFavorites.length < 5) {
    const chosenIds = new Set(chosenFavorites.map((r) => r.id));
    for (const row of favoriteCandidates) {
      if (chosenFavorites.length >= 5) break;
      if (chosenIds.has(row.id)) continue;
      if (usedPubs.has(row.publication_id)) continue;
      chosenFavorites.push(row);
      chosenIds.add(row.id);
      usedPubs.add(row.publication_id);
    }
  }
  if (chosenFavorites.length < 5) {
    const chosenIds = new Set(chosenFavorites.map((r) => r.id));
    for (const row of favoriteCandidates) {
      if (chosenFavorites.length >= 5) break;
      if (chosenIds.has(row.id)) continue;
      chosenFavorites.push(row);
      chosenIds.add(row.id);
    }
  }
  const insertFavorite = db.prepare("INSERT OR IGNORE INTO favorites (user_id, post_id) VALUES (?, ?)");
  let favoritesCreated = 0;
  for (const row of chosenFavorites) {
    const info = insertFavorite.run(user.id, row.id);
    favoritesCreated += info.changes;
  }

  // --- Summary ----------------------------------------------------------
  const scalar = (sql: string): number => {
    const row = db.prepare(sql).get() as { count: number } | undefined;
    return row?.count ?? 0;
  };
  const companies = scalar("SELECT COUNT(*) AS count FROM companies");
  const publications = scalar("SELECT COUNT(*) AS count FROM publications");
  const topics = scalar("SELECT COUNT(*) AS count FROM topics");
  const publicationsWithPosts = scalar(
    "SELECT COUNT(DISTINCT publication_id) AS count FROM posts",
  );
  const discussed = scalar("SELECT COUNT(*) AS count FROM posts WHERE hn_points + hn_comments > 0");
  const postTopicLinks = scalar("SELECT COUNT(*) AS count FROM post_topics");
  const topScore = (db.prepare("SELECT MAX(score) AS score FROM posts").get() as { score: number | null }).score ?? 0;

  console.log("\n=== Seed summary ===");
  console.log(`Database: ${dbPath}`);
  console.log(`Snapshot: ${snapshotPath} (generated ${snapshot.generatedAt ?? "unknown"})`);
  console.log(`Catalog: ${companies} companies (seed ${COMPANY_SEEDS.length}), ${publications} publications (seed ${PUBLICATION_SEEDS.length}), ${topics} topics (seed ${TOPIC_SEEDS.length})`);
  console.log(`Posts: ${insertedPosts} inserted, ${publicationsWithPosts} publications with posts`);
  console.log(`HN-discussed posts: ${discussed}; top score: ${topScore}`);
  console.log(`Post-topic links: ${postTopicLinks}`);
  if (skipped.length > 0) {
    console.log(`Skipped snapshot rows: ${skipped.length}`);
    for (const reason of skipped.slice(0, 10)) console.log(`  - ${reason}`);
  }
  console.log(`\nDemo account: ${DEMO_EMAIL} / ${DEMO_PASSWORD} (${DEMO_NAME}, avatar ${DEMO_AVATAR_COLOR})`);
  console.log(`Demo follows: ${followsCreated} publications`);
  console.log(`Demo favorites: ${favoritesCreated} posts`);
  for (const row of chosenFavorites) {
    console.log(`  * ${row.title} (score ${row.score.toFixed(0)})`);
  }
  console.log("\nRe-run: npm run db:reset");

  db.pragma("wal_checkpoint(TRUNCATE)");
  closeDb();
}

try {
  main();
} catch (error) {
  console.error("[seed] Fatal error:", error);
  try {
    closeDb();
  } catch {
    // ignore
  }
  process.exitCode = 1;
}

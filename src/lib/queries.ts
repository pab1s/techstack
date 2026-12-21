import { TOPIC_SEEDS } from "./catalog";
import { getDb } from "./db";
import { getFaviconFallbackForPublication, getFaviconUrl } from "./favicon";
import type {
  Company,
  FeedFilters,
  FeedResult,
  FeedScope,
  FeedSort,
  PopularWindow,
  PostCardData,
  PostDetailData,
  PostTopic,
  Publication,
  PublicationDirectoryItem,
  PublicationRef,
  RisingPublication,
  SiteStats,
  Topic,
} from "./types";

type Db = ReturnType<typeof getDb>;

const TOPIC_SEED_ORDER = new Map(TOPIC_SEEDS.map((topic, index) => [topic.slug, index]));

type PostRow = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  author: string | null;
  source_url: string;
  canonical_url: string;
  image_url: string | null;
  published_at: string;
  reading_minutes: number | null;
  word_count: number | null;
  hn_points: number;
  hn_comments: number;
  hn_story_id: string | null;
  hn_story_url: string | null;
  hn_submitted_at: string | null;
  score: number;
  publication_id: number;
  pub_slug: string;
  pub_name: string;
  pub_logo_text: string;
  pub_accent: string;
  pub_tagline: string;
  pub_description: string;
  pub_homepage_url: string;
  company_name: string;
  company_slug: string;
};

type PublicationRow = {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  homepage_url: string;
  logo_text: string;
  accent: string;
  kind: string;
  company_id: number;
  company_slug: string;
  company_name: string;
  company_website: string;
  company_description: string;
  company_accent: string;
  post_count: number;
  follower_count: number;
  latest_post_at: string | null;
  is_following: number;
};

const POST_SELECT = `
  SELECT
    p.id, p.slug, p.title, p.excerpt, p.author, p.source_url, p.canonical_url,
    p.image_url, p.published_at, p.reading_minutes, p.word_count,
    p.hn_points, p.hn_comments, p.hn_story_id, p.hn_story_url, p.hn_submitted_at, p.score,
    pub.id AS publication_id, pub.slug AS pub_slug, pub.name AS pub_name,
    pub.logo_text AS pub_logo_text, pub.accent AS pub_accent, pub.tagline AS pub_tagline,
    pub.description AS pub_description, pub.homepage_url AS pub_homepage_url,
    c.name AS company_name, c.slug AS company_slug
  FROM posts p
  JOIN publications pub ON pub.id = p.publication_id
  JOIN companies c ON c.id = pub.company_id
`;

const PUBLICATION_SELECT = `
  SELECT
    pub.id, pub.slug, pub.name, pub.tagline, pub.description, pub.homepage_url,
    pub.logo_text, pub.accent, pub.kind,
    c.id AS company_id, c.slug AS company_slug, c.name AS company_name,
    c.website_url AS company_website, c.description AS company_description,
    c.accent AS company_accent,
    (SELECT COUNT(*) FROM posts p WHERE p.publication_id = pub.id) AS post_count,
    (SELECT COUNT(*) FROM follows f WHERE f.publication_id = pub.id) AS follower_count,
    (SELECT MAX(p.published_at) FROM posts p WHERE p.publication_id = pub.id) AS latest_post_at,
    EXISTS(
      SELECT 1 FROM follows f WHERE f.publication_id = pub.id AND f.user_id = ?
    ) AS is_following
  FROM publications pub
  JOIN companies c ON c.id = pub.company_id
`;

function clampInt(value: number | undefined, fallback: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(value as number)));
}

function rowToPublicationRef(row: PostRow): PublicationRef {
  return {
    id: row.publication_id,
    slug: row.pub_slug,
    name: row.pub_name,
    logoText: row.pub_logo_text,
    accent: row.pub_accent,
    companyName: row.company_name,
    companySlug: row.company_slug,
    faviconUrl: getFaviconUrl(row.pub_slug, row.pub_homepage_url),
    faviconFallbackUrl: getFaviconFallbackForPublication(row.pub_slug, row.pub_homepage_url),
  };
}

function getTopicsForPosts(db: Db, postIds: number[]): Map<number, PostTopic[]> {
  const map = new Map<number, PostTopic[]>();
  if (postIds.length === 0) return map;
  const placeholders = postIds.map(() => "?").join(",");
  const rows = db
    .prepare(
      `SELECT pt.post_id, t.slug, t.name, t.accent
       FROM post_topics pt JOIN topics t ON t.id = pt.topic_id
       WHERE pt.post_id IN (${placeholders})
       ORDER BY t.id ASC`,
    )
    .all(...postIds) as Array<{ post_id: number; slug: string; name: string; accent: string }>;
  for (const row of rows) {
    const list = map.get(row.post_id) ?? [];
    list.push({ slug: row.slug, name: row.name, accent: row.accent });
    map.set(row.post_id, list);
  }
  // Research first, then seed order (topic ids reflect insertion history,
  // which would otherwise bury research last on every card).
  for (const list of map.values()) {
    list.sort(
      (a, b) =>
        (a.slug === "research" ? 0 : 1) - (b.slug === "research" ? 0 : 1) ||
        (TOPIC_SEED_ORDER.get(a.slug) ?? 99) - (TOPIC_SEED_ORDER.get(b.slug) ?? 99),
    );
  }
  return map;
}

function getViewerSets(
  db: Db,
  viewerId: number | null | undefined,
): { favorites: Set<number>; follows: Set<number> } {
  if (!viewerId) return { favorites: new Set(), follows: new Set() };
  const favoriteRows = db
    .prepare("SELECT post_id FROM favorites WHERE user_id = ?")
    .all(viewerId) as Array<{ post_id: number }>;
  const followRows = db
    .prepare("SELECT publication_id FROM follows WHERE user_id = ?")
    .all(viewerId) as Array<{ publication_id: number }>;
  return {
    favorites: new Set(favoriteRows.map((row) => row.post_id)),
    follows: new Set(followRows.map((row) => row.publication_id)),
  };
}

function mapPosts(db: Db, rows: PostRow[], viewerId: number | null | undefined): PostCardData[] {
  const topics = getTopicsForPosts(
    db,
    rows.map((row) => row.id),
  );
  const { favorites, follows } = getViewerSets(db, viewerId);
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    author: row.author,
    sourceUrl: row.source_url,
    canonicalUrl: row.canonical_url,
    imageUrl: row.image_url,
    publishedAt: row.published_at,
    readingMinutes: row.reading_minutes,
    hnPoints: row.hn_points,
    hnComments: row.hn_comments,
    hnStoryUrl: row.hn_story_url,
    score: row.score,
    publication: rowToPublicationRef(row),
    topics: topics.get(row.id) ?? [],
    isFavorited: favorites.has(row.id),
    isFollowingPublication: follows.has(row.publication_id),
  }));
}

function escapeLike(input: string): string {
  return input.replace(/[\\%_]/g, (match) => `\\${match}`);
}

function buildSearchClause(q: string): { clause: string; params: string[] } {
  const tokens = q
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
  if (tokens.length === 0) return { clause: "", params: [] };
  const parts: string[] = [];
  const params: string[] = [];
  for (const token of tokens) {
    const like = `%${escapeLike(token)}%`;
    parts.push(`(
      p.title LIKE ? ESCAPE '\\'
      OR p.excerpt LIKE ? ESCAPE '\\'
      OR COALESCE(p.author, '') LIKE ? ESCAPE '\\'
      OR pub.name LIKE ? ESCAPE '\\'
      OR c.name LIKE ? ESCAPE '\\'
      OR EXISTS (
        SELECT 1 FROM post_topics spt JOIN topics st ON st.id = spt.topic_id
        WHERE spt.post_id = p.id AND st.name LIKE ? ESCAPE '\\'
      )
    )`);
    params.push(like, like, like, like, like, like);
  }
  return { clause: parts.join(" AND "), params };
}

const WINDOW_DAYS: Record<PopularWindow, number | null> = {
  today: 1,
  week: 7,
  month: 31,
  year: 366,
  all: null,
};

function windowStart(window: PopularWindow): string | null {
  const days = WINDOW_DAYS[window];
  if (!days) return null;
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function diversify(posts: PostCardData[], maxPerPublication: number): PostCardData[] {
  const primary: PostCardData[] = [];
  const overflow: PostCardData[] = [];
  const counts = new Map<number, number>();
  for (const post of posts) {
    const count = counts.get(post.publication.id) ?? 0;
    if (count < maxPerPublication) {
      primary.push(post);
      counts.set(post.publication.id, count + 1);
    } else {
      overflow.push(post);
    }
  }
  return [...primary, ...overflow];
}

type BuiltWhere = { where: string[]; params: Array<string | number> };

function buildWhere(filters: FeedFilters, scope: FeedScope): BuiltWhere {
  const where: string[] = ["1 = 1"];
  const params: Array<string | number> = [];

  if (scope.kind === "topic") {
    where.push(
      "p.id IN (SELECT pt.post_id FROM post_topics pt JOIN topics t ON t.id = pt.topic_id WHERE t.slug = ?)",
    );
    params.push(scope.slug);
  } else if (scope.kind === "publication") {
    where.push("pub.slug = ?");
    params.push(scope.slug);
  } else if (scope.kind === "company") {
    where.push("c.slug = ?");
    params.push(scope.slug);
  }

  if (filters.topic) {
    where.push(
      "p.id IN (SELECT pt.post_id FROM post_topics pt JOIN topics t ON t.id = pt.topic_id WHERE t.slug = ?)",
    );
    params.push(filters.topic);
  }
  if (filters.publication) {
    where.push("pub.slug = ?");
    params.push(filters.publication);
  }
  if (filters.company) {
    where.push("c.slug = ?");
    params.push(filters.company);
  }
  if (filters.q && filters.q.trim()) {
    const search = buildSearchClause(filters.q);
    if (search.clause) {
      where.push(`(${search.clause})`);
      params.push(...search.params);
    }
  }
  return { where, params };
}

function emptyFeed(page: number): FeedResult {
  return { posts: [], total: 0, page, hasMore: false };
}

export function getFeed(
  filters: FeedFilters,
  viewerId: number | null | undefined,
  scope: FeedScope = { kind: "all" },
): FeedResult {
  const db = getDb();
  let sort: FeedSort = filters.sort ?? "latest";
  const page = clampInt(filters.page, 1, 1, 10000);
  const limit = clampInt(filters.limit, 12, 1, 48);

  if (sort === "following" || sort === "favorites") {
    if (!viewerId) return emptyFeed(page);
  }
  if (sort === "foryou") {
    if (viewerId) return getForYouFeed(filters, viewerId, scope);
    sort = "latest";
  }

  const { where, params } = buildWhere(filters, scope);
  let join = "";
  let joinParams: Array<string | number> = [];
  let orderBy = "p.published_at DESC, p.id DESC";

  if (sort === "following") {
    where.push("p.publication_id IN (SELECT publication_id FROM follows WHERE user_id = ?)");
    params.push(viewerId as number);
  } else if (sort === "favorites") {
    join = "JOIN favorites fav ON fav.post_id = p.id AND fav.user_id = ?";
    joinParams = [viewerId as number];
    orderBy = "fav.created_at DESC, p.published_at DESC, p.id DESC";
  } else if (sort === "popular") {
    where.push("(p.hn_points + p.hn_comments) > 0");
    const windowKey: PopularWindow =
      filters.window && filters.window in WINDOW_DAYS ? filters.window : "all";
    const start = windowStart(windowKey);
    if (start) {
      where.push("p.published_at >= ?");
      params.push(start);
    }
    orderBy = "p.score DESC, p.published_at DESC, p.id DESC";
  }

  const whereSql = where.join(" AND ");
  const baseParams = [...joinParams, ...params];

  const totalRow = db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM posts p
       JOIN publications pub ON pub.id = p.publication_id
       JOIN companies c ON c.id = pub.company_id
       ${join}
       WHERE ${whereSql}`,
    )
    .get(...baseParams) as { count: number };

  const offset = (page - 1) * limit;
  const rows = db
    .prepare(
      `${POST_SELECT}
       ${join}
       WHERE ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
    )
    .all(...baseParams, limit, offset) as PostRow[];

  const total = totalRow.count;
  return {
    posts: mapPosts(db, rows, viewerId),
    total,
    page,
    hasMore: offset + rows.length < total,
  };
}

function getForYouFeed(
  filters: FeedFilters,
  viewerId: number,
  scope: FeedScope,
): FeedResult {
  const db = getDb();
  const page = clampInt(filters.page, 1, 1, 10000);
  const limit = clampInt(filters.limit, 12, 1, 48);

  const followedPublications = new Set(
    (
      db
        .prepare("SELECT publication_id FROM follows WHERE user_id = ?")
        .all(viewerId) as Array<{ publication_id: number }>
    ).map((row) => row.publication_id),
  );
  const favoriteTopics = new Set(
    (
      db
        .prepare(
          `SELECT DISTINCT pt.topic_id
           FROM favorites f
           JOIN post_topics pt ON pt.post_id = f.post_id
           WHERE f.user_id = ?`,
        )
        .all(viewerId) as Array<{ topic_id: number }>
    ).map((row) => row.topic_id),
  );

  const latest = getFeed(
    { ...filters, sort: "latest", page: 1, limit: 48 },
    viewerId,
    scope,
  );
  const popular = getFeed(
    { ...filters, sort: "popular", window: "year", page: 1, limit: 48 },
    viewerId,
    scope,
  );

  const candidates = new Map<number, PostCardData>();
  for (const post of [...latest.posts, ...popular.posts]) {
    if (!post.isFavorited) candidates.set(post.id, post);
  }

  const now = Date.now();
  const scored = Array.from(candidates.values()).map((post) => {
    const ageDays = Math.max(0, (now - new Date(post.publishedAt).getTime()) / 86_400_000);
    const recency = Math.max(0, 4 - ageDays / 12);
    const popularity = Math.log1p(Math.max(0, post.score));
    let interest = 1;
    if (followedPublications.has(post.publication.id)) interest += 5;
    if (favoriteTopics.size > 0) {
      const matching = db
        .prepare(
          `SELECT COUNT(*) AS count FROM post_topics
           WHERE post_id = ? AND topic_id IN (${Array.from(favoriteTopics).map(() => "?").join(",")})`,
        )
        .get(post.id, ...Array.from(favoriteTopics)) as { count: number };
      interest += matching.count * 2.5;
    }
    return { post, value: interest + recency * 0.6 + popularity * 0.5 };
  });

  // Without follows or favorites, blend strong discussion with fresh writing.
  if (followedPublications.size > 0 || favoriteTopics.size > 0) {
    scored.sort((a, b) => b.value - a.value);
  } else {
    const mixed = diversify(
      scored.sort((a, b) => b.value - a.value).map((item) => item.post),
      2,
    );
    const head = mixed.slice(0, 10);
    const tail = mixed.slice(10);
    const rotated = [...tail.slice(0, 4), ...head, ...tail.slice(4)];
    const offset = (page - 1) * limit;
    return {
      posts: rotated.slice(offset, offset + limit),
      total: rotated.length,
      page,
      hasMore: offset + limit < rotated.length,
    };
  }

  const ordered = diversify(
    scored.map((item) => item.post),
    2,
  );
  const offset = (page - 1) * limit;
  return {
    posts: ordered.slice(offset, offset + limit),
    total: ordered.length,
    page,
    hasMore: offset + limit < ordered.length,
  };
}

function rowToPublication(row: PublicationRow): Publication {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    homepageUrl: row.homepage_url,
    logoText: row.logo_text,
    accent: row.accent,
    kind: (row.kind as Publication["kind"]) ?? "company",
    companyName: row.company_name,
    companySlug: row.company_slug,
    postCount: row.post_count,
    followerCount: row.follower_count,
    latestPostAt: row.latest_post_at,
    isFollowing: Boolean(row.is_following),
    faviconUrl: getFaviconUrl(row.slug, row.homepage_url),
    faviconFallbackUrl: getFaviconFallbackForPublication(row.slug, row.homepage_url),
  };
}

function attachTopTopics(db: Db, publications: Publication[]): PublicationDirectoryItem[] {
  if (publications.length === 0) return [];
  const topicMap = new Map<number, PostTopic[]>();
  for (const publication of publications) {
    const topicRows = db
      .prepare(
        `SELECT t.slug, t.name, t.accent, COUNT(*) AS uses
         FROM post_topics pt
         JOIN topics t ON t.id = pt.topic_id
         JOIN posts p ON p.id = pt.post_id
         WHERE p.publication_id = ?
         GROUP BY t.id
         ORDER BY uses DESC, t.id ASC
         LIMIT 2`,
      )
      .all(publication.id) as Array<{ slug: string; name: string; accent: string; uses: number }>;
    topicMap.set(
      publication.id,
      topicRows.map((row) => ({ slug: row.slug, name: row.name, accent: row.accent })),
    );
  }
  return publications.map((publication) => ({
    ...publication,
    topTopics: topicMap.get(publication.id) ?? [],
  }));
}

export function getPublications(viewerId: number | null | undefined): PublicationDirectoryItem[] {
  const db = getDb();
  const rows = db
    .prepare(
      `${PUBLICATION_SELECT}
       WHERE pub.active = 1
       ORDER BY post_count DESC, pub.name COLLATE NOCASE ASC`,
    )
    .all(viewerId ?? -1) as PublicationRow[];
  return attachTopTopics(db, rows.map(rowToPublication));
}

export function getPublicationBySlug(
  slug: string,
  viewerId: number | null | undefined,
): PublicationDirectoryItem | null {
  const db = getDb();
  const row = db
    .prepare(`${PUBLICATION_SELECT} WHERE pub.slug = ? AND pub.active = 1`)
    .get(viewerId ?? -1, slug) as PublicationRow | undefined;
  if (!row) return null;
  return attachTopTopics(db, [rowToPublication(row)])[0] ?? null;
}

export function getCompanyBySlug(
  slug: string,
  viewerId: number | null | undefined,
): Company | null {
  const db = getDb();
  const row = db
    .prepare("SELECT id, slug, name, website_url, description, accent FROM companies WHERE slug = ?")
    .get(slug) as
    | { id: number; slug: string; name: string; website_url: string; description: string; accent: string }
    | undefined;
  if (!row) return null;
  const publications = getPublications(viewerId).filter(
    (publication) => publication.companySlug === slug,
  );
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    websiteUrl: row.website_url,
    description: row.description,
    accent: row.accent,
    publications,
    postCount: publications.reduce((sum, publication) => sum + publication.postCount, 0),
  };
}

export function getTopics(): Topic[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT t.id, t.slug, t.name, t.description, t.accent, t.icon, COUNT(pt.post_id) AS post_count
       FROM topics t
       LEFT JOIN post_topics pt ON pt.topic_id = t.id
       GROUP BY t.id
       ORDER BY t.id ASC`,
    )
    .all() as Array<{
    id: number;
    slug: string;
    name: string;
    description: string;
    accent: string;
    icon: string;
    post_count: number;
  }>;
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    accent: row.accent,
    icon: row.icon,
    postCount: row.post_count,
  }));
}

export function getRisingPublications(
  topicSlug: string,
  viewerId: number | null | undefined,
  limit = 5,
): RisingPublication[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
         pub.id, pub.slug, pub.name, pub.logo_text, pub.accent, pub.homepage_url,
         c.name AS company_name, c.slug AS company_slug,
         COUNT(DISTINCT p.id) AS topic_post_count,
         COALESCE(SUM(p.score), 0) AS hn_score,
         EXISTS(
           SELECT 1 FROM follows f WHERE f.publication_id = pub.id AND f.user_id = ?
         ) AS is_following
       FROM publications pub
       JOIN companies c ON c.id = pub.company_id
       JOIN posts p ON p.publication_id = pub.id
       JOIN post_topics pt ON pt.post_id = p.id
       JOIN topics t ON t.id = pt.topic_id AND t.slug = ?
       WHERE pub.active = 1
       GROUP BY pub.id
       ORDER BY hn_score DESC, topic_post_count DESC, pub.name COLLATE NOCASE ASC
       LIMIT ?`,
    )
    .all(viewerId ?? -1, topicSlug, limit) as Array<{
    id: number;
    slug: string;
    name: string;
    logo_text: string;
    accent: string;
    homepage_url: string;
    company_name: string;
    company_slug: string;
    topic_post_count: number;
    hn_score: number;
    is_following: number;
  }>;
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    logoText: row.logo_text,
    accent: row.accent,
    companyName: row.company_name,
    companySlug: row.company_slug,
    faviconUrl: getFaviconUrl(row.slug, row.homepage_url),
    faviconFallbackUrl: getFaviconFallbackForPublication(row.slug, row.homepage_url),
    topicPostCount: row.topic_post_count,
    hnScore: row.hn_score,
    isFollowing: row.is_following === 1,
  }));
}

export function getTopicBySlug(slug: string): Topic | null {
  return getTopics().find((topic) => topic.slug === slug) ?? null;
}

export function getPostBySlug(
  slug: string,
  viewerId: number | null | undefined,
): PostDetailData | null {
  const db = getDb();
  const row = db.prepare(`${POST_SELECT} WHERE p.slug = ?`).get(slug) as PostRow | undefined;
  if (!row) return null;
  const [post] = mapPosts(db, [row], viewerId);
  if (!post) return null;
  const publicationDetails = getPublicationBySlug(row.pub_slug, viewerId);
  if (!publicationDetails) return null;

  const relatedRows = db
    .prepare(
      `${POST_SELECT}
       WHERE p.id != ?
         AND (
           p.publication_id = ?
           OR p.id IN (
             SELECT pt.post_id FROM post_topics pt
             WHERE pt.topic_id IN (SELECT topic_id FROM post_topics WHERE post_id = ?)
           )
         )
       ORDER BY p.score DESC, p.published_at DESC
       LIMIT 4`,
    )
    .all(row.id, row.publication_id, row.id) as PostRow[];

  return {
    ...post,
    wordCount: row.word_count,
    hnStoryId: row.hn_story_id,
    hnSubmittedAt: row.hn_submitted_at,
    publicationDetails,
    related: mapPosts(db, relatedRows, viewerId),
  };
}

// Editor's picks: a short, ordered shortlist of evergreen engineering stories.
// The list is intentionally curated rather than "highest HN score wins", which
// would let one company's corporate news dominate the front page.
const EDITORS_PICKS = [
  "on-the-navier-stokes-millennium-prize-problem-fbb79928",
  "a-10x-faster-typescript-typescript-4ad78609",
  "native-is-now-the-future-of-mobile-at-shopify-2026-shopify-e0bea100",
  "cloudflare-outage-on-november-18-2025-162e5940",
  "genie-4-a-new-generation-of-world-simulation-5ef94984",
];

export function getFeaturedPost(viewerId: number | null | undefined): PostCardData | null {
  const db = getDb();
  let row: PostRow | undefined;
  for (const slug of EDITORS_PICKS) {
    row = db
      .prepare(`${POST_SELECT} WHERE p.slug = ? AND p.hn_points > 0`)
      .get(slug) as PostRow | undefined;
    if (row) break;
  }
  if (!row) {
    row = db
      .prepare(
        `${POST_SELECT}
         WHERE p.hn_points > 0 AND p.image_url IS NOT NULL
           AND p.published_at >= datetime('now', '-18 months')
         ORDER BY p.score DESC, p.published_at DESC
         LIMIT 1`,
      )
      .get() as PostRow | undefined;
  }
  if (!row) {
    row = db
      .prepare(
        `${POST_SELECT}
         WHERE p.hn_points > 0
         ORDER BY p.score DESC, p.published_at DESC
         LIMIT 1`,
      )
      .get() as PostRow | undefined;
  }
  if (!row) {
    row = db.prepare(`${POST_SELECT} ORDER BY p.published_at DESC LIMIT 1`).get() as
      | PostRow
      | undefined;
  }
  if (!row) return null;
  return mapPosts(db, [row], viewerId)[0] ?? null;
}

export function getPopularPosts(
  limit: number,
  window: PopularWindow,
  viewerId: number | null | undefined,
): PostCardData[] {
  return getFeed(
    { sort: "popular", window, limit: clampInt(limit, 5, 1, 20), page: 1 },
    viewerId,
  ).posts;
}

export function getPublicationsToFollow(
  limit: number,
  viewerId: number | null | undefined,
): PublicationDirectoryItem[] {
  const all = getPublications(viewerId);
  const sorted = [...all].sort((a, b) => {
    if (a.isFollowing !== b.isFollowing) return a.isFollowing ? -1 : 1;
    return b.postCount - a.postCount;
  });
  return sorted.slice(0, limit);
}

export function getSiteStats(): SiteStats {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM publications WHERE active = 1) AS publications,
         (SELECT COUNT(*) FROM companies) AS companies,
         (SELECT COUNT(*) FROM posts) AS posts,
         (SELECT COUNT(*) FROM topics) AS topics,
         (SELECT COUNT(*) FROM posts WHERE hn_points + hn_comments > 0) AS discussed_posts`,
    )
    .get() as {
    publications: number;
    companies: number;
    posts: number;
    topics: number;
    discussed_posts: number;
  };
  return {
    publications: row.publications,
    companies: row.companies,
    posts: row.posts,
    topics: row.topics,
    discussedPosts: row.discussed_posts,
  };
}

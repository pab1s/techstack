import { PUBLICATION_SEEDS, PUBLICATION_BY_SLUG, type PublicationSeed } from "../catalog";
import { buildCandidatePost } from "./assemble";
import { fetchJson, fetchText, mapLimit, type Limiter } from "./http";
import { extractPageData } from "./page";
import {
  extractDateFromUrl,
  isRealArticleUrl,
  normalizeCanonicalUrl,
  parseDateToIso,
  urlMatchesHnStory,
} from "./text";
import type { CandidatePost } from "./types";

const ALGOLIA_ENDPOINT = "https://hn.algolia.com/api/v1/search";

export type AlgoliaHit = {
  objectID?: string;
  title?: string | null;
  url?: string | null;
  points?: number | null;
  num_comments?: number | null;
  created_at?: string | null;
  created_at_i?: number | null;
};

export type HnThread = {
  id: string;
  points: number;
  comments: number;
  storyUrl: string;
  submittedAt: string | null;
  title: string | null;
  score: number;
};

function toNonNegativeInt(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num);
}

function hitToThread(hit: AlgoliaHit): HnThread | null {
  if (!hit.objectID) return null;
  const id = String(hit.objectID);
  const points = toNonNegativeInt(hit.points);
  const comments = toNonNegativeInt(hit.num_comments);
  let submittedAt: string | null = null;
  if (typeof hit.created_at_i === "number" && Number.isFinite(hit.created_at_i)) {
    submittedAt = new Date(hit.created_at_i * 1000).toISOString();
  } else if (hit.created_at) {
    submittedAt = parseDateToIso(hit.created_at);
  }
  return {
    id,
    points,
    comments,
    storyUrl: `https://news.ycombinator.com/item?id=${id}`,
    submittedAt,
    title: hit.title ?? null,
    score: points + 2 * comments,
  };
}

async function algoliaSearch(params: Record<string, string>, limiter: Limiter): Promise<AlgoliaHit[]> {
  const qs = new URLSearchParams(params).toString();
  const url = `${ALGOLIA_ENDPOINT}?${qs}`;
  return limiter.run(async () => {
    const json = await fetchJson<{ hits?: AlgoliaHit[] }>(url, {
      timeoutMs: 20_000,
      retries: 2,
      accept: "application/json",
      headers: { Accept: "application/json" },
    });
    return Array.isArray(json.hits) ? json.hits : [];
  });
}

function pickBestThread(hits: AlgoliaHit[], postCanonicalUrl: string): HnThread | null {
  const matched: HnThread[] = [];
  for (const hit of hits) {
    if (!hit.url) continue;
    if (!urlMatchesHnStory(hit.url, postCanonicalUrl)) continue;
    const thread = hitToThread(hit);
    if (thread) matched.push(thread);
  }
  if (matched.length === 0) return null;
  matched.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.points !== a.points) return b.points - a.points;
    if (b.comments !== a.comments) return b.comments - a.comments;
    return Number(a.id) - Number(b.id);
  });
  return matched[0];
}

/** Finds the best matching HN thread for one post URL using Algolia exact-URL search. */
export async function findBestHnThread(postCanonicalUrl: string, limiter: Limiter): Promise<HnThread | null> {
  const hits = await algoliaSearch(
    {
      query: postCanonicalUrl,
      restrictSearchableAttributes: "url",
      tags: "story",
      hitsPerPage: "10",
    },
    limiter,
  );
  return pickBestThread(hits, postCanonicalUrl);
}

export type HnEnrichmentResult = {
  matched: number;
  errors: string[];
};

/** Refreshes HN points/comments at ingest time for every post (concurrency 3). */
export async function enrichPostsWithHn(
  posts: CandidatePost[],
  limiter: Limiter,
): Promise<HnEnrichmentResult> {
  const errors: string[] = [];
  let matched = 0;
  const seen = new Map<string, HnThread | null>();

  await mapLimit(posts, 3, async (post) => {
    let thread: HnThread | null = null;
    if (seen.has(post.canonicalUrl)) {
      thread = seen.get(post.canonicalUrl) ?? null;
    } else {
      try {
        thread = await findBestHnThread(post.canonicalUrl, limiter);
        seen.set(post.canonicalUrl, thread);
      } catch (error) {
        errors.push(`HN lookup failed for ${post.canonicalUrl}: ${(error as Error).message}`);
        return;
      }
    }
    if (thread) {
      matched += 1;
      post.hnPoints = thread.points;
      post.hnComments = thread.comments;
      post.hnStoryId = thread.id;
      post.hnStoryUrl = thread.storyUrl;
      post.hnSubmittedAt = thread.submittedAt;
      post.score = thread.points + 2 * thread.comments;
    } else if (post.hnStoryId) {
      // Keep a verified match from historical discovery (already fetched fresh in this run).
      matched += 1;
      post.score = post.hnPoints + 2 * post.hnComments;
    } else {
      post.hnPoints = 0;
      post.hnComments = 0;
      post.hnStoryId = null;
      post.hnStoryUrl = null;
      post.hnSubmittedAt = null;
      post.score = 0;
    }
  });

  return { matched, errors };
}

/* ------------------------------------------------------------------ */
/* Historical HN discovery                                             */
/* ------------------------------------------------------------------ */

type AllowRule = { host: string; prefix?: string };

type HistoricalRule = {
  queries: string[];
  allow: AllowRule[];
};

export const HISTORICAL_RULES: Record<string, HistoricalRule> = {
  "uber-engineering": {
    queries: ["uber.com", "eng.uber.com"],
    allow: [
      { host: "eng.uber.com" },
      { host: "blog.uber.com" },
      { host: "uber.com", prefix: "/blog/" },
      { host: "uber.com", prefix: "/us/en/blog/" },
    ],
  },
  "netflix-techblog": {
    queries: ["netflixtechblog.com", "medium.com/netflix-techblog"],
    allow: [
      { host: "netflixtechblog.com" },
      { host: "medium.com", prefix: "/netflix-techblog/" },
    ],
  },
  "meta-engineering": {
    queries: ["engineering.fb.com"],
    allow: [{ host: "engineering.fb.com" }, { host: "ai.meta.com", prefix: "/blog/" }],
  },
  "doordash-engineering": {
    queries: ["careersatdoordash.com"],
    allow: [
      { host: "careersatdoordash.com", prefix: "/blog/" },
      { host: "careersatdoordash.com", prefix: "/engineering-blog/" },
    ],
  },
  "airbnb-tech": {
    queries: ["airbnb.tech", "medium.com/airbnb-engineering"],
    allow: [
      { host: "airbnb.tech" },
      { host: "medium.com", prefix: "/airbnb-engineering/" },
      { host: "airbnb.com", prefix: "/tech/" },
    ],
  },
  "google-research": {
    queries: ["research.google", "research.googleblog.com"],
    allow: [
      { host: "research.google", prefix: "/blog/" },
      { host: "research.googleblog.com" },
      { host: "ai.googleblog.com" },
      { host: "blog.research.google", prefix: "/blog/" },
    ],
  },
  "google-deepmind": {
    queries: ["deepmind.google"],
    allow: [
      { host: "deepmind.google", prefix: "/discover/blog/" },
      { host: "deepmind.google", prefix: "/blog/" },
      { host: "deepmind.com", prefix: "/blog/" },
    ],
  },
  "google-developers": {
    queries: ["developers.googleblog.com"],
    allow: [{ host: "developers.googleblog.com" }],
  },
  "google-cloud": {
    queries: ["cloud.google.com"],
    allow: [{ host: "cloud.google.com", prefix: "/blog/" }],
  },
  "spotify-engineering": {
    queries: ["engineering.atspotify.com"],
    allow: [{ host: "engineering.atspotify.com" }],
  },
  "stripe-engineering": {
    queries: ["stripe.com"],
    allow: [{ host: "stripe.com", prefix: "/blog/" }],
  },
  "cloudflare-blog": {
    queries: ["blog.cloudflare.com"],
    allow: [{ host: "blog.cloudflare.com" }, { host: "new.blog.cloudflare.com" }],
  },
  "github-engineering": {
    queries: ["github.blog", "githubengineering.com"],
    allow: [
      { host: "github.blog", prefix: "/engineering/" },
      { host: "blog.github.com", prefix: "/engineering/" },
      { host: "githubengineering.com" },
    ],
  },
  "shopify-engineering": {
    queries: ["shopify.engineering"],
    allow: [{ host: "shopify.engineering" }],
  },
  "slack-engineering": {
    queries: ["slack.engineering"],
    allow: [{ host: "slack.engineering" }],
  },
  "discord-engineering": {
    queries: ["discord.com", "blog.discord.com"],
    allow: [{ host: "discord.com", prefix: "/blog/" }, { host: "blog.discord.com" }],
  },
  "dropbox-tech": {
    queries: ["dropbox.tech"],
    allow: [{ host: "dropbox.tech" }],
  },
  "linkedin-engineering": {
    queries: ["linkedin.com/blog/engineering", "linkedin.com", "engineering.linkedin.com"],
    allow: [
      { host: "linkedin.com", prefix: "/blog/engineering/" },
      { host: "engineering.linkedin.com" },
    ],
  },
  "pinterest-engineering": {
    queries: ["medium.com/pinterest-engineering", "engineering.pinterest.com"],
    allow: [
      { host: "medium.com", prefix: "/pinterest-engineering/" },
      { host: "engineering.pinterest.com" },
    ],
  },
  "instacart-tech": {
    queries: ["tech.instacart.com", "medium.com/instacart-tech"],
    allow: [
      { host: "tech.instacart.com" },
      { host: "medium.com", prefix: "/instacart-tech/" },
      { host: "medium.com", prefix: "/instacart-engineering/" },
    ],
  },
  "databricks-engineering": {
    queries: ["databricks.com/blog", "databricks.com"],
    allow: [{ host: "databricks.com", prefix: "/blog/" }],
  },
  "openai-news": {
    queries: ["openai.com"],
    allow: [
      { host: "openai.com", prefix: "/index/" },
      { host: "openai.com", prefix: "/news/" },
      { host: "openai.com", prefix: "/research/" },
      { host: "openai.com", prefix: "/blog/" },
    ],
  },
  "apple-machine-learning": {
    queries: ["machinelearning.apple.com"],
    allow: [
      { host: "machinelearning.apple.com", prefix: "/research/" },
      { host: "machinelearning.apple.com", prefix: "/updates/" },
    ],
  },
  "aws-architecture": {
    queries: ["aws.amazon.com"],
    allow: [{ host: "aws.amazon.com", prefix: "/blogs/architecture/" }],
  },
  "microsoft-engineering": {
    queries: ["devblogs.microsoft.com"],
    allow: [{ host: "devblogs.microsoft.com" }],
  },
  "lyft-engineering": {
    queries: ["eng.lyft.com"],
    allow: [{ host: "eng.lyft.com" }],
  },
  "grab-tech": {
    queries: ["engineering.grab.com"],
    allow: [{ host: "engineering.grab.com" }],
  },
  "canva-engineering": {
    queries: ["canva.dev"],
    allow: [{ host: "canva.dev", prefix: "/blog/engineering/" }],
  },
  "supabase-blog": {
    queries: ["supabase.com"],
    allow: [{ host: "supabase.com", prefix: "/blog/" }],
  },
  "vercel-news": {
    queries: ["vercel.com"],
    allow: [{ host: "vercel.com", prefix: "/blog/" }],
  },
  "ramp-builders": {
    queries: ["engineering.ramp.com"],
    allow: [{ host: "engineering.ramp.com" }],
  },
  "linear-blog": {
    queries: ["linear.app"],
    // Posts moved from /blog/ to /now/; /now also hosts a few index pages
    // that the article validators reject.
    allow: [
      { host: "linear.app", prefix: "/blog/" },
      { host: "linear.app", prefix: "/now/" },
    ],
  },
  "fly-blog": {
    queries: ["fly.io"],
    allow: [{ host: "fly.io", prefix: "/blog/" }],
  },
  "karpathy": {
    queries: ["karpathy.github.io"],
    allow: [{ host: "karpathy.github.io" }],
  },
  "jalammar": {
    queries: ["jalammar.github.io"],
    allow: [{ host: "jalammar.github.io" }],
  },
  "lilian-weng": {
    queries: ["lilianweng.github.io"],
    allow: [{ host: "lilianweng.github.io" }],
  },
  "chip-huyen": {
    queries: ["huyenchip.com"],
    allow: [{ host: "huyenchip.com" }],
  },
  "eugene-yan": {
    queries: ["eugeneyan.com"],
    allow: [{ host: "eugeneyan.com" }],
  },
  "sebastian-raschka": {
    queries: ["magazine.sebastianraschka.com", "sebastianraschka.com"],
    allow: [{ host: "magazine.sebastianraschka.com" }],
  },
  "simon-willison": {
    queries: ["simonwillison.net"],
    allow: [{ host: "simonwillison.net" }],
  },
  "dan-luu": {
    queries: ["danluu.com"],
    allow: [{ host: "danluu.com" }],
  },
  "julia-evans": {
    queries: ["jvns.ca"],
    allow: [{ host: "jvns.ca" }],
  },
  "eli-bendersky": {
    queries: ["eli.thegreenplace.net"],
    allow: [{ host: "eli.thegreenplace.net" }],
  },
  "gary-marcus": {
    queries: ["garymarcus.substack.com"],
    allow: [{ host: "garymarcus.substack.com" }],
  },
  "nathan-lambert": {
    queries: ["interconnects.ai"],
    allow: [{ host: "interconnects.ai" }],
  },
  "bilal-chughtai": {
    queries: ["thesequence.substack.com"],
    allow: [{ host: "thesequence.substack.com" }],
  },
  "arvind-narayanan": {
    queries: ["normaltech.ai", "aisnakeoil.substack.com"],
    allow: [{ host: "normaltech.ai" }, { host: "aisnakeoil.substack.com" }],
  },
  "ethan-mollick": {
    queries: ["oneusefulthing.org"],
    allow: [{ host: "oneusefulthing.org" }],
  },
  "russ-cox": {
    queries: ["research.swtch.com"],
    allow: [{ host: "research.swtch.com" }],
  },
  "julia-silge": {
    queries: ["juliasilge.com"],
    allow: [{ host: "juliasilge.com" }],
  },
  "gwern": {
    queries: ["gwern.net", "gwern.substack.com"],
    allow: [{ host: "gwern.net" }, { host: "gwern.substack.com" }],
  },
  "import-ai": {
    queries: ["importai.substack.com"],
    allow: [{ host: "importai.substack.com" }],
  },
  "astral-codex-ten": {
    queries: ["astralcodexten.com", "astralcodexten.substack.com"],
    allow: [{ host: "astralcodexten.com" }, { host: "astralcodexten.substack.com" }],
  },
  "chinai": {
    queries: ["chinai.substack.com"],
    allow: [{ host: "chinai.substack.com" }],
  },
  "the-zvi": {
    queries: ["thezvi.substack.com"],
    allow: [{ host: "thezvi.substack.com" }],
  },
  "cold-takes": {
    queries: ["cold-takes.com"],
    allow: [{ host: "cold-takes.com" }],
  },
  "exponential-view": {
    queries: ["exponentialview.co", "exponentialview.substack.com"],
    allow: [{ host: "exponentialview.co" }, { host: "exponentialview.substack.com" }],
  },
  "platformer": {
    queries: ["platformer.news"],
    allow: [{ host: "platformer.news" }],
  },
  "distill": {
    queries: ["distill.pub"],
    allow: [{ host: "distill.pub" }],
  },
  "sakana-ai": {
    queries: ["sakana.ai"],
    allow: [{ host: "sakana.ai" }],
  },
  "mistral-ai": {
    queries: ["mistral.ai"],
    allow: [{ host: "mistral.ai", prefix: "/news/" }],
  },
  "hugging-face": {
    queries: ["huggingface.co"],
    allow: [{ host: "huggingface.co", prefix: "/blog/" }],
  },
  "bair": {
    queries: ["bair.berkeley.edu"],
    allow: [{ host: "bair.berkeley.edu", prefix: "/blog/" }],
  },
  "transformer-circuits": {
    queries: ["transformer-circuits.pub"],
    allow: [{ host: "transformer-circuits.pub" }],
  },
  "together-ai": {
    queries: ["together.ai"],
    allow: [{ host: "together.ai", prefix: "/blog/" }],
  },
  "pytorch-blog": {
    queries: ["pytorch.org"],
    allow: [{ host: "pytorch.org", prefix: "/blog/" }],
  },
};

const JUNK_SEGMENTS = new Set([
  "tag",
  "tags",
  "category",
  "categories",
  "author",
  "authors",
  "page",
  "search",
  "login",
  "signin",
  "signup",
  "pricing",
  "jobs",
  "job",
  "careers",
  "about",
  "contact",
  "privacy",
  "terms",
  "events",
  "event",
  "podcast",
  "podcasts",
  "newsletter",
  "subscribe",
  "attachment",
  "attachments",
  "feed",
  "rss",
  "sitemap",
  "topics",
  "topic",
  "collections",
  "collection",
  "series",
  "products",
  "product",
  "solutions",
  "solution",
  "customers",
  "customer",
  "partners",
  "partner",
  "community",
  "support",
  "help",
  "status",
  "store",
  "shop",
  "download",
  "downloads",
  "videos",
  "video",
  "shows",
  "show",
  "people",
  "amp",
  "print",
  "es",
  "fr",
  "de",
  "ja",
  "zh",
  "ko",
]);

const SECTION_ROOTS = new Set([
  "/blog",
  "/news",
  "/engineering",
  "/research",
  "/index",
  "/changelog",
  "/releases",
  "/updates",
  "/discover/blog",
  "/blog/engineering",
  "/blogs/architecture",
]);

function isJunkHistoricalUrl(canonicalUrl: string): boolean {
  const u = new URL(canonicalUrl);
  const path = u.pathname.toLowerCase();
  if (SECTION_ROOTS.has(path)) return true;
  if (/\.(xml|rss|json|jpg|jpeg|png|gif|webp|svg|css|js|zip|pdf|mp4|mp3|txt)$/i.test(path)) return true;
  if (/\/(feed|rss|sitemap|amp|index\.xml|atom\.xml)(\/|$|\.)/i.test(path)) return true;
  const segments = path.split("/").filter(Boolean);
  if (segments.length === 0) return true;
  // Skip paths that are mostly locale roots e.g. /es/ or category archives
  for (const segment of segments) {
    if (JUNK_SEGMENTS.has(segment)) return true;
  }
  return false;
}

export function matchesRule(canonicalUrl: string, rule: HistoricalRule): boolean {
  let u: URL;
  try {
    u = new URL(canonicalUrl);
  } catch {
    return false;
  }
  if (!isRealArticleUrl(canonicalUrl)) return false;
  if (isJunkHistoricalUrl(canonicalUrl)) return false;
  const host = u.hostname.toLowerCase();
  const path = u.pathname;
  return rule.allow.some((entry) => {
    if (host !== entry.host) return false;
    if (!entry.prefix) return true;
    return path.startsWith(entry.prefix) && path.length > entry.prefix.length;
  });
}

export function ruleForPublication(pub: PublicationSeed): HistoricalRule {
  const existing = HISTORICAL_RULES[pub.slug];
  if (existing) return existing;
  try {
    const u = new URL(pub.homepageUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    return { queries: [host], allow: [{ host }] };
  } catch {
    return { queries: [], allow: [] };
  }
}

export type HistoricalStats = {
  slug: string;
  added: number;
  attempts: number;
  skippedNoDate: number;
  skippedNoExcerpt: number;
  skippedNonArticle: number;
  failedFetch: number;
};

export const GENERIC_PAGE_TITLE_RE =
  /^(blog|engineering|news|home|careers?|discord blog|engineering blog|pinterest engineering|stripe blog|uber blog|tech blog|research|writing|articles?|page not found|not found)$/i;

function lastPathSegment(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  return (segments[segments.length - 1] ?? "").toLowerCase().replace(/\.(html?|php|aspx?)$/i, "");
}

/**
 * Historical links often rot into redirects to a publication index, careers page,
 * or a different article. Skip those instead of storing the destination page's
 * generic metadata under the old URL.
 */
export function isRedirectToDifferentPage(candidateCanonical: string, finalUrl: string, rule: HistoricalRule): boolean {
  let candidateUrl: URL;
  let finalParsed: URL;
  try {
    candidateUrl = new URL(candidateCanonical);
    const finalCanonical = normalizeCanonicalUrl(finalUrl);
    if (!finalCanonical) return true;
    finalParsed = new URL(finalCanonical);
  } catch {
    return true;
  }
  const finalHost = finalParsed.hostname.toLowerCase();
  const hostAllowed =
    finalHost === candidateUrl.hostname || rule.allow.some((entry) => entry.host === finalHost);
  if (!hostAllowed) return true;
  const finalPath = finalParsed.pathname.toLowerCase();
  if (SECTION_ROOTS.has(finalParsed.pathname)) return true;
  if (/^\/(blog|news|engineering|research|index|articles?|posts?|category|tag|topics?)\/?$/i.test(finalPath)) return true;
  // Medium-style URLs carry a trailing -<hash> that the canonical slug
  // drops on redirect (slack.engineering/<slug>-<hash> -> /<slug>/).
  const slug = lastPathSegment(candidateUrl.pathname).replace(/-[a-f0-9]{8,}$/, "");
  const finalSlug = lastPathSegment(finalParsed.pathname);
  if (slug.length >= 3 && !finalPath.includes(slug) && !slug.startsWith(finalSlug)) return true;
  return false;
}

export type HistoricalDiscoveryResult = {
  posts: CandidatePost[];
  stats: HistoricalStats[];
  warnings: string[];
  errors: string[];
};

const MAX_HISTORICAL_PER_PUB = 10;
const MAX_HISTORICAL_TOTAL = 250;
const MAX_ATTEMPTS_PER_PUB = 16;

export async function discoverHistoricalPosts(
  existingPosts: CandidatePost[],
  limiter: Limiter,
): Promise<HistoricalDiscoveryResult> {
  const warnings: string[] = [];
  const errors: string[] = [];
  const seen = new Set<string>(existingPosts.map((p) => p.canonicalUrl));
  const statsByPub = new Map<string, HistoricalStats>();
  const discovered: CandidatePost[] = [];
  let totalAdded = 0;

  // Reserve caps across concurrent publications.
  const pubShare = Math.min(MAX_HISTORICAL_PER_PUB, Math.ceil(MAX_HISTORICAL_TOTAL / Math.max(1, PUBLICATION_SEEDS.length)) + 2);
  const perPubCap = Math.max(MAX_HISTORICAL_PER_PUB, pubShare);

  await mapLimit(PUBLICATION_SEEDS, 3, async (pub) => {
    const stats: HistoricalStats = {
      slug: pub.slug,
      added: 0,
      attempts: 0,
      skippedNoDate: 0,
      skippedNoExcerpt: 0,
      skippedNonArticle: 0,
      failedFetch: 0,
    };
    statsByPub.set(pub.slug, stats);
    if (totalAdded >= MAX_HISTORICAL_TOTAL) return;
    const rule = ruleForPublication(pub);
    if (rule.queries.length === 0) return;

    const hitLists = await Promise.all(
      rule.queries.map(async (query) => {
        try {
          return await algoliaSearch(
            {
              query,
              restrictSearchableAttributes: "url",
              tags: "story",
              numericFilters: "points>40",
              hitsPerPage: "30",
            },
            limiter,
          );
        } catch (error) {
          errors.push(`HN discovery query "${query}" failed for ${pub.slug}: ${(error as Error).message}`);
          return [] as AlgoliaHit[];
        }
      }),
    );

    type Candidate = {
      canonical: string;
      hit: AlgoliaHit;
      thread: HnThread;
      engagement: number;
    };
    const byCanonical = new Map<string, Candidate>();
    for (const hit of hitLists.flat()) {
      if (!hit.url) continue;
      const canonical = normalizeCanonicalUrl(hit.url);
      if (!canonical) continue;
      if (!matchesRule(canonical, rule)) continue;
      const points = toNonNegativeInt(hit.points);
      if (points <= 40) continue;
      const thread = hitToThread(hit);
      if (!thread) continue;
      if (seen.has(canonical)) continue;
      const existing = byCanonical.get(canonical);
      if (!existing || thread.score > existing.engagement) {
        byCanonical.set(canonical, { canonical, hit, thread, engagement: thread.score });
      }
    }
    const candidates = Array.from(byCanonical.values()).sort((a, b) => {
      if (b.engagement !== a.engagement) return b.engagement - a.engagement;
      if (b.thread.points !== a.thread.points) return b.thread.points - a.thread.points;
      return a.canonical.localeCompare(b.canonical);
    });

    for (const candidate of candidates) {
      if (stats.added >= perPubCap) break;
      if (stats.attempts >= MAX_ATTEMPTS_PER_PUB) break;
      if (totalAdded >= MAX_HISTORICAL_TOTAL) break;
      if (seen.has(candidate.canonical)) continue;
      stats.attempts += 1;

      let html = "";
      let finalUrl = candidate.canonical;
      try {
        const res = await limiter.run(() =>
          fetchText(candidate.canonical, { timeoutMs: 20_000, retries: 1 }),
        );
        html = res.text;
        finalUrl = res.finalUrl || candidate.canonical;
      } catch {
        stats.failedFetch += 1;
        continue;
      }
      if (isRedirectToDifferentPage(candidate.canonical, finalUrl, rule)) {
        stats.skippedNonArticle += 1;
        continue;
      }
      const page = extractPageData(html, finalUrl);
      if (!page.title || page.title.length < 4 || GENERIC_PAGE_TITLE_RE.test(page.title)) {
        stats.skippedNonArticle += 1;
        continue;
      }
      let publishedAt = page.publishedAt ?? extractDateFromUrl(candidate.canonical);
      // The HN thread already discussed this URL at submittedAt, so a page
      // date more than 180 days after that cannot be its publish date — it
      // is a migration/lastmod stamp or a future event/pricing date scraped
      // from the body (Sakana's /fugu landing page: HN Jun 2026, pricing
      // date Jan 5, 2027). Treat it as undated rather than storing it; the
      // same 180-day rule marks suspicious dates in fix-date-mismatches.
      if (publishedAt && candidate.thread.submittedAt) {
        const submittedMs = Date.parse(candidate.thread.submittedAt);
        if (
          Number.isFinite(submittedMs) &&
          Date.parse(publishedAt) - submittedMs > 180 * 86_400_000
        ) {
          publishedAt = null;
        }
      }
      if (!publishedAt) {
        stats.skippedNoDate += 1;
        continue;
      }
      if (!page.excerpt) {
        stats.skippedNoExcerpt += 1;
        continue;
      }
      const post = buildCandidatePost({
        publicationSlug: pub.slug,
        title: page.title || candidate.hit.title || "",
        link: candidate.canonical,
        descriptionText: page.excerpt,
        author: page.author,
        categories: [],
        publishedAt,
        imageUrl: page.imageUrl,
        origin: "historical",
        wordCount: page.wordCount,
        readingMinutes: page.readingMinutes,
      });
      if (!post) {
        stats.skippedNoExcerpt += 1;
        continue;
      }
      // Record discovery HN thread now; exact-URL refresh runs later for all posts.
      post.hnPoints = candidate.thread.points;
      post.hnComments = candidate.thread.comments;
      post.hnStoryId = candidate.thread.id;
      post.hnStoryUrl = candidate.thread.storyUrl;
      post.hnSubmittedAt = candidate.thread.submittedAt;
      post.score = candidate.thread.points + 2 * candidate.thread.comments;
      seen.add(candidate.canonical);
      discovered.push(post);
      stats.added += 1;
      totalAdded += 1;
    }
  });

  const stats = PUBLICATION_SEEDS.map(
    (pub) =>
      statsByPub.get(pub.slug) ?? {
        slug: pub.slug,
        added: 0,
        attempts: 0,
        skippedNoDate: 0,
        skippedNoExcerpt: 0,
        skippedNonArticle: 0,
        failedFetch: 0,
      },
  );
  for (const s of stats) {
    if (s.attempts > 0 && s.added === 0) {
      warnings.push(
        `historical ${s.slug}: 0 added from ${s.attempts} candidates (noDate=${s.skippedNoDate}, noExcerpt=${s.skippedNoExcerpt}, nonArticle=${s.skippedNonArticle}, fetchFailed=${s.failedFetch})`,
      );
    }
  }
  return { posts: discovered, stats, warnings, errors };
}

export function publicationSeedForSlug(slug: string): PublicationSeed | undefined {
  return PUBLICATION_BY_SLUG.get(slug);
}

/* ------------------------------------------------------------------ */
/* Exhaustive HN enumeration (fallback when a publication has no      */
/* usable sitemap: Uber, Slack, LinkedIn, Discord, AWS, …).           */
/* ------------------------------------------------------------------ */

export type HnEnumeratedCandidate = {
  canonicalUrl: string;
  /** Submission date of the best thread (ordering hint only). */
  lastmod: string | null;
  score: number;
};

const HN_ENUM_HITS_PER_PAGE = 1000;
const HN_ENUM_MAX_PAGES_PER_WINDOW = 20;
const HN_ENUM_WINDOW_YEARS = 2;
const HN_ENUM_START_YEAR = 2007;

/**
 * Enumerate every HN story whose URL passes this publication's allowlist,
 * by scanning Algolia in two-year windows (each window paged until
 * exhausted). Unlike historical discovery there is no points threshold:
 * completeness matters here, and the caller dedupes against the index.
 * Results are ordered by thread score (points + 2×comments) descending so
 * the most-discussed posts are processed first.
 */
export async function enumerateHnCandidates(
  pub: PublicationSeed,
  limiter: Limiter,
): Promise<HnEnumeratedCandidate[]> {
  const rule = ruleForPublication(pub);
  if (rule.queries.length === 0) return [];

  const byCanonical = new Map<string, HnEnumeratedCandidate>();
  const nowYear = new Date().getUTCFullYear();

  for (let year = HN_ENUM_START_YEAR; year <= nowYear; year += HN_ENUM_WINDOW_YEARS) {
    const start = Math.floor(Date.UTC(year, 0, 1) / 1000);
    const end = Math.floor(Date.UTC(year + HN_ENUM_WINDOW_YEARS, 0, 1) / 1000);
    for (const query of rule.queries) {
      for (let page = 0; page < HN_ENUM_MAX_PAGES_PER_WINDOW; page += 1) {
        let hits: AlgoliaHit[];
        try {
          hits = await algoliaSearch(
            {
              query,
              restrictSearchableAttributes: "url",
              tags: "story",
              numericFilters: `created_at_i>${start},created_at_i<${end}`,
              hitsPerPage: String(HN_ENUM_HITS_PER_PAGE),
              page: String(page),
            },
            limiter,
          );
        } catch {
          break;
        }
        for (const hit of hits) {
          if (!hit.url) continue;
          const canonical = normalizeCanonicalUrl(hit.url);
          if (!canonical || !matchesRule(canonical, rule)) continue;
          const thread = hitToThread(hit);
          if (!thread) continue;
          const existing = byCanonical.get(canonical);
          if (!existing || thread.score > existing.score) {
            byCanonical.set(canonical, {
              canonicalUrl: canonical,
              lastmod: thread.submittedAt,
              score: thread.score,
            });
          }
        }
        if (hits.length < HN_ENUM_HITS_PER_PAGE) break;
      }
    }
  }

  return Array.from(byCanonical.values()).sort((a, b) => b.score - a.score);
}

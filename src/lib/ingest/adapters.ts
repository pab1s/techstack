import { buildCandidatePost } from "./assemble";
import { parseFeed } from "./feed";
import { fetchText, mapLimit, type Limiter } from "./http";
import { extractMetaRefreshUrl, extractPageData } from "./page";
import {
  cleanExcerptText,
  cleanTitle,
  decodeEntities,
  escapeRegExp,
  firstMeaningfulParagraph,
  isLikelyImageUrl,
  looksLikeCssText,
  normalizeCanonicalUrl,
  parseAttrs,
  parseDateToIso,
  parseHumanDate,
  resolveUrl,
  stripHtml,
} from "./text";
import type { CandidatePost } from "./types";

export type AdapterResult = {
  posts: CandidatePost[];
  warnings: string[];
};

type ClassElement = {
  tag: string;
  attrs: Record<string, string>;
  inner: string;
  text: string;
};

function findElementsByClass(html: string, classToken: string): ClassElement[] {
  const out: ClassElement[] = [];
  const re = new RegExp(
    `<([a-z0-9]+)\\b([^>]*class=["'][^"']*${escapeRegExp(classToken)}[^"']*["'][^>]*)>([\\s\\S]*?)<\\/\\1>`,
    "gi",
  );
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    out.push({
      tag: m[1].toLowerCase(),
      attrs: parseAttrs(m[2]),
      inner: m[3],
      text: stripHtml(m[3]),
    });
  }
  return out;
}

function firstImageIn(html: string, baseUrl: string): string | null {
  const imgRe = /<img\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = imgRe.exec(html))) {
    const attrs = parseAttrs(m[0]);
    const candidate = attrs["data-delayed-url"] || attrs["data-src"] || attrs["data-lazy-src"] || attrs.src || "";
    if (!candidate || /^data:/i.test(candidate)) continue;
    if (/static\.licdn\.com\/aero-v1\/sc\/h\//.test(candidate)) continue;
    const resolved = resolveUrl(candidate, baseUrl);
    if (resolved && isLikelyImageUrl(resolved)) return resolved;
  }
  return null;
}

async function fetchArticlePage(
  url: string,
  limiter: Limiter,
  warnings: string[],
  label: string,
): Promise<ReturnType<typeof extractPageData> | null> {
  try {
    let result = await limiter.run(() => fetchText(url, { timeoutMs: 22_000, retries: 1 }));
    let page = extractPageData(result.text, result.finalUrl || url);
    // Follow meta-refresh stubs (e.g. githubengineering.com) to the article.
    for (let hop = 0; hop < 2; hop += 1) {
      const target = extractMetaRefreshUrl(result.text, result.finalUrl || url);
      if (!target || target === (result.finalUrl || url)) break;
      result = await limiter.run(() => fetchText(target, { timeoutMs: 22_000, retries: 1 }));
      page = extractPageData(result.text, result.finalUrl || target);
    }
    return page;
  } catch (error) {
    warnings.push(`${label}: could not fetch article page ${url}: ${(error as Error).message}`);
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Uber Engineering                                                    */
/* ------------------------------------------------------------------ */

type UberListEntry = {
  url: string;
  title: string;
  publishedAt: string | null;
  imageUrl: string | null;
};

function decodeReduxState(raw: string): unknown {
  const trimmed = raw.trim();
  const candidates = [trimmed];
  try {
    candidates.unshift(decodeURIComponent(trimmed));
  } catch {
    // raw only
  }
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // try next
    }
  }
  return null;
}

function collectUberRelatedPages(value: unknown, out: Record<string, unknown>[]): void {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) collectUberRelatedPages(item, out);
    return;
  }
  const obj = value as Record<string, unknown>;
  const related = obj.relatedPages;
  if (Array.isArray(related)) {
    for (const item of related) {
      if (item && typeof item === "object") out.push(item as Record<string, unknown>);
    }
  } else if (related && typeof related === "object") {
    const nested = (related as Record<string, unknown>).relatedPages;
    if (Array.isArray(nested)) {
      for (const item of nested) {
        if (item && typeof item === "object") out.push(item as Record<string, unknown>);
      }
    }
  }
  for (const key of Object.keys(obj)) {
    const child = obj[key];
    if (child && typeof child === "object") collectUberRelatedPages(child, out);
  }
}

export function parseUberList(html: string, limit = 18): UberListEntry[] {
  const entries = new Map<string, UberListEntry>();

  // 1. Embedded Redux state (Article Feed Store)
  const scriptRe = /<script[^>]*id="(__LOCAL_REDUX_STATE[^"]*)"[^>]*>([\s\S]*?)<\/script>/gi;
  const rawItems: Record<string, unknown>[] = [];
  let m: RegExpExecArray | null;
  while ((m = scriptRe.exec(html))) {
    const state = decodeReduxState(m[2]);
    if (state) collectUberRelatedPages(state, rawItems);
  }
  for (const item of rawItems) {
    const rawUrl = typeof item.fullURL === "string" ? item.fullURL : typeof item.url === "string" ? item.url : "";
    if (!rawUrl) continue;
    const url = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : rawUrl.startsWith("/")
        ? `https://www.uber.com${rawUrl}`
        : `https://${rawUrl}`;
    const title = cleanTitle(String(item.title ?? item.ogTitle ?? ""));
    if (!title) continue;
    const publishedAt =
      parseDateToIso(typeof item.publishedAt === "string" ? item.publishedAt : null) ??
      parseDateToIso(typeof item.updatedAt === "string" ? item.updatedAt : null);
    const imageUrl = typeof item.ogImageURL === "string" ? item.ogImageURL : null;
    if (!entries.has(url)) entries.set(url, { url, title, publishedAt, imageUrl });
  }

  // 2. Fallback: parse article anchors from page HTML
  if (entries.size === 0) {
    const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
    const excluded = new Set([
      "engineering",
      "business",
      "culture",
      "technology",
      "cities",
      "products",
      "safety",
      "newsroom",
      "community",
      "driving",
      "delivery",
      "diversity",
      "leadership",
      "data",
      "ai",
      "design",
      "product",
      "pubs",
    ]);
    while ((m = anchorRe.exec(html))) {
      const attrs = parseAttrs(m[1]);
      const href = attrs.href ?? "";
      if (!/uber\.com\/[a-z-]+\/[a-z-]+\/blog\/[^/]+\/?$/i.test(href)) continue;
      const slugMatch = href.match(/\/blog\/([^/?#]+)\/?$/i);
      if (!slugMatch || excluded.has(slugMatch[1].toLowerCase())) continue;
      const text = cleanTitle(m[2]);
      if (text.length < 12) continue;
      const url = href.startsWith("http") ? href : `https://www.uber.com${href}`;
      if (!entries.has(url)) entries.set(url, { url, title: text, publishedAt: null, imageUrl: null });
    }
  }

  const list = Array.from(entries.values());
  list.sort((a, b) => {
    const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return tb - ta;
  });
  return list.slice(0, limit);
}

export async function fetchUber(limiter: Limiter): Promise<AdapterResult> {
  const warnings: string[] = [];
  const pageUrl = "https://www.uber.com/us/en/blog/engineering/";
  const page = await limiter.run(() => fetchText(pageUrl, { timeoutMs: 25_000, retries: 2 }));
  const list = parseUberList(page.text);
  if (list.length === 0) {
    warnings.push("uber: no articles found in embedded Redux state or HTML fallback");
    return { posts: [], warnings };
  }

  const posts: CandidatePost[] = [];
  const pageData = await mapLimit(list, 3, async (entry) => ({
    entry,
    data: await fetchArticlePage(entry.url, limiter, warnings, "uber"),
  }));

  for (const { entry, data } of pageData) {
    const candidate = buildCandidatePost({
      publicationSlug: "uber-engineering",
      title: data?.title || entry.title,
      link: entry.url,
      descriptionText: data?.excerpt || "",
      author: data?.author ?? null,
      categories: [],
      publishedAt: entry.publishedAt || data?.publishedAt || null,
      imageUrl: entry.imageUrl || data?.imageUrl || null,
      origin: "adapter",
      wordCount: data?.wordCount ?? null,
      readingMinutes: data?.readingMinutes ?? null,
    });
    if (candidate) posts.push(candidate);
  }
  return { posts, warnings };
}

/**
 * Enumerate the full Uber engineering archive from the paginated category
 * listing (/us/en/blog/engineering/page/<n>/). Uber's sitemap index is
 * thousands of SEO geo sitemaps with no usable blog subset, so listing
 * pages are the precise engineering-only source. Dates come from the
 * listing's embedded Redux state when present.
 */
export async function enumerateUberListing(
  limiter: Limiter,
): Promise<Array<{ canonicalUrl: string; lastmod: string | null }>> {
  const base = "https://www.uber.com/us/en/blog/engineering";
  const byCanonical = new Map<string, { canonicalUrl: string; lastmod: string | null }>();
  let totalPages = 1;
  for (let page = 1; page <= totalPages && page <= 200; page += 1) {
    const url = page === 1 ? `${base}/` : `${base}/page/${page}/`;
    let text: string;
    try {
      const res = await limiter.run(() => fetchText(url, { timeoutMs: 25_000, retries: 3 }));
      text = res.text;
    } catch {
      continue;
    }
    if (page === 1) {
      const m = /current page 1 of (\d+)/.exec(text);
      if (m) totalPages = Math.min(Number(m[1]), 200);
    }
    for (const entry of parseUberList(text, 100)) {
      const canonical = normalizeCanonicalUrl(entry.url);
      if (!canonical) continue;
      const existing = byCanonical.get(canonical);
      if (!existing) {
        byCanonical.set(canonical, { canonicalUrl: canonical, lastmod: entry.publishedAt });
      } else if (!existing.lastmod && entry.publishedAt) {
        existing.lastmod = entry.publishedAt;
      }
    }
  }
  return Array.from(byCanonical.values());
}

/**
 * Enumerate the AWS Architecture Blog archive from its paginated listing
 * (/blogs/architecture/page/<n>/). aws.amazon.com serves no usable XML
 * sitemap for the blog (the usual paths return HTML), while listing pages
 * link every post. Dates come from article pages during backfill.
 */
export async function enumerateAwsListing(
  limiter: Limiter,
): Promise<Array<{ canonicalUrl: string; lastmod: string | null }>> {
  const byCanonical = new Map<string, { canonicalUrl: string; lastmod: string | null }>();
  const excluded = new Set(["page", "category", "feed", "about", "contributors", "author", "search"]);
  for (let page = 1; page <= 200; page += 1) {
    const url =
      page === 1
        ? "https://aws.amazon.com/blogs/architecture/"
        : `https://aws.amazon.com/blogs/architecture/page/${page}/`;
    let text: string;
    try {
      const res = await limiter.run(() => fetchText(url, { timeoutMs: 25_000, retries: 2 }));
      text = res.text;
    } catch {
      break;
    }
    let freshPosts = 0;
    for (const m of text.matchAll(/href="(?:https:\/\/aws\.amazon\.com)?(\/blogs\/architecture\/[^"?#]+)\/?"/g)) {
      const slugMatch = /^\/blogs\/architecture\/([a-z0-9][a-z0-9\-]*)\/?$/.exec(m[1]);
      if (!slugMatch || excluded.has(slugMatch[1])) continue;
      const canonical = normalizeCanonicalUrl(`https://aws.amazon.com${m[1]}`);
      if (!canonical || byCanonical.has(canonical)) continue;
      byCanonical.set(canonical, { canonicalUrl: canonical, lastmod: null });
      freshPosts += 1;
    }
    if (freshPosts === 0) break;
  }
  return Array.from(byCanonical.values());
}

/* ------------------------------------------------------------------ */
/* DoorDash Engineering                                                */
/* ------------------------------------------------------------------ */

type WpPost = {
  date?: string;
  date_gmt?: string;
  link?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  jetpack_featured_media_url?: string;
  yoast_head_json?: { description?: string; og_description?: string; title?: string };
  _embedded?: {
    "wp:featuredmedia"?: Array<{
      source_url?: string;
      media_details?: { sizes?: Record<string, { source_url?: string }> };
    }>;
    author?: Array<{ name?: string }>;
    "wp:term"?: Array<Array<{ name?: string; taxonomy?: string }>>;
  };
};

function doorDashFromWpPost(raw: WpPost): CandidatePost | null {
  const link = raw.link;
  const title = raw.title?.rendered ?? "";
  if (!link || !title) return null;
  let publishedAt: string | null = null;
  if (raw.date_gmt) {
    const withZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(raw.date_gmt) ? raw.date_gmt : `${raw.date_gmt}Z`;
    publishedAt = parseDateToIso(withZone);
  }
  if (!publishedAt && raw.date) publishedAt = parseDateToIso(`${raw.date}Z`) ?? parseDateToIso(raw.date);
  const media = raw._embedded?.["wp:featuredmedia"]?.[0];
  const imageUrl =
    media?.source_url ||
    media?.media_details?.sizes?.large?.source_url ||
    raw.jetpack_featured_media_url ||
    null;
  const terms = (raw._embedded?.["wp:term"] ?? []).flat();
  const categories = terms
    .filter((t) => t && typeof t.name === "string" && t.taxonomy !== "post_tag" && t.taxonomy !== "author")
    .map((t) => decodeEntities(t.name ?? ""))
    .filter(Boolean);
  const authorNames = terms
    .filter((t) => t && typeof t.name === "string" && t.taxonomy === "author")
    .map((t) => decodeEntities(t.name ?? ""))
    .filter(Boolean);
  const author: string | null =
    authorNames.length > 0
      ? authorNames.slice(0, 4).join(", ")
      : Array.isArray(raw._embedded?.author) && raw._embedded?.author?.[0]?.name
        ? raw._embedded.author[0].name
        : null;

  const contentHtml = raw.content?.rendered || "";
  const excerptHtml = raw.excerpt?.rendered || "";
  const yoastDescription = cleanExcerptText(raw.yoast_head_json?.description || raw.yoast_head_json?.og_description || "");
  let descriptionText = "";
  if (yoastDescription && !looksLikeCssText(yoastDescription)) {
    descriptionText = yoastDescription;
  } else {
    descriptionText = cleanExcerptText(firstMeaningfulParagraph(contentHtml, 80)) || cleanExcerptText(excerptHtml);
    if (looksLikeCssText(descriptionText)) descriptionText = "";
  }
  if (!descriptionText) {
    descriptionText = cleanExcerptText(firstMeaningfulParagraph(excerptHtml, 50));
  }

  return buildCandidatePost({
    publicationSlug: "doordash-engineering",
    title: decodeEntities(title),
    link,
    descriptionText,
    contentHtml,
    author,
    categories,
    publishedAt,
    imageUrl,
    origin: "adapter",
  });
}

async function fetchDoorDashWpJson(limiter: Limiter): Promise<WpPost[] | null> {
  const urls = [
    "https://careersatdoordash.com/wp-json/wp/v2/posts?per_page=25&orderby=date&order=desc&_embed=1",
    "https://careersatdoordash.com/wp-json/wp/v2/posts?per_page=20&_embed=1",
  ];
  for (const url of urls) {
    try {
      const result = await limiter.run(() =>
        fetchText(url, {
          timeoutMs: 25_000,
          retries: 1,
          accept: "application/json",
          headers: { Accept: "application/json" },
        }),
      );
      const parsed = JSON.parse(result.text) as unknown;
      if (Array.isArray(parsed)) return parsed as WpPost[];
    } catch {
      // try next
    }
  }
  return null;
}

async function fetchDoorDashHtmlFallback(limiter: Limiter, warnings: string[]): Promise<CandidatePost[]> {
  // Try feed variants first (WordPress comment feeds usually come back empty)
  const feedUrls = [
    "https://careersatdoordash.com/engineering-blog/feed/",
    "https://careersatdoordash.com/blog/feed/",
  ];
  for (const feedUrl of feedUrls) {
    try {
      const res = await limiter.run(() => fetchText(feedUrl, { timeoutMs: 20_000, retries: 0 }));
      const entries = parseFeed(res.text, res.finalUrl);
      if (entries.length > 0) {
        const posts: CandidatePost[] = [];
        for (const entry of entries) {
          const candidate = buildCandidatePost({
            publicationSlug: "doordash-engineering",
            title: entry.title,
            link: entry.link,
            descriptionHtml: entry.descriptionHtml,
            contentHtml: entry.contentHtml,
            author: entry.author,
            categories: entry.categories,
            publishedAt: entry.publishedAt,
            imageUrl: entry.imageUrl,
            origin: "adapter",
          });
          if (candidate) posts.push(candidate);
        }
        if (posts.length > 0) return posts.slice(0, 18);
      }
    } catch {
      // continue
    }
  }

  // HTML index -> detail pages
  const indexUrl = "https://careersatdoordash.com/engineering-blog/";
  const res = await limiter.run(() => fetchText(indexUrl, { timeoutMs: 25_000, retries: 2 }));
  const links = new Map<string, string>();
  const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = anchorRe.exec(res.text))) {
    const attrs = parseAttrs(m[1]);
    const href = attrs.href ?? "";
    const match = href.match(/^https?:\/\/careersatdoordash\.com\/(?:blog|engineering-blog)\/([^/?#]+)\/?$/i);
    if (!match) continue;
    const slug = match[1].toLowerCase();
    if (["engineering-blog", "blog", "category", "tag", "author", "feed", "page"].includes(slug)) continue;
    const title = cleanTitle(m[2]);
    if (title.length < 12) continue;
    const url = href.replace(/^http:/, "https:");
    if (!links.has(url)) links.set(url, title);
    if (links.size >= 18) break;
  }
  if (links.size === 0) {
    warnings.push("doordash: no article links found on HTML index");
    return [];
  }
  const items = Array.from(links.entries()).map(([url, title]) => ({ url, title }));
  const details = await mapLimit(items, 3, async (item) => ({
    item,
    data: await fetchArticlePage(item.url, limiter, warnings, "doordash"),
  }));
  const posts: CandidatePost[] = [];
  for (const { item, data } of details) {
    if (!data) continue;
    const candidate = buildCandidatePost({
      publicationSlug: "doordash-engineering",
      title: data.title || item.title,
      link: item.url,
      descriptionText: data.excerpt,
      author: data.author,
      categories: [],
      publishedAt: data.publishedAt,
      imageUrl: data.imageUrl,
      origin: "adapter",
      wordCount: data.wordCount,
      readingMinutes: data.readingMinutes,
    });
    if (candidate) posts.push(candidate);
  }
  return posts;
}

export async function fetchDoorDash(limiter: Limiter): Promise<AdapterResult> {
  const warnings: string[] = [];
  const raw = await fetchDoorDashWpJson(limiter);
  if (raw && raw.length > 0) {
    let posts = raw.map(doorDashFromWpPost).filter((p): p is CandidatePost => p !== null);
    const engineering = posts.filter((p) => p.categories.some((c) => /engineering/i.test(c)));
    if (engineering.length > 0) posts = engineering;
    posts.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    return { posts: posts.slice(0, 18), warnings };
  }
  warnings.push("doordash: WP JSON API unavailable, falling back to feed/HTML probes");
  try {
    const posts = await fetchDoorDashHtmlFallback(limiter, warnings);
    posts.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    return { posts: posts.slice(0, 18), warnings };
  } catch (error) {
    throw new Error(`DoorDash WP API and fallbacks failed: ${(error as Error).message}`);
  }
}

/* ------------------------------------------------------------------ */
/* LinkedIn Engineering                                                */
/* ------------------------------------------------------------------ */

type LinkedInListItem = {
  url: string;
  title: string;
  author: string | null;
  publishedAt: string | null;
  imageUrl: string | null;
  topic: string | null;
  description: string;
};

function parseLinkedInList(html: string): LinkedInListItem[] {
  const items = new Map<string, LinkedInListItem>();

  // Grid post cards
  const cardRe = /<li\b[^>]*class=["'][^"']*grid-post[^"']*["'][^>]*>([\s\S]*?)<\/li>/gi;
  let m: RegExpExecArray | null;
  while ((m = cardRe.exec(html))) {
    const block = m[1];
    const linkEl = findElementsByClass(block, "grid-post__link").find((el) => el.tag === "a" && el.attrs.href);
    if (!linkEl || !linkEl.attrs.href) continue;
    const url = linkEl.attrs.href.startsWith("http")
      ? linkEl.attrs.href
      : `https://www.linkedin.com${linkEl.attrs.href}`;
    const title = cleanTitle(linkEl.text).replace(/\.\.\.$/, "").trim();
    if (!title) continue;
    const authorEl = findElementsByClass(block, "grid-post__author")[0];
    const dateEl = findElementsByClass(block, "grid-post__date")[0];
    const topicEl = findElementsByClass(block, "grid-post__topic")[0];
    const imageUrl = firstImageIn(block, url);
    items.set(url, {
      url,
      title,
      author: authorEl?.text ?? null,
      publishedAt: parseHumanDate(dateEl?.text ?? null),
      imageUrl,
      topic: topicEl?.text ? cleanTitle(topicEl.text) : null,
      description: "",
    });
  }

  // Featured post (may be incomplete/truncated; use only if we have a date)
  const headlineEl = findElementsByClass(html, "featured-post__headline").find((el) => el.tag === "a" && el.attrs.href);
  if (headlineEl && headlineEl.attrs.href) {
    const href = headlineEl.attrs.href;
    const url = href.startsWith("http") ? href : `https://www.linkedin.com${href}`;
    if (!items.has(url)) {
      const descriptionEl = findElementsByClass(html, "featured-post__description")[0];
      const authorEl = findElementsByClass(html, "featured-post__author")[0];
      const dateEl = findElementsByClass(html, "featured-post__date")[0];
      const topicEl = findElementsByClass(html, "featured-post__topic")[0];
      const imageUrl = firstImageIn(html.slice(0, html.indexOf("Recent Innovations") > 0 ? html.indexOf("Recent Innovations") : html.length), url);
      const publishedAt = parseHumanDate(dateEl?.text ?? null);
      if (publishedAt) {
        items.set(url, {
          url,
          title: cleanTitle(headlineEl.text),
          author: authorEl?.text ?? null,
          publishedAt,
          imageUrl,
          topic: topicEl?.text ? cleanTitle(topicEl.text) : null,
          description: descriptionEl?.text ?? "",
        });
      }
    }
  }

  const list = Array.from(items.values());
  list.sort((a, b) => {
    const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return tb - ta;
  });
  return list;
}

export async function fetchLinkedIn(limiter: Limiter): Promise<AdapterResult> {
  const warnings: string[] = [];
  const indexUrl = "https://www.linkedin.com/blog/engineering";
  const res = await limiter.run(() => fetchText(indexUrl, { timeoutMs: 30_000, retries: 2 }));
  let list = parseLinkedInList(res.text);
  if (list.length === 0) {
    warnings.push("linkedin: no post cards found on engineering blog index");
    return { posts: [], warnings };
  }
  // Only entries with a valid date can become posts (featured card has no date).
  list = list.filter((item) => item.publishedAt !== null).slice(0, 18);

  const detailed = await mapLimit(list, 3, async (item) => ({
    item,
    data: await fetchArticlePage(item.url, limiter, warnings, "linkedin"),
  }));

  const posts: CandidatePost[] = [];
  for (const { item, data } of detailed) {
    const title = data?.title || item.title;
    const descriptionText = data?.excerpt || item.description || "";
    const candidate = buildCandidatePost({
      publicationSlug: "linkedin-engineering",
      title,
      link: item.url,
      descriptionText,
      author: item.author || data?.author || null,
      categories: item.topic ? [item.topic] : [],
      publishedAt: item.publishedAt || data?.publishedAt || null,
      imageUrl: item.imageUrl || data?.imageUrl || null,
      origin: "adapter",
      wordCount: data?.wordCount ?? null,
      readingMinutes: data?.readingMinutes ?? null,
    });
    if (candidate) posts.push(candidate);
  }
  return { posts, warnings };
}

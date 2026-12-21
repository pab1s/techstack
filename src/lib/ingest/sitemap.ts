import type { PublicationSeed } from "../catalog";
import { fetchText, type Limiter } from "./http";
import { matchesRule, ruleForPublication } from "./hn";
import { decodeEntities, normalizeCanonicalUrl, stripIndexHtmlSuffix } from "./text";

/**
 * Sitemap-based archive enumeration.
 *
 * Feeds only expose a recent window, so they cannot enumerate a blog's full
 * history. Sitemaps can: most publishers expose a sitemap index (linked
 * from robots.txt) listing every post URL, often with <lastmod>. This
 * module discovers those documents and returns the article URLs that pass
 * the same allowlist/junk filters used for historical HN discovery.
 */

export type SitemapCandidate = {
  canonicalUrl: string;
  lastmod: string | null;
};

export type SitemapEnumeration = {
  candidates: SitemapCandidate[];
  filesFetched: number;
  warnings: string[];
};

const MAX_SITEMAP_FILES = 150;
const MAX_RAW_URLS_PER_PUB = 30_000;
const MAX_SITEMAP_BYTES = 25 * 1024 * 1024;
const CONVENTIONAL_PATHS = ["/sitemap.xml", "/sitemap_index.xml"];

function stripBlockText(block: string, tag: string): string {
  const match = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i").exec(block);
  if (!match) return "";
  return decodeEntities(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).trim();
}

type ParsedSitemap =
  | { kind: "index"; locs: string[] }
  | { kind: "urlset"; urls: Array<{ loc: string; lastmod: string | null }> };

function parseSitemap(xml: string): ParsedSitemap {
  const indexLocs: string[] = [];
  const sitemapRe = /<sitemap\b[^>]*>([\s\S]*?)<\/sitemap>/gi;
  let m: RegExpExecArray | null;
  while ((m = sitemapRe.exec(xml))) {
    const loc = stripBlockText(m[1], "loc");
    if (loc) indexLocs.push(loc);
  }
  if (indexLocs.length > 0 && !/<url\b[^>]*>/i.test(xml)) {
    return { kind: "index", locs: indexLocs };
  }

  const urls: Array<{ loc: string; lastmod: string | null }> = [];
  const urlRe = /<url\b[^>]*>([\s\S]*?)<\/url>/gi;
  while ((m = urlRe.exec(xml))) {
    const loc = stripBlockText(m[1], "loc");
    if (!loc) continue;
    const lastmod = stripBlockText(m[1], "lastmod") || null;
    urls.push({ loc, lastmod });
  }
  return { kind: "urlset", urls };
}

async function fetchXmlText(url: string): Promise<string> {
  // fetchText adds retries, Retry-After handling, and the curl fallback for
  // edges that 403 Node's TLS fingerprint (e.g. DoorDash's sitemap).
  // Responses are decompressed by fetch/curl, including .xml.gz sitemaps.
  const result = await fetchText(url, {
    timeoutMs: 20_000,
    retries: 2,
    accept: "application/xml, text/xml, */*",
  });
  const bytes = Buffer.byteLength(result.text, "utf8");
  if (bytes > MAX_SITEMAP_BYTES) {
    throw new Error(`sitemap too large (${bytes} bytes): ${url}`);
  }
  return result.text;
}

/**
 * Rank sitemap documents that mention this publication (homepage path
 * segments, slug tokens, matching host) first. Network indexes such as
 * devblogs.microsoft.com list hundreds of sibling sub-sitemaps; without
 * prioritization the fetch budget is spent on unrelated sites.
 */
function relevanceScore(pub: PublicationSeed, loc: string): number {
  let score = 0;
  try {
    const locUrl = new URL(loc);
    const homeUrl = new URL(pub.homepageUrl);
    if (locUrl.hostname === homeUrl.hostname.replace(/^www\./, "")) score += 2;
    const tokens = new Set<string>();
    for (const segment of homeUrl.pathname.split("/").filter((s) => s.length > 2)) {
      tokens.add(segment.toLowerCase());
      for (const part of segment.toLowerCase().split("-")) if (part.length > 2) tokens.add(part);
    }
    for (const part of pub.slug.split("-")) tokens.add(part);
    const haystack = loc.toLowerCase();
    for (const token of tokens) {
      if (haystack.includes(token)) score += token.length > 8 ? 4 : 2;
    }
  } catch {
    return 0;
  }
  return score;
}

function prioritize(pub: PublicationSeed, locs: string[]): string[] {
  return [...locs].sort((a, b) => relevanceScore(pub, b) - relevanceScore(pub, a) || a.localeCompare(b));
}

async function discoverSeedSitemaps(pub: PublicationSeed, limiter: Limiter, warnings: string[]): Promise<string[]> {
  const origin = new URL(pub.homepageUrl).origin;
  const seeds: string[] = [];

  try {
    const robots = await limiter.run(() => fetchXmlText(`${origin}/robots.txt`));
    for (const match of robots.matchAll(/^Sitemap:\s*(\S+)/gim)) {
      seeds.push(match[1].trim());
    }
  } catch (error) {
    warnings.push(`robots.txt unavailable for ${pub.slug}: ${(error as Error).message}`);
  }

  for (const path of CONVENTIONAL_PATHS) seeds.push(`${origin}${path}`);

  // Sub-blog homepages (devblogs.microsoft.com/engineering-at-microsoft,
  // stripe.com/blog) often serve their sitemap under the homepage path
  // rather than in the root index that prioritization may never reach.
  const homePath = new URL(pub.homepageUrl).pathname.replace(/\/+$/, "");
  if (homePath && homePath !== "/") {
    seeds.push(`${origin}${homePath}/sitemap.xml`);
    seeds.push(`${origin}${homePath}/sitemap_index.xml`);
  }
  return prioritize(pub, Array.from(new Set(seeds)));
}

/**
 * Enumerate every article URL a publication exposes via sitemap(s),
 * filtered by the publication's HN allowlist rules and canonicalized.
 * Results are newest-first (by <lastmod> when present) so a partial or
 * interrupted run still processes the most valuable posts first.
 */
export async function enumerateSitemapCandidates(
  pub: PublicationSeed,
  limiter: Limiter,
): Promise<SitemapEnumeration> {
  const warnings: string[] = [];
  const rule = ruleForPublication(pub);
  const byCanonical = new Map<string, SitemapCandidate>();
  let filesFetched = 0;
  let rawUrls = 0;

  const queue = await discoverSeedSitemaps(pub, limiter, warnings);
  const visited = new Set<string>();

  while (queue.length > 0 && filesFetched < MAX_SITEMAP_FILES && rawUrls < MAX_RAW_URLS_PER_PUB) {
    const url = queue.shift() as string;
    if (visited.has(url)) continue;
    visited.add(url);

    let xml: string;
    try {
      xml = await limiter.run(() => fetchXmlText(url));
    } catch (error) {
      warnings.push(`sitemap fetch failed for ${pub.slug}: ${(error as Error).message}`);
      continue;
    }
    filesFetched += 1;

    const parsed = parseSitemap(xml);
    if (parsed.kind === "index") {
      for (const loc of prioritize(pub, parsed.locs)) {
        if (!visited.has(loc)) queue.push(loc);
      }
      continue;
    }

    for (const { loc, lastmod } of parsed.urls) {
      rawUrls += 1;
      const canonical = normalizeCanonicalUrl(loc);
      if (!canonical || !matchesRule(canonical, rule)) continue;
      // Dedupe /index.html and bare-directory variants of the same article,
      // preferring the bare variant as the stored candidate URL.
      const key = stripIndexHtmlSuffix(canonical);
      const existing = byCanonical.get(key);
      if (!existing) {
        byCanonical.set(key, { canonicalUrl: canonical, lastmod });
      } else {
        if (lastmod && (!existing.lastmod || lastmod > existing.lastmod)) existing.lastmod = lastmod;
        if (existing.canonicalUrl.endsWith("/index.html") && !canonical.endsWith("/index.html")) {
          existing.canonicalUrl = canonical;
        }
      }
    }
  }

  const candidates = Array.from(byCanonical.values()).sort((a, b) => {
    if (a.lastmod && b.lastmod && a.lastmod !== b.lastmod) return a.lastmod < b.lastmod ? 1 : -1;
    if (a.lastmod && !b.lastmod) return -1;
    if (!a.lastmod && b.lastmod) return 1;
    return a.canonicalUrl.localeCompare(b.canonicalUrl);
  });

  return { candidates, filesFetched, warnings };
}

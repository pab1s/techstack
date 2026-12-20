import { PUBLICATION_SEEDS, type PublicationSeed } from "../catalog";
import { fetchDoorDash, fetchLinkedIn, fetchUber } from "./adapters";
import { buildCandidatePost } from "./assemble";
import { parseFeed, type FeedEntry } from "./feed";
import { fetchText, mapLimit, type Limiter } from "./http";
import { extractPageData } from "./page";
import { parseDateToIso } from "./text";
import type { CandidatePost } from "./types";

const MAX_FEED_ITEMS = 18;

export type SourceResult = {
  publicationSlug: string;
  posts: CandidatePost[];
  errors: string[];
  warnings: string[];
  checked: boolean;
  rawItems: number;
};

function candidatesFromEntries(pub: PublicationSeed, entries: FeedEntry[]): CandidatePost[] {
  const posts: CandidatePost[] = [];
  for (const entry of entries) {
    const candidate = buildCandidatePost({
      publicationSlug: pub.slug,
      title: entry.title,
      link: entry.link,
      descriptionHtml: entry.descriptionHtml,
      contentHtml: entry.contentHtml,
      author: entry.author,
      categories: entry.categories,
      publishedAt: entry.publishedAt,
      imageUrl: entry.imageUrl,
      origin: "feed",
    });
    if (candidate) posts.push(candidate);
  }
  return posts;
}

async function fetchRssPublication(
  pub: PublicationSeed,
  feedLimiter: Limiter,
  pageLimiter: Limiter,
): Promise<SourceResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const result = await feedLimiter.run(() =>
    fetchText(pub.feedUrl, {
      timeoutMs: 20_000,
      retries: 2,
      accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
    }),
  );
  const entries = parseFeed(result.text, result.finalUrl || pub.feedUrl);
  if (entries.length === 0) {
    errors.push("feed returned 0 parseable entries");
    return { publicationSlug: pub.slug, posts: [], errors, warnings, checked: true, rawItems: 0 };
  }

  let dated = entries.filter((entry) => Boolean(entry.publishedAt));
  const undated = entries.filter((entry) => !entry.publishedAt);

  // A few feeds (e.g. Google Developers) omit dates on every item. For those only,
  // probe article pages for real article metadata instead of fabricating dates.
  if (dated.length === 0 && undated.length > 0) {
    const probe = undated.slice(0, MAX_FEED_ITEMS);
    const enriched = await mapLimit(probe, 3, async (entry) => {
      try {
        const pageRes = await pageLimiter.run(() =>
          fetchText(entry.link, { timeoutMs: 20_000, retries: 1 }),
        );
        const page = extractPageData(pageRes.text, pageRes.finalUrl || entry.link);
        return { entry, page };
      } catch (error) {
        warnings.push(`could not fetch article page for undated entry ${entry.link}: ${(error as Error).message}`);
        return { entry, page: null };
      }
    });
    const recovered: FeedEntry[] = [];
    for (const { entry, page } of enriched) {
      const publishedAt = page?.publishedAt ?? null;
      if (!publishedAt) continue;
      recovered.push({
        ...entry,
        publishedAt,
        author: entry.author ?? page?.author ?? null,
        imageUrl: entry.imageUrl ?? page?.imageUrl ?? null,
        descriptionHtml: entry.descriptionHtml || page?.excerpt || "",
      });
    }
    dated = recovered;
    if (recovered.length === 0) {
      errors.push(`feed has ${entries.length} entries but none carry a valid date`);
    }
  }

  const sorted = dated
    .slice()
    .sort((a, b) => Date.parse(b.publishedAt as string) - Date.parse(a.publishedAt as string))
    .slice(0, MAX_FEED_ITEMS);

  // Many feeds carry no image at all (or only an inline body image), while
  // the article page itself declares og:image / twitter:image. Fetch those
  // pages so preview cards get the publisher's real preview image instead
  // of falling back to generated art.
  const missingImage = sorted.filter((entry) => !entry.imageUrl);
  if (missingImage.length > 0) {
    const enriched = await mapLimit(missingImage, 3, async (entry) => {
      try {
        const pageRes = await pageLimiter.run(() =>
          fetchText(entry.link, { timeoutMs: 20_000, retries: 1 }),
        );
        const page = extractPageData(pageRes.text, pageRes.finalUrl || entry.link);
        return { entry, imageUrl: page?.imageUrl ?? null };
      } catch (error) {
        warnings.push(`could not fetch article page for imageless entry ${entry.link}: ${(error as Error).message}`);
        return { entry, imageUrl: null };
      }
    });
    for (const { entry, imageUrl } of enriched) {
      if (imageUrl) entry.imageUrl = imageUrl;
    }
  }

  const posts = candidatesFromEntries(pub, sorted);
  if (posts.length === 0) {
    errors.push("feed returned 0 valid entries after date/title/link filtering");
  }
  return { publicationSlug: pub.slug, posts, errors, warnings, checked: true, rawItems: entries.length };
}

async function fetchHtmlPublication(pub: PublicationSeed, pageLimiter: Limiter): Promise<SourceResult> {
  const errors: string[] = [];
  let warnings: string[] = [];
  let posts: CandidatePost[] = [];
  let rawItems = 0;
  if (pub.adapter === "uber") {
    const result = await fetchUber(pageLimiter);
    posts = result.posts;
    warnings = result.warnings;
    rawItems = posts.length;
  } else if (pub.adapter === "doordash") {
    const result = await fetchDoorDash(pageLimiter);
    posts = result.posts;
    warnings = result.warnings;
    rawItems = posts.length;
  } else if (pub.adapter === "linkedin") {
    const result = await fetchLinkedIn(pageLimiter);
    posts = result.posts;
    warnings = result.warnings;
    rawItems = posts.length;
  } else {
    throw new Error(`No HTML adapter registered for ${pub.slug}`);
  }
  if (posts.length === 0) errors.push("adapter returned 0 posts");
  return { publicationSlug: pub.slug, posts, errors, warnings, checked: true, rawItems };
}

export async function fetchAllSources(feedLimiter: Limiter, pageLimiter: Limiter): Promise<SourceResult[]> {
  return mapLimit(PUBLICATION_SEEDS, 5, async (pub) => {
    try {
      if (pub.feedKind === "html") {
        return await fetchHtmlPublication(pub, pageLimiter);
      }
      return await fetchRssPublication(pub, feedLimiter, pageLimiter);
    } catch (error) {
      return {
        publicationSlug: pub.slug,
        posts: [],
        errors: [(error as Error).message],
        warnings: [],
        checked: true,
        rawItems: 0,
      };
    }
  });
}

export function pickLatestPerPublication(posts: CandidatePost[], limit = MAX_FEED_ITEMS): CandidatePost[] {
  const byPub = new Map<string, CandidatePost[]>();
  for (const post of posts) {
    const list = byPub.get(post.publicationSlug) ?? [];
    list.push(post);
    byPub.set(post.publicationSlug, list);
  }
  for (const [slug, list] of byPub) {
    list.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    byPub.set(slug, list.slice(0, limit));
  }
  return Array.from(byPub.values()).flat();
}

export function validIsoOrNull(value: string | null | undefined): string | null {
  return parseDateToIso(value);
}

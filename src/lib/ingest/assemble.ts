import {
  capExcerpt,
  cleanAuthor,
  cleanExcerptText,
  cleanTitle,
  collapseWhitespace,
  countWords,
  extractFirstImageFromHtml,
  normalizeCanonicalUrl,
  parseDateToIso,
  stripHtml,
} from "./text";
import type { CandidatePost } from "./types";

export type CandidateInput = {
  publicationSlug: string;
  title: string;
  link: string;
  descriptionHtml?: string;
  descriptionText?: string;
  contentHtml?: string;
  contentText?: string;
  author?: string | null;
  categories?: string[];
  publishedAt?: string | null;
  imageUrl?: string | null;
  origin: "feed" | "adapter" | "historical";
  wordCount?: number | null;
  readingMinutes?: number | null;
};

function estimateMinutesForSnippet(excerpt: string): number | null {
  if (!excerpt) return null;
  const words = countWords(excerpt);
  if (words === 0) return null;
  return 3 + Math.min(3, Math.floor(words / 150));
}

export function buildCandidatePost(input: CandidateInput): CandidatePost | null {
  const title = cleanTitle(input.title ?? "");
  if (!title) return null;
  const canonicalUrl = normalizeCanonicalUrl(input.link);
  if (!canonicalUrl) return null;
  const publishedAt = parseDateToIso(input.publishedAt);
  if (!publishedAt) return null;
  // A publish date in the future cannot be a publish date — it is a scraped
  // event/pricing/lastmod date (e.g. Sakana's /fugu page carried a
  // "Jan 5, 2027" pricing date). Drop the candidate; a genuinely scheduled
  // post is picked up by a later ingest once it is actually published.
  // The 48h grace covers date-only timestamps anchored at UTC noon.
  if (Date.parse(publishedAt) > Date.now() + 48 * 60 * 60 * 1000) return null;
  let sourceUrl = canonicalUrl;
  try {
    const parsed = new URL(input.link.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") sourceUrl = parsed.toString();
  } catch {
    // keep canonical
  }

  const contentText = input.contentHtml
    ? stripHtml(input.contentHtml)
    : input.contentText
      ? collapseWhitespace(input.contentText)
      : "";
  const descriptionTextRaw = input.descriptionHtml
    ? cleanExcerptText(input.descriptionHtml)
    : input.descriptionText
      ? collapseWhitespace(input.descriptionText).replace(/\s*The post .{0,240}? appeared first on .{0,120}$/i, "")
      : "";

  let excerpt = capExcerpt(descriptionTextRaw || contentText, 360);
  if (!excerpt) excerpt = "";

  let imageUrl = input.imageUrl ?? null;
  if (imageUrl) {
    try {
      const u = new URL(imageUrl);
      if (u.protocol !== "http:" && u.protocol !== "https:") imageUrl = null;
    } catch {
      imageUrl = null;
    }
  }
  if (!imageUrl && input.contentHtml) imageUrl = extractFirstImageFromHtml(input.contentHtml, canonicalUrl);
  if (!imageUrl && input.descriptionHtml) imageUrl = extractFirstImageFromHtml(input.descriptionHtml, canonicalUrl);

  let wordCount: number | null = input.wordCount ?? null;
  let readingMinutes: number | null = input.readingMinutes ?? null;

  if (wordCount === null) {
    const contentWords = contentText ? countWords(contentText) : 0;
    const descriptionWords = descriptionTextRaw ? countWords(descriptionTextRaw) : 0;
    if (contentWords >= 120) {
      wordCount = contentWords;
    } else if (descriptionWords >= 120) {
      wordCount = descriptionWords;
    }
  }
  if (wordCount !== null && wordCount > 0) {
    if (readingMinutes === null) readingMinutes = Math.max(1, Math.round(wordCount / 220));
  } else {
    wordCount = null;
    if (readingMinutes === null) readingMinutes = estimateMinutesForSnippet(excerpt);
  }

  return {
    publicationSlug: input.publicationSlug,
    title,
    excerpt,
    author: cleanAuthor(input.author ?? null),
    sourceUrl,
    canonicalUrl,
    imageUrl,
    publishedAt,
    readingMinutes,
    wordCount,
    hnPoints: 0,
    hnComments: 0,
    hnStoryId: null,
    hnStoryUrl: null,
    hnSubmittedAt: null,
    score: 0,
    topics: [],
    categories: (input.categories ?? []).map((c) => collapseWhitespace(c)).filter(Boolean).slice(0, 12),
    origin: input.origin,
  };
}

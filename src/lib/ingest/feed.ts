import {
  cleanAuthor,
  cleanTitle,
  decodeEntities,
  escapeRegExp,
  extractFirstImageFromHtml,
  isLikelyImageUrl,
  parseAttrs,
  parseDateToIso,
  resolveUrl,
  stripCdata,
  stripHtml,
} from "./text";

export type FeedEntry = {
  title: string;
  link: string;
  descriptionHtml: string;
  contentHtml: string;
  author: string | null;
  categories: string[];
  publishedAt: string | null;
  updatedAt: string | null;
  imageUrl: string | null;
};

function tagRegex(tag: string): RegExp {
  const escaped = escapeRegExp(tag);
  return new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "i");
}

function extractTagRaw(block: string, tag: string): string {
  const match = tagRegex(tag).exec(block);
  return match ? match[1] : "";
}

function extractText(block: string, tags: string[]): string {
  for (const tag of tags) {
    const raw = extractTagRaw(block, tag);
    if (raw && raw.trim()) return raw;
  }
  return "";
}

function extractLink(block: string, feedUrl: string): string | null {
  const candidates: Array<{ url: string; score: number }> = [];

  // RSS style <link>...</link>
  const innerRe = /<link(?:\s[^>]*)?>([\s\S]*?)<\/link>/gi;
  let m: RegExpExecArray | null;
  while ((m = innerRe.exec(block))) {
    const raw = stripCdata(m[1]).trim();
    if (!raw) continue;
    const text = decodeEntities(raw).trim();
    if (!/^https?:\/\//i.test(text) && !text.startsWith("/")) continue;
    candidates.push({ url: text, score: 10 });
  }

  // Atom style <link rel="alternate" href="..." />
  const atomRe = /<link\b([^>]*?)\/?>/gi;
  while ((m = atomRe.exec(block))) {
    const attrs = parseAttrs(m[1]);
    const href = attrs.href;
    if (!href) continue;
    const rel = (attrs.rel ?? "alternate").toLowerCase();
    const type = (attrs.type ?? "").toLowerCase();
    let score = 0;
    if (rel === "alternate" || rel === "") score += 10;
    else if (rel === "canonical" || rel === "shorturl") score += 4;
    else score -= 10;
    if (!type || type.includes("html")) score += 3;
    candidates.push({ url: href, score });
  }

  candidates.sort((a, b) => b.score - a.score);
  for (const candidate of candidates) {
    if (candidate.score < 0) continue;
    const resolved = resolveUrl(candidate.url, feedUrl);
    if (resolved && /^https?:\/\//i.test(resolved)) return resolved;
  }

  // Fallbacks: guid (if permalink-ish) / id / rdf:about
  const guidRaw = extractTagRaw(block, "guid");
  if (guidRaw) {
    const guid = decodeEntities(stripCdata(guidRaw)).trim();
    if (/^https?:\/\//i.test(guid)) return resolveUrl(guid, feedUrl);
  }
  const idRaw = extractTagRaw(block, "id");
  if (idRaw) {
    const id = decodeEntities(stripCdata(idRaw)).trim();
    if (/^https?:\/\//i.test(id)) return resolveUrl(id, feedUrl);
  }
  return null;
}

function extractAuthor(block: string): string | null {
  const creator = extractText(block, ["dc:creator", "creator", "itunes:author", "byline"]);
  if (creator && creator.trim()) return cleanAuthor(creator);
  const authorRaw = extractTagRaw(block, "author");
  if (authorRaw && authorRaw.trim()) {
    const name = extractTagRaw(authorRaw, "name");
    const value = name && name.trim() ? name : authorRaw;
    const cleaned = cleanAuthor(value);
    if (cleaned) {
      const emailName = cleaned.match(/^\S+@\S+\s+\(([^)]+)\)$/);
      if (emailName) return cleanAuthor(emailName[1]);
      return cleaned;
    }
  }
  return null;
}

function extractCategories(block: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  const push = (value: string) => {
    const cleaned = cleanTitle(value);
    if (!cleaned || cleaned.length > 80) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(cleaned);
  };

  const innerRe = /<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/gi;
  let m: RegExpExecArray | null;
  while ((m = innerRe.exec(block))) {
    const text = stripCdata(m[1]);
    push(/<[a-z!/]/i.test(text) ? stripHtml(text) : decodeEntities(text));
  }
  const selfRe = /<category\b([^>]*?)\/>/gi;
  while ((m = selfRe.exec(block))) {
    const attrs = parseAttrs(m[1]);
    if (attrs.term) push(attrs.term);
    if (attrs.label) push(attrs.label);
  }
  const subjectRe = /<dc:subject(?:\s[^>]*)?>([\s\S]*?)<\/dc:subject>/gi;
  while ((m = subjectRe.exec(block))) {
    push(stripCdata(m[1]));
  }
  return result.slice(0, 12);
}

function extractImage(block: string, contentHtml: string, descriptionHtml: string, baseUrl: string): string | null {
  const tryUrl = (raw: string | undefined | null): string | null => {
    if (!raw) return null;
    const resolved = resolveUrl(raw, baseUrl);
    if (resolved && isLikelyImageUrl(resolved)) return resolved;
    return null;
  };
  const isImageExt = (value: string) => /\.(jpe?g|png|webp|gif|avif)(\?|#|$)/i.test(value);

  // media:content
  const mediaRe = /<media:content\b([^>]*?)\/?>/gi;
  let m: RegExpExecArray | null;
  while ((m = mediaRe.exec(block))) {
    const attrs = parseAttrs(m[1]);
    if (!attrs.url) continue;
    const medium = (attrs.medium ?? "").toLowerCase();
    const type = (attrs.type ?? "").toLowerCase();
    if (medium === "image" || type.startsWith("image/") || (!medium && isImageExt(attrs.url))) {
      const image = tryUrl(attrs.url);
      if (image) return image;
    }
  }
  // media:thumbnail
  const thumbRe = /<media:thumbnail\b([^>]*?)\/?>/gi;
  while ((m = thumbRe.exec(block))) {
    const attrs = parseAttrs(m[1]);
    const image = tryUrl(attrs.url);
    if (image) return image;
  }
  // itunes:image
  const itunesRe = /<itunes:image\b([^>]*?)\/?>/gi;
  while ((m = itunesRe.exec(block))) {
    const attrs = parseAttrs(m[1]);
    const image = tryUrl(attrs.href);
    if (image) return image;
  }
  // enclosure
  const encRe = /<enclosure\b([^>]*?)\/?>/gi;
  while ((m = encRe.exec(block))) {
    const attrs = parseAttrs(m[1]);
    if (!attrs.url) continue;
    const type = (attrs.type ?? "").toLowerCase();
    if (type.startsWith("image/") || isImageExt(attrs.url)) {
      const image = tryUrl(attrs.url);
      if (image) return image;
    }
  }
  // item-level <image><url>
  const imageRaw = extractTagRaw(block, "image");
  if (imageRaw) {
    const innerUrl = extractTagRaw(imageRaw, "url");
    const image = tryUrl(innerUrl);
    if (image) return image;
  }
  const fromContent = extractFirstImageFromHtml(contentHtml, baseUrl);
  if (fromContent) return fromContent;
  return extractFirstImageFromHtml(descriptionHtml, baseUrl);
}

function extractDate(block: string): { publishedAt: string | null; updatedAt: string | null } {
  const updatedRaw = extractText(block, ["updated", "atom:updated", "modified"]);
  const updatedAt = parseDateToIso(updatedRaw);
  const publishedRaw = extractText(block, ["pubDate", "published", "dc:date", "created", "date", "issued", "publicationDate", "lastBuildDate"]);
  let publishedAt = parseDateToIso(publishedRaw);
  if (!publishedAt) publishedAt = updatedAt;
  return { publishedAt, updatedAt };
}

export function parseFeed(xmlInput: string, feedUrl: string): FeedEntry[] {
  const xml = xmlInput.replace(/^\uFEFF/, "");
  const itemBlocks: string[] = [];
  const itemRe = /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(xml))) itemBlocks.push(m[1]);
  if (itemBlocks.length === 0) {
    const entryRe = /<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi;
    while ((m = entryRe.exec(xml))) itemBlocks.push(m[1]);
  }

  const entries: FeedEntry[] = [];
  for (const block of itemBlocks) {
    const title = cleanTitle(extractTagRaw(block, "title"));
    const link = extractLink(block, feedUrl);
    if (!title || !link) continue;
    const descriptionHtml = extractText(block, ["description", "summary"]);
    const contentHtml = extractText(block, ["content:encoded", "content"]);
    const { publishedAt, updatedAt } = extractDate(block);
    const baseUrl = link;
    const imageUrl = extractImage(block, contentHtml, descriptionHtml, baseUrl);
    entries.push({
      title,
      link,
      descriptionHtml,
      contentHtml,
      author: extractAuthor(block),
      categories: extractCategories(block),
      publishedAt,
      updatedAt,
      imageUrl,
    });
  }
  return entries;
}

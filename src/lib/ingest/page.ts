import {
  capExcerpt,
  cleanAuthor,
  cleanExcerptText,
  cleanTitle,
  collapseWhitespace,
  countWords,
  decodeEntities,
  extractDateFromUrl,
  isLikelyImageUrl,
  parseAttrs,
  parseDateToIso,
  parseHumanDate,
  resolveUrl,
  stripHtml,
  stripHtmlPreserveBreaks,
} from "./text";

export type PageData = {
  title: string | null;
  description: string;
  excerpt: string;
  imageUrl: string | null;
  publishedAt: string | null;
  author: string | null;
  wordCount: number | null;
  readingMinutes: number | null;
};

const BOILERPLATE_RE =
  /(accept (all|our)|we use cookies|use of cookies|cookie consent|non-essential cookies|cookies to provide|3rd parties use|accept or reject|linkedin and 3rd parties|co-authors?:|co-authored by|privacy policy|terms of (service|use)|all rights reserved|subscribe to|sign up for|newsletter|share (this|on)|follow us|accept the use|reject to decline|javascript is (disabled|required)|enable javascript)/i;

const CHALLENGE_TITLES = /^(just a moment|access denied|attention required|403 forbidden|404 not found|page not found|error|security check|ddos-guard)/i;

function extractMetaMap(html: string): Map<string, string> {
  const map = new Map<string, string>();
  const re = /<meta\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const attrs = parseAttrs(m[0]);
    const key = (attrs.property || attrs.name || attrs.itemprop || "").toLowerCase().trim();
    const value = attrs.content ?? attrs.value ?? "";
    if (!key || !value) continue;
    if (!map.has(key)) map.set(key, value);
  }
  return map;
}

type JsonLdArticle = {
  headline?: string;
  name?: string;
  description?: string;
  image?: unknown;
  datePublished?: string;
  dateCreated?: string;
  author?: unknown;
};

function jsonLdAuthorName(author: unknown): string | null {
  if (!author) return null;
  if (typeof author === "string") return cleanAuthor(author);
  if (Array.isArray(author)) {
    for (const item of author) {
      const name = jsonLdAuthorName(item);
      if (name) return name;
    }
    return null;
  }
  if (typeof author === "object") {
    const obj = author as Record<string, unknown>;
    if (typeof obj.name === "string") return cleanAuthor(obj.name);
    if (Array.isArray(obj.name)) {
      const first = obj.name.find((item) => typeof item === "string") as string | undefined;
      if (first) return cleanAuthor(first);
    }
  }
  return null;
}

function jsonLdImageUrl(image: unknown): string | null {
  if (!image) return null;
  if (typeof image === "string") return image;
  if (Array.isArray(image)) {
    for (const item of image) {
      const found = jsonLdImageUrl(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof image === "object") {
    const obj = image as Record<string, unknown>;
    for (const key of ["url", "contentUrl", "thumbnailUrl", "@id"]) {
      if (typeof obj[key] === "string") return obj[key] as string;
    }
  }
  return null;
}

function collectJsonLdNodes(value: unknown, out: Record<string, unknown>[]): void {
  if (!value) return;
  if (Array.isArray(value)) {
    for (const item of value) collectJsonLdNodes(item, out);
    return;
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    out.push(obj);
    if (Array.isArray(obj["@graph"])) collectJsonLdNodes(obj["@graph"], out);
    for (const key of ["mainEntity", "mainEntityOfPage", "itemListElement"]) {
      if (obj[key] && typeof obj[key] === "object") collectJsonLdNodes(obj[key], out);
    }
  }
}

function extractJsonLdArticle(html: string): JsonLdArticle | null {
  const re = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  const articles: Array<Record<string, unknown>> = [];
  const others: Array<Record<string, unknown>> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const raw = m[1].trim();
    if (!raw) continue;
    const candidates = [raw, raw.replace(/^<!\[CDATA\[/, "").replace(/\]\]>$/, "").trim()];
    let parsed: unknown = null;
    for (const candidate of candidates) {
      try {
        parsed = JSON.parse(candidate);
        break;
      } catch {
        // try next
      }
    }
    if (!parsed) continue;
    const nodes: Record<string, unknown>[] = [];
    collectJsonLdNodes(parsed, nodes);
    for (const node of nodes) {
      const type = node["@type"];
      const types = Array.isArray(type) ? type.map(String) : [String(type ?? "")];
      const isArticle = types.some((t) =>
        /(article|blogposting|newsarticle|techarticle|report|scholarlyarticle|analysis|review)/i.test(t),
      );
      if (isArticle) articles.push(node);
      else others.push(node);
    }
  }
  const pool = articles.length > 0 ? articles : others;
  if (pool.length === 0) return null;
  let best: Record<string, unknown> = pool[0];
  let bestScore = -1;
  for (const node of pool) {
    let score = 0;
    if (typeof node.headline === "string") score += 2;
    if (typeof node.datePublished === "string") score += 2;
    if (typeof node.description === "string") score += 1;
    if (score > bestScore) {
      best = node;
      bestScore = score;
    }
  }
  if (bestScore <= 0) return null;
  return {
    headline: typeof best.headline === "string" ? best.headline : typeof best.name === "string" ? best.name : undefined,
    description: typeof best.description === "string" ? best.description : undefined,
    image: best.image ?? best.thumbnailUrl,
    datePublished: typeof best.datePublished === "string" ? best.datePublished : typeof best.dateCreated === "string" ? best.dateCreated : undefined,
    dateCreated: typeof best.dateCreated === "string" ? best.dateCreated : undefined,
    author: best.author ?? best.creator,
  };
}

function stripSiteSuffix(title: string): string {
  const separators = [" | ", " – ", " — ", " - ", " :: "];
  const brandWords =
    /(blog|engineering|tech|technology|news|github|netflix|uber|stripe|airbnb|meta|doordash|linkedin|pinterest|instacart|databricks|openai|apple|aws|amazon|microsoft|lyft|grab|canva|supabase|vercel|ramp|linear|fly\.io|shopify|slack|discord|dropbox|google|deepmind|medium|research)/i;
  for (const sep of separators) {
    const idx = title.lastIndexOf(sep);
    if (idx > 8) {
      const suffix = title.slice(idx + sep.length).trim();
      if (suffix.length <= 45 && brandWords.test(suffix)) {
        return title.slice(0, idx).trim();
      }
    }
  }
  return title;
}

function stripPageChrome(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ")
    .replace(/<template\b[\s\S]*?<\/template>/gi, " ")
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
}

function goodParagraphs(html: string): string[] {
  const paragraphs: string[] = [];
  const re = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const text = collapseWhitespace(stripHtml(m[1]));
    if (text.length < 40) continue;
    if (BOILERPLATE_RE.test(text)) continue;
    if (/^(image|figure|photo|credit|caption):/i.test(text) && text.length < 80) continue;
    paragraphs.push(text);
  }
  return paragraphs;
}

function extractArticleTextAndExcerpt(html: string): { bodyText: string; firstParagraph: string } {
  const cleaned = stripPageChrome(html);
  let bestText = "";
  const articleRe = /<article\b[^>]*>([\s\S]*?)<\/article>/gi;
  let m: RegExpExecArray | null;
  while ((m = articleRe.exec(cleaned))) {
    const paragraphs = goodParagraphs(m[1]);
    const text = paragraphs.join(" ");
    if (text.length > bestText.length) bestText = text;
  }
  if (countWords(bestText) >= 90) {
    const paras = goodParagraphs(cleaned);
    const first = paras.find((p) => p.length >= 80 && bestText.includes(p)) ?? paras[0] ?? "";
    return { bodyText: bestText, firstParagraph: first };
  }
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(cleaned);
  const body = bodyMatch ? bodyMatch[1] : cleaned;
  const withoutNav = body
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, " ")
    .replace(/<header\b[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer\b[\s\S]*?<\/footer>/gi, " ")
    .replace(/<aside\b[\s\S]*?<\/aside>/gi, " ")
    .replace(/<form\b[\s\S]*?<\/form>/gi, " ");
  const paragraphs = goodParagraphs(withoutNav);
  const filtered = paragraphs.filter((p) => countWords(p) >= 8 && p.length <= 4000);
  const text = filtered.join(" ");
  const first = filtered.find((p) => p.length >= 100) ?? filtered[0] ?? "";
  return { bodyText: text, firstParagraph: first };
}

function extractTimeElement(html: string): string | null {
  const re = /<time\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  let fallback: string | null = null;
  while ((m = re.exec(html))) {
    const attrs = parseAttrs(m[0]);
    const raw = attrs.datetime || "";
    if (!raw) continue;
    const iso = parseDateToIso(raw);
    if (!iso) continue;
    if (attrs.pubdate !== undefined || attrs.itemprop === "datePublished" || attrs.class?.includes("published")) return iso;
    if (!fallback) fallback = iso;
  }
  return fallback;
}

/** Target of a `<meta http-equiv="refresh">` stub page (e.g. githubengineering.com redirects). */
export function extractMetaRefreshUrl(html: string, pageUrl: string): string | null {
  const metaRe = /<meta\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = metaRe.exec(html))) {
    const attrs = parseAttrs(m[0]);
    if ((attrs["http-equiv"] ?? "").toLowerCase() !== "refresh") continue;
    const urlMatch = /url\s*=\s*([^;]+)$/i.exec((attrs.content ?? "").trim());
    const target = urlMatch?.[1]?.trim().replace(/^['"]|['"]$/g, "");
    if (target) return resolveUrl(target, pageUrl);
  }
  return null;
}

export function extractPageData(html: string, pageUrl: string): PageData {
  const meta = extractMetaMap(html);
  const jsonLd = extractJsonLdArticle(html);

  // Title
  const titleTagMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const titleTag = titleTagMatch ? cleanTitle(titleTagMatch[1]) : "";
  const rawTitle =
    cleanTitle(meta.get("og:title") ?? "") ||
    cleanTitle(meta.get("twitter:title") ?? "") ||
    cleanTitle(jsonLd?.headline ?? "") ||
    titleTag;
  let title = rawTitle ? stripSiteSuffix(rawTitle) : "";
  if (title && (title.length < 3 || CHALLENGE_TITLES.test(title))) title = "";

  // Body
  const { bodyText, firstParagraph } = extractArticleTextAndExcerpt(html);
  const wordCountRaw = countWords(bodyText);
  const wordCount = wordCountRaw >= 120 ? wordCountRaw : null;
  const readingMinutes = wordCount ? Math.max(1, Math.round(wordCount / 220)) : null;

  // Description / excerpt
  const metaDescription =
    meta.get("og:description") ||
    meta.get("twitter:description") ||
    meta.get("description") ||
    meta.get("sailthru.description") ||
    "";
  const jsonDescription = jsonLd?.description ?? "";
  const rawDescription =
    cleanExcerptText(metaDescription) || cleanExcerptText(jsonDescription) || collapseWhitespace(firstParagraph);
  const excerpt = capExcerpt(rawDescription, 360);
  const description = excerpt;

  // Image
  const imageCandidates = [
    meta.get("og:image"),
    meta.get("og:image:secure_url"),
    meta.get("og:image:url"),
    meta.get("twitter:image"),
    meta.get("twitter:image:src"),
    meta.get("image"),
    jsonLdImageUrl(jsonLd?.image),
  ];
  let imageUrl: string | null = null;
  for (const candidate of imageCandidates) {
    if (!candidate) continue;
    const resolved = resolveUrl(candidate, pageUrl);
    if (resolved && isLikelyImageUrl(resolved)) {
      imageUrl = resolved;
      break;
    }
  }
  if (!imageUrl) {
    const linkRe = /<link\b[^>]*>/gi;
    let m: RegExpExecArray | null;
    while ((m = linkRe.exec(html))) {
      const attrs = parseAttrs(m[0]);
      if ((attrs.rel ?? "").toLowerCase() === "image_src" && attrs.href) {
        const resolved = resolveUrl(attrs.href, pageUrl);
        if (resolved && isLikelyImageUrl(resolved)) {
          imageUrl = resolved;
          break;
        }
      }
    }
  }

  // Published date
  const dateKeys = [
    "article:published_time",
    "article:published",
    "datepublished",
    "date",
    "pubdate",
    "publish-date",
    "publishdate",
    "dc.date.issued",
    "dc.date",
    "og:published_time",
    "parsely-pub-date",
    "sailthru.date",
    "citation_publication_date",
    "citation_date",
    "article:modified_time",
    "og:updated_time",
  ];
  let publishedAt: string | null = null;
  for (const key of dateKeys) {
    const value = meta.get(key);
    if (!value) continue;
    const iso = parseDateToIso(value);
    if (iso) {
      publishedAt = iso;
      break;
    }
  }
  if (!publishedAt && jsonLd?.datePublished) publishedAt = parseDateToIso(jsonLd.datePublished);
  if (!publishedAt && jsonLd?.dateCreated) publishedAt = parseDateToIso(jsonLd.dateCreated);
  if (!publishedAt) publishedAt = extractTimeElement(html);
  if (!publishedAt) {
    // Display-date bylines ("February 27, 2025"). Some publishers (OpenAI,
    // Uber) expose no machine-readable date at all; the date only appears
    // as visible text in the hero or in embedded page props.
    const humanRe =
      /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?[ \t]+\d{1,2},?[ \t]+\d{4}\b/;
    // A display date in the future is not a byline (e.g. a pricing-change
    // effective date on a landing page — Sakana's /fugu page announces new
    // rates "From Jan 5, 2027", which was scraped as its publish date and
    // rendered as "Today" forever). Allow 48h for date-only timestamps,
    // which parseHumanDate anchors at UTC noon of the local calendar day.
    const plausibleHumanDate = (raw: string): string | null => {
      const iso = parseHumanDate(raw.replace(/\./g, ""));
      if (!iso) return null;
      return Date.parse(iso) <= Date.now() + 48 * 60 * 60 * 1000 ? iso : null;
    };
    const propsIdx = html.indexOf("publicationDateText");
    if (propsIdx >= 0) {
      const m = html.slice(propsIdx, propsIdx + 160).match(humanRe);
      if (m) publishedAt = plausibleHumanDate(m[0]);
    }
    if (!publishedAt) {
      const hero = html
        .slice(0, 150_000)
        .match(new RegExp(`<p[^>]*>\\s*(${humanRe.source})\\s*</p>`, "i"));
      if (hero) publishedAt = plausibleHumanDate(hero[1]);
    }
    if (!publishedAt) {
      // Take the first *plausible* date in the body, not necessarily the
      // first date-like string: event/pricing/deadline dates near the top
      // of a page routinely precede any byline date.
      for (const m of bodyText.slice(0, 2500).matchAll(new RegExp(humanRe.source, "g"))) {
        publishedAt = plausibleHumanDate(m[0]);
        if (publishedAt) break;
      }
    }
  }
  if (!publishedAt) publishedAt = extractDateFromUrl(pageUrl);

  // Author
  let author: string | null = null;
  const metaAuthor = meta.get("author") || meta.get("article:author") || meta.get("parsely-author") || "";
  if (metaAuthor && !/^https?:\/\//i.test(metaAuthor.trim())) author = cleanAuthor(metaAuthor);
  if (!author && jsonLd?.author) author = jsonLdAuthorName(jsonLd.author);
  if (!author) {
    const bylineMatch = /<a\b[^>]*rel=["']author["'][^>]*>([\s\S]*?)<\/a>/i.exec(html);
    if (bylineMatch) author = cleanAuthor(stripHtml(bylineMatch[1]));
  }
  if (!author) {
    const bylineMatch = /<(?:span|div|p)\b[^>]*class=["'][^"']*(?:author|byline)[^"']*["'][^>]*>([\s\S]*?)<\/(?:span|div|p)>/i.exec(html);
    if (bylineMatch) {
      const text = collapseWhitespace(stripHtml(bylineMatch[1])).replace(/^by\s+/i, "");
      if (text && text.length <= 90 && !BOILERPLATE_RE.test(text)) author = cleanAuthor(text);
    }
  }

  return {
    title: title || null,
    description,
    excerpt,
    imageUrl,
    publishedAt,
    author: author || null,
    wordCount,
    readingMinutes,
  };
}

export function decodeStripped(input: string): string {
  return collapseWhitespace(decodeEntities(stripHtmlPreserveBreaks(input)));
}

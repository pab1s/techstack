import { createHash } from "node:crypto";

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ensp: " ",
  emsp: " ",
  thinsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  sbquo: "‚",
  ldquo: "“",
  rdquo: "”",
  bdquo: "„",
  laquo: "«",
  raquo: "»",
  lsaquo: "‹",
  rsaquo: "›",
  bull: "•",
  middot: "·",
  copy: "©",
  reg: "®",
  trade: "™",
  deg: "°",
  plusmn: "±",
  times: "×",
  divide: "÷",
  frac12: "½",
  frac14: "¼",
  frac34: "¾",
  sup1: "¹",
  sup2: "²",
  sup3: "³",
  micro: "µ",
  para: "¶",
  sect: "§",
  cent: "¢",
  pound: "£",
  euro: "€",
  yen: "¥",
  dollar: "$",
  larr: "←",
  uarr: "↑",
  rarr: "→",
  darr: "↓",
  harr: "↔",
  rArr: "⇒",
  lArr: "⇐",
  hArr: "⇔",
  infin: "∞",
  ne: "≠",
  le: "≤",
  ge: "≥",
  asymp: "≈",
  equiv: "≡",
  sum: "∑",
  prod: "∏",
  radic: "√",
  minus: "−",
  lowast: "∗",
  sdot: "⋅",
  star: "☆",
  hearts: "♥",
  check: "✓",
  cross: "✗",
  aacute: "á",
  agrave: "à",
  acirc: "â",
  auml: "ä",
  atilde: "ã",
  aring: "å",
  aelig: "æ",
  ccedil: "ç",
  eacute: "é",
  egrave: "è",
  ecirc: "ê",
  euml: "ë",
  iacute: "í",
  igrave: "ì",
  icirc: "î",
  iuml: "ï",
  ntilde: "ñ",
  oacute: "ó",
  ograve: "ò",
  ocirc: "ô",
  ouml: "ö",
  otilde: "õ",
  oslash: "ø",
  uacute: "ú",
  ugrave: "ù",
  ucirc: "û",
  uuml: "ü",
  yacute: "ý",
  szlig: "ß",
  Aacute: "Á",
  Agrave: "À",
  Acirc: "Â",
  Auml: "Ä",
  Atilde: "Ã",
  Aring: "Å",
  AElig: "Æ",
  Ccedil: "Ç",
  Eacute: "É",
  Egrave: "È",
  Ecirc: "Ê",
  Euml: "Ë",
  Iacute: "Í",
  Igrave: "Ì",
  Icirc: "Î",
  Iuml: "Ï",
  Ntilde: "Ñ",
  Oacute: "Ó",
  Ograve: "Ò",
  Ocirc: "Ô",
  Ouml: "Ö",
  Otilde: "Õ",
  Oslash: "Ø",
  Uacute: "Ú",
  Ugrave: "Ù",
  Ucirc: "Û",
  Uuml: "Ü",
  Yacute: "Ý",
  prime: "′",
  Prime: "″",
  permil: "‰",
  dagger: "†",
  Dagger: "‡",
  oline: "‾",
  frasl: "⁄",
  weierp: "℘",
  image: "ℑ",
  real: "ℜ",
  alefsym: "ℵ",
  crarr: "↵",
  forall: "∀",
  part: "∂",
  exist: "∃",
  empty: "∅",
  nabla: "∇",
  isin: "∈",
  notin: "∉",
  ni: "∋",
  and: "∧",
  or: "∨",
  cap: "∩",
  cup: "∪",
  int: "∫",
  there4: "∴",
  sim: "∼",
  cong: "≅",
  sub: "⊂",
  sup: "⊃",
  nsub: "⊄",
  sube: "⊆",
  supe: "⊇",
  oplus: "⊕",
  otimes: "⊗",
  perp: "⊥",
  loz: "◊",
  spades: "♠",
  clubs: "♣",
  diams: "♦",
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  epsilon: "ε",
  zeta: "ζ",
  eta: "η",
  theta: "θ",
  iota: "ι",
  kappa: "κ",
  lambda: "λ",
  mu: "μ",
  nu: "ν",
  xi: "ξ",
  omicron: "ο",
  pi: "π",
  rho: "ρ",
  sigma: "σ",
  tau: "τ",
  upsilon: "υ",
  phi: "φ",
  chi: "χ",
  psi: "ψ",
  omega: "ω",
  Alpha: "Α",
  Beta: "Β",
  Gamma: "Γ",
  Delta: "Δ",
  Epsilon: "Ε",
  Zeta: "Ζ",
  Eta: "Η",
  Theta: "Θ",
  Iota: "Ι",
  Kappa: "Κ",
  Lambda: "Λ",
  Mu: "Μ",
  Nu: "Ν",
  Xi: "Ξ",
  Omicron: "Ο",
  Pi: "Π",
  Rho: "Ρ",
  Sigma: "Σ",
  Tau: "Τ",
  Upsilon: "Υ",
  Phi: "Φ",
  Chi: "Χ",
  Psi: "Ψ",
  Omega: "Ω",
};

export function decodeEntities(input: string): string {
  if (!input) return "";
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]{1,31});/g, (match, body: string) => {
    if (body.startsWith("#")) {
      const isHex = body[1] === "x" || body[1] === "X";
      const code = Number.parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return match;
      try {
        return String.fromCodePoint(code);
      } catch {
        return match;
      }
    }
    const named = NAMED_ENTITIES[body] ?? NAMED_ENTITIES[body.toLowerCase()];
    return named !== undefined ? named : match;
  });
}

export function stripCdata(input: string): string {
  return input.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}

export function collapseWhitespace(input: string): string {
  return input
    .replace(/[\u00a0\u1680\u2000-\u200d\u202f\u205f\u3000\ufeff]/g, " ")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripHtml(input: string): string {
  if (!input) return "";
  let text = stripCdata(input);
  text = text
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  text = text.replace(
    /<\/?(p|div|br|hr|li|ul|ol|h[1-6]|tr|td|th|table|thead|tbody|blockquote|section|article|header|footer|figure|figcaption|pre|aside|nav|main|form)\b[^>]*>/gi,
    " ",
  );
  text = text.replace(/<[^>]+>/g, " ");
  text = decodeEntities(text);
  return collapseWhitespace(text);
}

export function stripHtmlPreserveBreaks(input: string): string {
  if (!input) return "";
  let text = stripCdata(input);
  text = text
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|blockquote|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  text = decodeEntities(text);
  return text
    .split("\n")
    .map((line) => collapseWhitespace(line))
    .filter(Boolean)
    .join(" ");
}

export function cleanTitle(input: string): string {
  let text = stripCdata(input ?? "");
  if (/<[a-z!/]/i.test(text)) text = stripHtml(text);
  else text = decodeEntities(text);
  return collapseWhitespace(text).replace(/^[#*\-\s]+/, "").slice(0, 300);
}

export function cleanAuthor(input: string | null | undefined): string | null {
  if (!input) return null;
  let text = stripHtml(stripCdata(input)).replace(/^by\s+/i, "").trim();
  text = text.replace(/^mailto:/i, "");
  if (!text) return null;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
    text = text.split("@")[0];
  }
  if (text.length > 90) text = text.slice(0, 90).trim();
  return text || null;
}

export function capExcerpt(input: string, max = 360): string {
  const text = collapseWhitespace(input);
  if (!text) return "";
  if (text.length <= max) return text;
  let cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  if (lastSpace > max * 0.55) cut = cut.slice(0, lastSpace);
  cut = cut.replace(/[\s,;:\-–—/]+$/g, "");
  return `${cut}…`;
}

export function looksLikeCssText(text: string): boolean {
  const head = text.trim().slice(0, 400);
  if (!head) return false;
  if (!/[{}]/.test(head)) return false;
  if (/^\s*(@media|@supports|@font-face)/i.test(head)) return true;
  if (/^\s*[.#]?[a-zA-Z][a-zA-Z0-9_-]*\s*(?:,[^{}]{0,200})?\{[^{}]{0,300}\}/.test(head)) return true;
  if (/^\s*\.wp-block/.test(head)) return true;
  return head.indexOf("{") >= 0 && head.indexOf("{") < 120 && head.indexOf("}") > head.indexOf("{") && !/[.!?]\s+[A-Z]/.test(head.slice(0, head.indexOf("{")));
}

export function firstMeaningfulParagraph(html: string, minLength = 70): string {
  if (!html) return "";
  const cleaned = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  const re = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let m: RegExpExecArray | null;
  let fallback = "";
  while ((m = re.exec(cleaned))) {
    const text = stripHtml(m[1]);
    if (!text || text.length < Math.min(minLength, 40)) continue;
    if (looksLikeCssText(text)) continue;
    if (/^(by|written by|author:)\s+/i.test(text) && text.length < 140) continue;
    if (text.length >= minLength) return text;
    if (!fallback) fallback = text;
  }
  return fallback;
}

export function cleanExcerptText(html: string): string {
  let text = stripHtml(html);
  if (looksLikeCssText(text)) {
    const brace = text.lastIndexOf("}", 1500);
    if (brace > 0) {
      const rest = text.slice(brace + 1).trim();
      if (rest.length > 30 && !looksLikeCssText(rest)) text = rest;
      else return "";
    }
  }
  text = text
    .replace(/\s*The post .{0,240}? appeared first on .{0,120}$/i, "")
    .replace(/\s*(Continue reading|Read more|Read the full (story|article|post))\s*[.…→»]*$/i, "")
    .replace(/\s*\[(…|\.\.\.)\]\s*$/g, "…")
    .replace(/\s+…/g, "…")
    .trim();
  return text;
}

export function countWords(text: string): number {
  if (!text) return 0;
  const matches = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-_./+#]*/gu);
  return matches ? matches.length : 0;
}

export function sha1Hex(input: string): string {
  return createHash("sha1").update(input, "utf8").digest("hex");
}

export function slugifyTitle(input: string): string {
  const ascii = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii || "post";
}

/** Deterministic slug: readable title slug + first 8 hex of sha1(normalized canonical URL). */
export function buildPostSlug(title: string, canonicalUrl: string): string {
  const hash = sha1Hex(normalizeCanonicalUrl(canonicalUrl) ?? canonicalUrl);
  const suffix = `-${hash.slice(0, 8)}`;
  let base = slugifyTitle(title).slice(0, 72);
  base = base.replace(/-+$/g, "");
  if (!base) base = "post";
  const maxBase = 80 - suffix.length;
  if (base.length > maxBase) base = base.slice(0, maxBase).replace(/-+$/g, "");
  return `${base}${suffix}`;
}

const MEDIUM_HOSTS = new Set([
  "medium.com",
  "netflixtechblog.com",
  "eng.lyft.com",
  "tech.instacart.com",
  "eng.uber.com",
]);

function isMediumHost(host: string): boolean {
  return MEDIUM_HOSTS.has(host) || host.endsWith(".medium.com");
}

const TRACKING_PARAMS = new Set([
  "fbclid",
  "gclid",
  "dclid",
  "gbraid",
  "wbraid",
  "msclkid",
  "yclid",
  "mc_cid",
  "mc_eid",
  "igshid",
  "mkt_tok",
  "vero_id",
  "vero_conv",
  "_hsenc",
  "_hsmi",
  "oly_anon_id",
  "oly_enc_id",
  "ref",
  "ref_src",
  "ref_url",
  "source",
  "trk",
  "tracking_id",
  "spm",
  "si",
]);

/**
 * Canonical URL normalization:
 * - https scheme, lower-case host, strip www., strip default ports, strip fragment
 * - Medium-family hosts: drop all query parameters
 * - other hosts: drop utm_* and known tracking params, sort remaining params
 * - collapse slashes and strip trailing slash (except root)
 */
export function normalizeCanonicalUrl(raw: string | null | undefined, base?: string): string | null {
  if (!raw) return null;
  let input = decodeEntities(String(raw)).trim();
  if (!input) return null;
  if (/^\/\//.test(input)) input = `https:${input}`;
  if (base) {
    try {
      input = new URL(input, base).toString();
    } catch {
      return null;
    }
  }
  if (!/^https?:\/\//i.test(input)) {
    if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(input)) input = `https://${input}`;
    else return null;
  }
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  let host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("www.")) host = host.slice(4);
  if (!host || !host.includes(".")) return null;
  // URL already drops default ports; explicitly strip them if present anyway.
  const port = url.port && url.port !== "80" && url.port !== "443" ? `:${url.port}` : "";

  let pathname = url.pathname.replace(/\/{2,}/g, "/");
  if (!pathname) pathname = "/";
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/g, "");
  if (!pathname) pathname = "/";

  // Uber blog migrations: eng.uber.com/<slug> and blog.uber.com/<slug>
  // (including dated paths like /2012/09/20/<slug>) now live under
  // uber.com/us/en/blog/<slug>; the old hosts return 404.
  if (host === "eng.uber.com" || host === "blog.uber.com") {
    const segments = pathname.split("/").filter(Boolean);
    const slug = segments[segments.length - 1];
    if (slug) {
      host = "uber.com";
      pathname = `/us/en/blog/${slug}`;
    }
  } else if (host === "uber.com" && pathname.startsWith("/blog/")) {
    pathname = `/us/en/blog/${pathname.slice("/blog/".length)}`;
  }

  let search = "";
  if (isMediumHost(host)) {
    search = "";
  } else {
    const kept: Array<[string, string]> = [];
    for (const [key, value] of url.searchParams.entries()) {
      const lower = key.toLowerCase();
      if (lower.startsWith("utm_") || TRACKING_PARAMS.has(lower)) continue;
      kept.push([key, value]);
    }
    kept.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));
    const params = new URLSearchParams();
    for (const [key, value] of kept) params.append(key, value);
    const qs = params.toString();
    search = qs ? `?${qs}` : "";
  }

  const pathOut = pathname === "/" ? "/" : pathname;
  return `https://${host}${port}${pathOut}${search}`;
}

/** Dedupe key that equates /index.html and bare-directory URL variants. */
export function stripIndexHtmlSuffix(canonicalUrl: string): string {
  return canonicalUrl.replace(/\/index\.html$/i, "");
}

export function isRealArticleUrl(normalizedUrl: string): boolean {
  try {
    const u = new URL(normalizedUrl);
    const segments = u.pathname.split("/").filter(Boolean);
    return segments.length >= 1 && u.pathname !== "/";
  } catch {
    return false;
  }
}

function addAlias(set: Set<string>, raw: string): void {
  const normalized = normalizeCanonicalUrl(raw);
  if (normalized) set.add(normalized);
}

/**
 * Known URL aliases used when matching Hacker News stories to a post
 * (old hosts, custom Medium domains, blog platform migrations).
 */
export function hnAliasVariants(canonicalUrl: string): string[] {
  const base = normalizeCanonicalUrl(canonicalUrl);
  if (!base) return [];
  const set = new Set<string>([base]);
  const url = new URL(base);
  const host = url.hostname;
  const path = url.pathname;
  const rest = url.search;

  if (host === "github.blog") addAlias(set, `https://blog.github.com${path}${rest}`);
  if (host === "blog.github.com") addAlias(set, `https://github.blog${path}${rest}`);

  // Medium custom domains <-> medium.com/<publication>
  const mediumMap: Array<[string, string]> = [
    ["netflixtechblog.com", "/netflix-techblog"],
    ["eng.lyft.com", "/lyft-engineering"],
    ["tech.instacart.com", "/instacart-tech"],
    ["engineering.pinterest.com", "/pinterest-engineering"],
  ];
  for (const [mediumHost, prefix] of mediumMap) {
    if (host === mediumHost) {
      addAlias(set, `https://medium.com${prefix}${path}`);
    }
    if (host === "medium.com" && (path === prefix || path.startsWith(`${prefix}/`))) {
      const subPath = path.slice(prefix.length) || "/";
      addAlias(set, `https://${mediumHost}${subPath}`);
    }
  }
  // Additional Instacart alias
  if (host === "medium.com" && path.startsWith("/instacart-engineering/")) {
    addAlias(set, `https://tech.instacart.com/${path.slice("/instacart-engineering/".length)}`);
  }

  // Uber blog hosts / locale prefixes
  if (host === "uber.com" || host === "eng.uber.com") {
    let slugPath = "";
    const localeMatch = path.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:en\/)?blog\/(.+)$/i);
    if (host === "uber.com" && localeMatch) slugPath = localeMatch[1];
    if (host === "uber.com" && path.startsWith("/blog/")) slugPath = path.slice("/blog/".length);
    if (host === "eng.uber.com") slugPath = path.replace(/^\/+/, "");
    if (slugPath && !/^(engineering|category|author|tag|tags|search|feed)(\/|$)/i.test(slugPath)) {
      const cleanSlug = slugPath.replace(/\/+$/, "");
      addAlias(set, `https://uber.com/blog/${cleanSlug}`);
      addAlias(set, `https://eng.uber.com/${cleanSlug}`);
      addAlias(set, `https://www.uber.com/us/en/blog/${cleanSlug}/`);
    }
  }
  if (host === "blog.uber.com") {
    addAlias(set, `https://eng.uber.com/${path.replace(/^\/+/, "")}`);
  }

  // DoorDash engineering blog path migration
  if (host === "careersatdoordash.com") {
    if (path.startsWith("/blog/")) {
      addAlias(set, `https://careersatdoordash.com/engineering-blog/${path.slice("/blog/".length)}`);
    } else if (path.startsWith("/engineering-blog/")) {
      addAlias(set, `https://careersatdoordash.com/blog/${path.slice("/engineering-blog/".length)}`);
    }
  }

  // Discord blog migration
  if (host === "discord.com" && path.startsWith("/blog/")) {
    const slug = path.slice("/blog/".length);
    if (slug && slug !== "rss.xml") addAlias(set, `https://blog.discord.com/${slug}`);
  }
  if (host === "blog.discord.com") {
    addAlias(set, `https://discord.com/blog/${path.replace(/^\/+/, "")}`);
  }

  // Netflix old medium path
  if (host === "netflixtechblog.com" || host === "medium.com") {
    // already handled above; also cover medium.com/netflix-techblog/ vs netflixtechblog.com
  }

  // Mailchimp/Cloudflare "new.blog" host
  if (host === "new.blog.cloudflare.com") addAlias(set, `https://blog.cloudflare.com/${path.replace(/^\/+/, "")}`);

  return Array.from(set);
}

export function urlMatchesHnStory(candidateUrl: string | null | undefined, postCanonicalUrl: string): boolean {
  const normalizedCandidate = normalizeCanonicalUrl(candidateUrl);
  if (!normalizedCandidate || !isRealArticleUrl(normalizedCandidate)) return false;
  const aliases = hnAliasVariants(postCanonicalUrl);
  if (aliases.includes(normalizedCandidate)) return true;
  // Some HN submissions point at http only sites; normalizeCanonicalUrl already upgrades scheme.
  return false;
}

export function parseDateToIso(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let value = stripCdata(String(raw));
  value = decodeEntities(value).replace(/\s+/g, " ").trim();
  if (!value) return null;
  let date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    // Try a few common fixups: trailing timezone abbreviations, missing space before offset.
    const fixed = value
      .replace(/\b(EST|EDT|CST|CDT|MST|MDT|PST|PDT)\b/gi, (m) => m.toUpperCase())
      .replace(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}:\d{2})/, "$1-$2-$3T$4");
    date = new Date(fixed);
  }
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getUTCFullYear();
  if (year < 1990 || year > 2100) return null;
  return date.toISOString();
}

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/** Parses display dates like "Dec 1, 2026" as UTC noon, falling back to generic parsing. */
export function parseHumanDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = decodeEntities(String(raw)).replace(/\s+/g, " ").trim();
  const m = text.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m) {
    const month = MONTHS[m[1].toLowerCase()];
    if (month !== undefined) {
      const day = Number.parseInt(m[2], 10);
      const year = Number.parseInt(m[3], 10);
      if (day >= 1 && day <= 31 && year >= 1990 && year <= 2100) {
        return new Date(Date.UTC(year, month, day, 12, 0, 0)).toISOString();
      }
    }
  }
  const fromUrl = extractDateFromUrl(text);
  if (fromUrl) return fromUrl;
  return parseDateToIso(text);
}

export function extractDateFromUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const path = u.pathname;
    let m = path.match(/\/(20\d{2})\/(\d{1,2})\/(\d{1,2})(?:\/|$)/);
    if (m) {
      const iso = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12)).toISOString();
      if (!Number.isNaN(new Date(iso).getTime())) return iso;
    }
    m = path.match(/\/(20\d{2})\/(\d{1,2})(?:\/|$)/);
    if (m) {
      const month = Number(m[2]);
      if (month >= 1 && month <= 12) {
        return new Date(Date.UTC(Number(m[1]), month - 1, 1, 12)).toISOString();
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function parseAttrs(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(tag))) {
    const key = match[1].toLowerCase();
    if (key === "tag") continue;
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    attrs[key] = decodeEntities(value);
  }
  return attrs;
}

export function isLikelyImageUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    const path = u.pathname.toLowerCase();
    if (/(doubleclick|googleadservices|googlesyndication|scorecardresearch|quantserve|feedburner|feedblitz|pixel|spacer|1x1|blank\.gif)/.test(`${host}${path}`)) {
      return false;
    }
    if (path.endsWith(".svg")) return false;
    return true;
  } catch {
    return false;
  }
}

export function resolveUrl(raw: string | null | undefined, base: string): string | null {
  if (!raw) return null;
  const value = decodeEntities(raw).trim();
  if (!value) return null;
  try {
    return new URL(value, base).toString();
  } catch {
    return null;
  }
}

export function extractFirstImageFromHtml(html: string, baseUrl: string): string | null {
  if (!html) return null;
  const withoutCode = html.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ");
  const imgTags = withoutCode.match(/<img\b[^>]*>/gi) ?? [];
  for (const tag of imgTags) {
    const attrs = parseAttrs(tag);
    const candidate =
      attrs["src"] ||
      attrs["data-src"] ||
      attrs["data-lazy-src"] ||
      attrs["data-original"] ||
      attrs["data-delayed-url"] ||
      "";
    if (!candidate) continue;
    if (/^data:/i.test(candidate)) continue;
    const resolved = resolveUrl(candidate, baseUrl);
    if (resolved && isLikelyImageUrl(resolved)) return resolved;
  }
  return null;
}

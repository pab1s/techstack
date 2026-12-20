import { TOPIC_BY_SLUG, TOPIC_SEEDS } from "../catalog";
import { escapeRegExp } from "./text";

type CompiledKeyword = {
  regex: RegExp;
  weight: number;
};

type CompiledTopic = {
  slug: string;
  keywords: CompiledKeyword[];
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[\u00a0\u200b\u200c\u200d]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function keywordWeight(keyword: string): number {
  const words = keyword.trim().split(/\s+/).filter(Boolean);
  let weight = 1 + Math.min(1.5, Math.max(0, words.length - 1) * 0.6);
  if (/[.\-/]/.test(keyword)) weight += 0.25;
  if (keyword.length >= 10) weight += 0.2;
  return weight;
}

function compileKeyword(keyword: string): CompiledKeyword | null {
  const normalized = normalize(keyword);
  if (!normalized) return null;
  const pattern = `(?<![a-z0-9])${escapeRegExp(normalized)}(?![a-z0-9])`;
  return {
    regex: new RegExp(pattern, "g"),
    weight: keywordWeight(normalized),
  };
}

const COMPILED_TOPICS: CompiledTopic[] = TOPIC_SEEDS.map((topic) => {
  const seen = new Set<string>();
  const keywords: CompiledKeyword[] = [];
  for (const keyword of topic.keywords) {
    const key = normalize(keyword);
    if (seen.has(key)) continue;
    seen.add(key);
    const compiled = compileKeyword(keyword);
    if (compiled) keywords.push(compiled);
  }
  return { slug: topic.slug, keywords };
});

function countMatches(text: string, regex: RegExp, cap = 4): number {
  if (!text) return 0;
  regex.lastIndex = 0;
  let count = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text))) {
    count += 1;
    if (count >= cap) break;
    if (match.index === regex.lastIndex) regex.lastIndex += 1;
  }
  regex.lastIndex = 0;
  return count;
}

const FALLBACK_TOPICS = ["systems", "backend", "ai-ml", "culture"];

export function assignTopics(input: {
  title: string;
  excerpt: string;
  categories?: string[];
  defaultTopics: string[];
}): string[] {
  const titleText = normalize(input.title);
  const excerptText = normalize(input.excerpt);
  const categoryText = normalize((input.categories ?? []).join(" "));

  const scored: Array<{ slug: string; score: number }> = [];
  for (const topic of COMPILED_TOPICS) {
    let score = 0;
    for (const keyword of topic.keywords) {
      const titleCount = countMatches(titleText, keyword.regex, 3);
      const excerptCount = countMatches(excerptText, keyword.regex, 4);
      const categoryCount = countMatches(categoryText, keyword.regex, 3);
      if (titleCount === 0 && excerptCount === 0 && categoryCount === 0) continue;
      score += titleCount * 3.5 * keyword.weight;
      score += excerptCount * 1.0 * keyword.weight;
      score += categoryCount * 2.2 * keyword.weight;
    }
    if (score > 0) scored.push({ slug: topic.slug, score });
  }

  scored.sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
  const topScore = scored[0]?.score ?? 0;
  const threshold = Math.max(1.5, topScore * 0.22);
  const selected: string[] = [];
  const add = (slug: string | undefined | null) => {
    if (!slug || selected.includes(slug) || selected.length >= 3) return;
    const topic = TOPIC_BY_SLUG.get(slug);
    if (!topic) return;
    selected.push(slug);
  };

  for (const item of scored) {
    if (selected.length >= 3) break;
    if (item.score >= threshold) add(item.slug);
  }
  if (selected.length === 0 && scored.length > 0) add(scored[0].slug);

  // Fill from publication defaults until we have at least 2 topics.
  for (const slug of input.defaultTopics ?? []) {
    if (selected.length >= 2) break;
    add(slug);
  }
  for (const slug of FALLBACK_TOPICS) {
    if (selected.length >= 2) break;
    add(slug);
  }
  for (const slug of FALLBACK_TOPICS) {
    if (selected.length >= 1) break;
    add(slug);
  }

  return selected.slice(0, 3);
}

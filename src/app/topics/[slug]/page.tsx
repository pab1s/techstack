import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Clock3,
  Flame,
  Search,
  SearchX,
  X,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getFeed, getTopicBySlug, getTopics } from "@/lib/queries";
import type { FeedSort, PopularWindow } from "@/lib/types";
import { cn } from "@/lib/format";
import { TopicIcon } from "@/components/ui/TopicIcon";
import { EmptyState, PostList } from "@/components/explore/PostList";
import { Pagination, buildHref } from "@/components/explore/Pagination";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

const WINDOWS: Array<{ value: PopularWindow; label: string }> = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
];

const WINDOW_VALUES = new Set<string>(WINDOWS.map((item) => item.value));

type TopicPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function parsePage(raw: string): number {
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(500, Math.max(1, parsed));
}

export async function generateMetadata({ params }: TopicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const topic = getTopicBySlug(slug);
  if (!topic) return { title: "Topic not found" };
  return {
    title: `${topic.name} — Topics`,
    description: topic.description,
  };
}

export default async function TopicPage({ params, searchParams }: TopicPageProps) {
  const [{ slug }, sp, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  const topic = getTopicBySlug(slug);
  if (!topic) notFound();

  const viewerId = user?.id ?? null;
  const isAuthenticated = Boolean(viewerId);

  const sort: FeedSort = firstParam(sp.sort) === "popular" ? "popular" : "latest";
  const rawWindow = firstParam(sp.window);
  const window: PopularWindow = WINDOW_VALUES.has(rawWindow)
    ? (rawWindow as PopularWindow)
    : "month";
  const page = parsePage(firstParam(sp.page));
  const q = firstParam(sp.q).trim().slice(0, 120);

  const feed = getFeed(
    {
      sort,
      window: sort === "popular" ? window : undefined,
      q: q || undefined,
      page,
      limit: PAGE_SIZE,
    },
    viewerId,
    { kind: "topic", slug },
  );

  const path = `/topics/${topic.slug}`;
  const baseParams = {
    sort: sort === "popular" ? "popular" : undefined,
    window: sort === "popular" && window !== "month" ? window : undefined,
    q: q || undefined,
  };
  const paginationParams = {
    sort: baseParams.sort,
    window: baseParams.window,
    q: baseParams.q,
  };

  const latestHref = buildHref(path, { q: q || undefined });
  const popularHref = buildHref(path, {
    sort: "popular",
    window: window !== "month" ? window : undefined,
    q: q || undefined,
  });

  const otherTopics = getTopics().filter((item) => item.slug !== topic.slug);
  const isFiltered = Boolean(q);

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
        <Link href="/topics" className="font-semibold text-muted transition-colors hover:text-ink">
          Topics
        </Link>
        <span className="text-faint" aria-hidden="true">
          /
        </span>
        <span className="font-semibold text-ink">{topic.name}</span>
      </nav>

      <header className="relative mt-4 overflow-hidden rounded-[28px] border border-line bg-card shadow-[0_1px_0_rgba(255,255,255,0.7)_inset]">
        <div
          className="absolute inset-x-0 top-0 h-1.5"
          style={{ backgroundColor: topic.accent }}
          aria-hidden="true"
        />
        <div className="p-5 pt-7 sm:p-8 sm:pt-9 lg:p-10 lg:pt-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            <span
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px] border sm:h-[72px] sm:w-[72px] sm:rounded-[22px]"
              style={{
                backgroundColor: `color-mix(in srgb, ${topic.accent} 12%, #fbf9f4)`,
                borderColor: `color-mix(in srgb, ${topic.accent} 24%, #e2dbce)`,
                color: topic.accent,
              }}
              aria-hidden="true"
            >
              <TopicIcon icon={topic.icon} className="h-8 w-8" strokeWidth={1.7} />
            </span>

            <div className="min-w-0 flex-1">
              <p className="eyebrow text-ember">Topic</p>
              <h1 className="mt-2 font-serif text-[38px] font-medium leading-[0.96] tracking-[-0.04em] text-ink sm:text-[48px] lg:text-[56px]">
                {topic.name}
              </h1>
              {topic.description ? (
                <p className="mt-3 max-w-[62ch] text-[15.5px] leading-[1.7] text-ink-soft">
                  {topic.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-line pt-5">
            <span className="inline-flex items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">
              <span
                className="h-[3px] w-7 rounded-full"
                style={{ backgroundColor: topic.accent }}
                aria-hidden="true"
              />
              {topic.postCount} {topic.postCount === 1 ? "post" : "posts"} tagged
            </span>
            <Link
              href={`/search?q=${encodeURIComponent(topic.name)}`}
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-soft transition-colors hover:text-ember"
            >
              Search all briefs in {topic.name}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="mt-6 rounded-[24px] border border-line bg-card/70 p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sort posts">
            <Link
              href={latestHref}
              aria-current={sort === "latest" ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-[12.5px] font-semibold transition-colors",
                sort === "latest"
                  ? "border-ink bg-ink text-cream"
                  : "border-line bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
              )}
            >
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              Latest
            </Link>
            <Link
              href={popularHref}
              aria-current={sort === "popular" ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-[12.5px] font-semibold transition-colors",
                sort === "popular"
                  ? "border-ink bg-ink text-cream"
                  : "border-line bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
              )}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Popular
            </Link>
          </div>

          <form action={path} method="get" role="search" className="relative w-full lg:max-w-[300px]">
            {sort === "popular" ? <input type="hidden" name="sort" value="popular" /> : null}
            {sort === "popular" && window !== "month" ? (
              <input type="hidden" name="window" value={window} />
            ) : null}
            <label htmlFor="topic-search" className="sr-only">
              Search within {topic.name}
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
              aria-hidden="true"
            />
            <input
              id="topic-search"
              type="search"
              name="q"
              defaultValue={q}
              placeholder={`Search in ${topic.name}…`}
              autoComplete="off"
              className="h-10 w-full rounded-full border border-line-strong bg-white/70 pl-10 pr-12 text-[13px] text-ink outline-none transition-colors placeholder:text-faint focus:border-ink/40 focus:bg-white"
            />
            <button
              type="submit"
              aria-label={`Search within ${topic.name}`}
              className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-ink text-cream transition-colors hover:bg-night-soft"
            >
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>

        {sort === "popular" ? (
          <div
            className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line pt-4"
            role="group"
            aria-label="Time window"
          >
            <span className="mr-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
              Window
            </span>
            {WINDOWS.map((item) => {
              const active = window === item.value;
              return (
                <Link
                  key={item.value}
                  href={buildHref(path, {
                    sort: "popular",
                    window: item.value !== "month" ? item.value : undefined,
                    q: q || undefined,
                  })}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "inline-flex h-7 items-center rounded-full border px-3 text-[11.5px] font-semibold transition-colors",
                    active
                      ? "border-ember bg-ember-soft text-ember-dark"
                      : "border-line bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Results */}
      <section aria-label={`Posts in ${topic.name}`} className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] text-muted">
            {isFiltered ? (
              <>
                <span className="font-semibold text-ink">{feed.total}</span>{" "}
                {feed.total === 1 ? "result" : "results"} for{" "}
                <span className="font-semibold text-ink">&ldquo;{q}&rdquo;</span> in {topic.name}
              </>
            ) : (
              <>
                <span className="font-semibold text-ink">{feed.total}</span>{" "}
                {feed.total === 1 ? "brief" : "briefs"}
                {topic.postCount !== feed.total ? ` of ${topic.postCount} tagged` : ""} ·{" "}
                {sort === "popular"
                  ? `Most discussed · ${WINDOWS.find((w) => w.value === window)?.label.toLowerCase()}`
                  : "Latest first"}
              </>
            )}
          </p>
          {isFiltered ? (
            <Link
              href={buildHref(path, {
                sort: baseParams.sort,
                window: baseParams.window,
              })}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-ink-soft transition-colors hover:text-ember"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear search
            </Link>
          ) : null}
        </div>

        {feed.posts.length > 0 ? (
          <>
            <PostList posts={feed.posts} isAuthenticated={isAuthenticated} />
            <Pagination
              page={page}
              total={feed.total}
              limit={PAGE_SIZE}
              path={path}
              params={paginationParams}
            />
          </>
        ) : (
          <EmptyState
            icon={<SearchX className="h-5 w-5" aria-hidden="true" />}
            title={isFiltered ? `No ${topic.name} briefs match that search` : "Nothing here yet"}
            action={
              <>
                {isFiltered ? (
                  <Link
                    href={buildHref(path, {
                      sort: baseParams.sort,
                      window: baseParams.window,
                    })}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[13px] font-semibold text-cream transition-colors hover:bg-night-soft"
                  >
                    Clear search
                  </Link>
                ) : null}
                {sort === "popular" || page > 1 ? (
                  <Link
                    href={isFiltered ? buildHref(path, { q }) : path}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-card px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink/35 hover:bg-white"
                  >
                    {isFiltered ? "Show all in this topic" : "Back to latest"}
                  </Link>
                ) : null}
              </>
            }
          >
            {isFiltered
              ? `We couldn't find indexed briefs matching “${q}” in ${topic.name}. Try a broader word, or search across every subject.`
              : sort === "popular"
                ? "No briefs with Hacker News discussion fall inside this window. Try a wider window, or switch to the latest writing."
                : "No briefs have been filed under this subject yet. New writing is indexed continuously — check back soon."}
          </EmptyState>
        )}
      </section>

      {otherTopics.length > 0 ? (
        <section aria-label="Other topics" className="mt-10 border-t border-line pt-7">
          <p className="eyebrow text-muted">Keep pulling</p>
          <h2 className="mt-1.5 font-serif text-[24px] font-medium leading-tight tracking-[-0.028em] text-ink">
            Other subjects
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {otherTopics.map((item) => (
              <Link
                key={item.id}
                href={`/topics/${item.slug}`}
                className="group inline-flex items-center gap-2 rounded-full border border-line bg-card py-1.5 pl-2 pr-3.5 text-[12.5px] font-semibold text-ink-soft transition-colors hover:border-ink/30 hover:bg-white hover:text-ink"
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${item.accent} 13%, transparent)`,
                    color: item.accent,
                  }}
                >
                  <TopicIcon icon={item.icon} className="h-3.5 w-3.5" strokeWidth={1.9} />
                </span>
                {item.name}
                <span className="font-mono text-[10px] font-normal text-faint">{item.postCount}</span>
              </Link>
            ))}
            <Link
              href="/topics"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-ink transition-colors hover:bg-ink/[0.055]"
            >
              All topics
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}

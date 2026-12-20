import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Flame,
  SearchX,
  Sparkles,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getFeed, getTopics } from "@/lib/queries";
import type { PopularWindow } from "@/lib/types";
import { cn } from "@/lib/format";
import { TopicIcon } from "@/components/ui/TopicIcon";
import { SearchForm } from "@/components/explore/SearchForm";
import { EmptyState, PostList } from "@/components/explore/PostList";
import { Pagination, buildHref } from "@/components/explore/Pagination";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search TechStack's index of engineering briefs by keyword, publication, author, or subject.",
};

const PAGE_SIZE = 12;

const WINDOWS: Array<{ value: PopularWindow; label: string }> = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
];

const WINDOW_VALUES = new Set<string>(WINDOWS.map((item) => item.value));

const SUGGESTED_QUERIES = [
  "distributed systems",
  "LLM inference",
  "Postgres",
  "mobile performance",
  "security",
  "design systems",
];

type SearchPageProps = {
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

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser()]);
  const viewerId = user?.id ?? null;
  const isAuthenticated = Boolean(viewerId);

  const q = firstParam(sp.q).trim().slice(0, 120);

  if (!q) {
    return <SearchLanding />;
  }

  const topics = getTopics();
  const rawTopic = firstParam(sp.topic);
  const topic = topics.some((item) => item.slug === rawTopic) ? rawTopic : "";
  const sort = firstParam(sp.sort) === "popular" ? "popular" : "latest";
  const rawWindow = firstParam(sp.window);
  const window: PopularWindow = WINDOW_VALUES.has(rawWindow)
    ? (rawWindow as PopularWindow)
    : "month";
  const page = parsePage(firstParam(sp.page));

  const feed = getFeed(
    {
      q,
      sort,
      window: sort === "popular" ? window : undefined,
      topic: topic || undefined,
      page,
      limit: PAGE_SIZE,
    },
    viewerId,
  );

  const activeTopic = topics.find((item) => item.slug === topic);
  const filterParams = {
    sort: sort === "popular" ? "popular" : undefined,
    window: sort === "popular" && window !== "month" ? window : undefined,
    topic: topic || undefined,
  };
  const formHidden = {
    sort: sort === "popular" ? "popular" : undefined,
    window: sort === "popular" && window !== "month" ? window : undefined,
    topic: topic || undefined,
  };

  const latestHref = buildHref("/search", { q, topic: topic || undefined });
  const popularHref = buildHref("/search", {
    q,
    topic: topic || undefined,
    sort: "popular",
    window: window !== "month" ? window : undefined,
  });
  const hasExtraFilter = Boolean(topic) || (sort === "popular" && window !== "month");

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
      <header className="animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-[3px] w-9 rounded-full bg-ember" aria-hidden="true" />
          <p className="eyebrow text-ember">Search the stack</p>
        </div>
        <h1 className="mt-3 font-serif text-[34px] font-medium leading-[1] tracking-[-0.04em] text-ink sm:text-[42px]">
          Search
        </h1>
        <SearchForm
          id="search-results-input"
          action="/search"
          defaultValue={q}
          hidden={formHidden}
          className="mt-5 max-w-2xl"
        />
      </header>

      {/* Sort + filters */}
      <div className="mt-7 rounded-[24px] border border-line bg-card/70 p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-[13.5px] text-muted" aria-live="polite">
            <span className="font-semibold text-ink">{feed.total}</span>{" "}
            {feed.total === 1 ? "result" : "results"} for{" "}
            <span className="font-semibold text-ink">&ldquo;{q}&rdquo;</span>
            {activeTopic ? (
              <>
                {" "}
                in <span className="font-semibold text-ink">{activeTopic.name}</span>
              </>
            ) : null}
          </p>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sort results">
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
        </div>

        {sort === "popular" ? (
          <div
            className="no-scrollbar -mx-4 mt-4 flex items-center gap-1.5 overflow-x-auto border-t border-line px-4 pt-4 sm:mx-0 sm:flex-wrap sm:px-0"
            role="group"
            aria-label="Time window"
          >
            <span className="mr-1 shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
              Window
            </span>
            {WINDOWS.map((item) => {
              const active = window === item.value;
              return (
                <Link
                  key={item.value}
                  href={buildHref("/search", {
                    q,
                    topic: topic || undefined,
                    sort: "popular",
                    window: item.value !== "month" ? item.value : undefined,
                  })}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border px-3 text-[11.5px] font-semibold transition-colors",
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

        <div
          className="no-scrollbar -mx-4 mt-4 flex items-center gap-1.5 overflow-x-auto border-t border-line px-4 pt-4 sm:mx-0 sm:flex-wrap sm:px-0"
          role="group"
          aria-label="Filter results by topic"
        >
          <span className="mr-1 shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
            Topic
          </span>
          <Link
            href={buildHref("/search", { q, sort: filterParams.sort, window: filterParams.window })}
            aria-current={!topic ? "true" : undefined}
            className={cn(
              "inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border px-3 text-[11.5px] font-semibold transition-colors",
              !topic
                ? "border-ink bg-ink text-cream"
                : "border-line bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
            )}
          >
            All topics
          </Link>
          {topics.map((item) => {
            const active = topic === item.slug;
            return (
              <Link
                key={item.slug}
                href={buildHref("/search", {
                  q,
                  sort: filterParams.sort,
                  window: filterParams.window,
                  topic: active ? undefined : item.slug,
                })}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[11.5px] font-semibold transition-colors",
                  active
                    ? "border-ink bg-ink text-cream"
                    : "border-line bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
                )}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: item.accent }}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Results */}
      <section aria-label="Search results" className="mt-6">
        {feed.posts.length > 0 ? (
          <>
            <PostList posts={feed.posts} isAuthenticated={isAuthenticated} />
            <Pagination
              page={page}
              total={feed.total}
              limit={PAGE_SIZE}
              path="/search"
              params={{ q, ...filterParams }}
            />
          </>
        ) : (
          <>
            <EmptyState
              icon={<SearchX className="h-5 w-5" aria-hidden="true" />}
              title={`No results for “${q}”`}
              action={
                <>
                  {hasExtraFilter ? (
                    <Link
                      href={buildHref("/search", { q })}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[13px] font-semibold text-cream transition-colors hover:bg-night-soft"
                    >
                      Clear filters
                    </Link>
                  ) : null}
                  <Link
                    href="/search"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-card px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink/35 hover:bg-white"
                  >
                    Start a new search
                  </Link>
                </>
              }
            >
              Try fewer or broader words, clear a filter, or browse a subject. Every word in a
              query has to match somewhere in the brief, publication, author, or topic.
            </EmptyState>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                Try instead
              </span>
              {SUGGESTED_QUERIES.slice(0, 5).map((suggestion) => (
                <Link
                  key={suggestion}
                  href={buildHref("/search", { q: suggestion })}
                  className="inline-flex h-8 items-center rounded-full border border-line bg-card px-3.5 text-[12px] font-semibold text-ink-soft transition-colors hover:border-ink/30 hover:bg-white hover:text-ink"
                >
                  {suggestion}
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function SearchLanding() {
  const topics = getTopics();

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
      <div className="mx-auto max-w-3xl text-center animate-fade-up">
        <div className="flex items-center justify-center gap-3">
          <span className="h-[3px] w-9 rounded-full bg-ember" aria-hidden="true" />
          <p className="eyebrow text-ember">Search the stack</p>
          <span className="h-[3px] w-9 rounded-full bg-ember" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-serif text-[40px] font-medium leading-[0.96] tracking-[-0.045em] text-ink sm:text-[56px] lg:text-[66px]">
          What are you curious about?
        </h1>
        <p className="mx-auto mt-5 max-w-[48ch] text-[15px] leading-[1.7] text-ink-soft">
          Search every indexed brief by keyword, publication, author, or subject. Every result
          links straight to the original writing.
        </p>
        <SearchForm
          id="search-landing-input"
          action="/search"
          autoFocus
          className="mx-auto mt-7 max-w-2xl text-left"
        />

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
            Try
          </span>
          {SUGGESTED_QUERIES.map((suggestion) => (
            <Link
              key={suggestion}
              href={buildHref("/search", { q: suggestion })}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-[12px] font-semibold text-ink-soft transition-colors hover:border-ink/30 hover:bg-white hover:text-ink"
            >
              {suggestion}
              <ArrowUpRight className="h-3 w-3 text-faint" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>

      <section aria-labelledby="browse-subjects" className="mt-14 border-t border-line pt-9 sm:mt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-ember" aria-hidden="true" />
              <p className="eyebrow text-ember">Or pull a thread</p>
            </div>
            <h2
              id="browse-subjects"
              className="mt-1.5 font-serif text-[28px] font-medium leading-[1.08] tracking-[-0.03em] text-ink sm:text-[32px]"
            >
              Browse by subject
            </h2>
          </div>
          <Link
            href="/topics"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink transition-colors hover:text-ember"
          >
            All topics
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => (
            <Link
              key={topic.id}
              href={buildHref("/search", { q: topic.name })}
              className="group flex items-start gap-3.5 rounded-[20px] border border-line bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[0_22px_40px_-32px_rgba(27,26,23,0.45)]"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] border"
                style={{
                  backgroundColor: `color-mix(in srgb, ${topic.accent} 12%, #fbf9f4)`,
                  borderColor: `color-mix(in srgb, ${topic.accent} 24%, #e2dbce)`,
                  color: topic.accent,
                }}
                aria-hidden="true"
              >
                <TopicIcon icon={topic.icon} className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-serif text-[19px] font-medium leading-tight tracking-[-0.02em] text-ink transition-colors group-hover:text-ember-dark">
                    {topic.name}
                  </span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-faint transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ember"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-1 block line-clamp-2 text-[12.5px] leading-[1.55] text-muted">
                  {topic.description}
                </span>
                <span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                  {topic.postCount} {topic.postCount === 1 ? "post" : "posts"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

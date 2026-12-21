"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, RotateCcw, Search, SearchX, X } from "lucide-react";
import type { PublicationDirectoryItem } from "@/lib/types";
import { cn, formatDate } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";
import { FollowButton } from "@/components/FollowButton";
import { EmptyState } from "@/components/explore/PostList";

type TopicFilter = { slug: string; name: string; count: number };

export function PublicationDirectory({
  publications,
  isAuthenticated,
}: {
  publications: PublicationDirectoryItem[];
  isAuthenticated: boolean;
}) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");

  const topics = useMemo<TopicFilter[]>(() => {
    const counts = new Map<string, TopicFilter>();
    for (const publication of publications) {
      for (const item of publication.topTopics) {
        const existing = counts.get(item.slug);
        if (existing) existing.count += 1;
        else counts.set(item.slug, { slug: item.slug, name: item.name, count: 1 });
      }
    }
    return [...counts.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    );
  }, [publications]);

  const filtered = useMemo(() => {
    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    return publications.filter((publication) => {
      if (topic !== "all" && !publication.topTopics.some((item) => item.slug === topic)) {
        return false;
      }
      if (tokens.length === 0) return true;
      const haystack = [
        publication.name,
        publication.companyName,
        publication.tagline,
        publication.description,
        ...publication.topTopics.map((item) => item.name),
      ]
        .join(" ")
        .toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [publications, query, topic]);

  const hasFilters = query.trim().length > 0 || topic !== "all";

  function resetFilters() {
    setQuery("");
    setTopic("all");
  }

  return (
    <div>
      <div className="rounded-2xl bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="publication-search" className="sr-only">
              Filter publications
            </label>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
              aria-hidden="true"
            />
            <input
              id="publication-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, company, or topic…"
              autoComplete="off"
              className="h-11 w-full rounded-xl border border-transparent bg-paper-deep pl-10 pr-10 text-[16px] text-ink outline-none transition-colors placeholder:text-faint focus:border-line-strong focus:bg-card lg:text-[13.5px]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/[0.06] hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div
            className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 py-0.5 lg:mx-0 lg:ml-auto lg:flex-wrap lg:overflow-visible lg:px-0"
            role="group"
            aria-label="Filter publications by topic"
          >
            <button
              type="button"
              onClick={() => setTopic("all")}
              aria-pressed={topic === "all"}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3.5 text-[12px] font-semibold transition-colors lg:h-8",
                topic === "all"
                  ? "border-ink bg-ink text-paper"
                  : "border-line bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
              )}
            >
              All topics
              <span className="font-sans text-[10px] font-normal opacity-70">
                {publications.length}
              </span>
            </button>
            {topics.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => setTopic(topic === item.slug ? "all" : item.slug)}
                aria-pressed={topic === item.slug}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3.5 text-[12px] font-semibold transition-colors lg:h-8",
                  topic === item.slug
                    ? "border-ink bg-ink text-paper"
                    : "border-line bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
                )}
              >
                {item.name}
                <span className="font-sans text-[10px] font-normal opacity-70">{item.count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-5 mt-6 flex flex-wrap items-center justify-between gap-2">
        <p className="font-sans text-[10.5px] text-muted">
          Showing <span className="text-ink">{filtered.length}</span> of {publications.length}{" "}
          {publications.length === 1 ? "publication" : "publications"}
        </p>
        {hasFilters ? (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-soft transition-colors hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset filters
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-5 w-5" aria-hidden="true" />}
          title="No publications match those filters"
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-ink px-4 text-[13px] font-semibold text-paper transition-colors hover:opacity-85"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </button>
          }
        >
          Try a broader search term, or switch back to all topics to see every source in the
          directory.
        </EmptyState>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((publication) => {
            const isActiveTopic = (slug: string) => topic === slug;
            return (
              <article
                key={publication.id}
                className="group relative flex h-full flex-col rounded-2xl border border-line bg-card p-5 transition-colors duration-200 hover:border-ink/25 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <PublicationMark
                    name={publication.name}
                    logoText={publication.logoText}
                    accent={publication.accent}
                    faviconUrl={publication.faviconUrl}
                    faviconFallbackUrl={publication.faviconFallbackUrl}
                    size="lg"
                  />
                  <span className="shrink-0 pt-1 text-[11px] font-medium tabular-nums text-muted">
                    {publication.postCount} {publication.postCount === 1 ? "post" : "posts"}
                  </span>
                </div>

                <div className="mt-5">
                  <p className="font-sans text-[10px] font-medium text-muted">
                    {publication.companyName}
                  </p>
                  <h3 className="mt-1.5 font-serif text-[22px] font-medium leading-[1.12] tracking-[-0.028em] text-ink">
                    <Link
                      href={`/publications/${publication.slug}`}
                      className="decoration-ink/40 underline-offset-[5px] transition-colors group-hover:text-ink group-hover:underline"
                    >
                      {publication.name}
                    </Link>
                  </h3>
                  {publication.tagline ? (
                    <p className="mt-1.5 text-[13px] font-medium leading-snug text-ink-soft">
                      {publication.tagline}
                    </p>
                  ) : null}
                </div>

                {publication.description ? (
                  <p className="mt-3 line-clamp-3 text-[13.5px] leading-[1.62] text-muted">
                    {publication.description}
                  </p>
                ) : null}

                {publication.topTopics.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {publication.topTopics.map((item) => (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => setTopic(isActiveTopic(item.slug) ? "all" : item.slug)}
                        aria-pressed={isActiveTopic(item.slug)}
                        className={cn(
                          "inline-flex h-8 items-center rounded-md border px-2.5 text-[10.5px] font-semibold transition-colors lg:h-6",
                          isActiveTopic(item.slug)
                            ? "border-ink bg-ink text-paper"
                            : "border-line bg-paper/60 text-ink-soft hover:border-ink/30 hover:bg-paper-deep hover:text-ink",
                        )}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                ) : null}

                <div className="flex-1" aria-hidden="true" />

                <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4">
                  <div className="min-w-0">
                    <p className="font-sans text-[10px] text-faint">
                      {publication.latestPostAt
                        ? `Updated ${formatDate(publication.latestPostAt)}`
                        : "No posts yet"}
                    </p>
                    <Link
                      href={`/publications/${publication.slug}`}
                      className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink transition-colors hover:text-ink"
                    >
                      View publication
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-200 "
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                  <FollowButton
                    publicationId={publication.id}
                    initialFollowing={publication.isFollowing}
                    isAuthenticated={isAuthenticated}
                    size="sm"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

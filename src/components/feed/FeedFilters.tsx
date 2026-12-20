"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import type { PopularWindow, Topic } from "@/lib/types";
import { cn } from "@/lib/format";

const WINDOWS: Array<{ value: PopularWindow; label: string }> = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
];

export function FeedFilters({
  topics,
  publications,
  activeTopic,
  activePublication,
  activeWindow,
  showWindow = false,
}: {
  topics: Topic[];
  publications: Array<{ slug: string; name: string; companyName: string }>;
  activeTopic?: string;
  activePublication?: string;
  activeWindow?: PopularWindow;
  showWindow?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function buildHref(key: string, value: string | null): string {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null || value === "") params.delete(key);
    else params.set(key, value);
    params.delete("page");
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  function changePublication(value: string) {
    const href = buildHref("publication", value || null);
    startTransition(() => router.push(href, { scroll: false }));
  }

  return (
    <div className={cn("space-y-3 transition-opacity", pending && "opacity-60")}>
      {showWindow ? (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="eyebrow hidden shrink-0 items-center gap-1.5 pr-1 text-faint sm:inline-flex">
            <SlidersHorizontal className="h-3 w-3" />
            Window
          </span>
          <div className="flex items-center gap-1.5">
            {WINDOWS.map((item) => {
              const active = (activeWindow ?? "month") === item.value;
              return (
                <Link
                  key={item.value}
                  href={buildHref("window", item.value)}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "inline-flex h-7 shrink-0 items-center rounded-full border px-3 text-[11.5px] font-semibold transition-colors",
                    active
                      ? "border-ember/30 bg-ember-soft text-ember-dark"
                      : "border-line bg-card/70 text-muted hover:border-line-strong hover:bg-white hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
        <div className="no-scrollbar -mx-1 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto px-1 py-0.5 lg:flex-wrap lg:overflow-visible">
          <Link
            href={buildHref("topic", null)}
            scroll={false}
            aria-current={!activeTopic ? "true" : undefined}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold tracking-[-0.005em] transition-colors",
              !activeTopic
                ? "border-ink bg-ink text-cream shadow-[0_6px_14px_-10px_rgba(27,26,23,0.8)]"
                : "border-line bg-card/70 text-ink-soft hover:border-line-strong hover:bg-white hover:text-ink",
            )}
          >
            All topics
          </Link>
          {topics.map((topic) => {
            const active = activeTopic === topic.slug;
            return (
              <Link
                key={topic.slug}
                href={buildHref("topic", active ? null : topic.slug)}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold tracking-[-0.005em] transition-colors",
                  active
                    ? "border-ink bg-ink text-cream shadow-[0_6px_14px_-10px_rgba(27,26,23,0.8)]"
                    : "border-line bg-card/70 text-ink-soft hover:border-line-strong hover:bg-white hover:text-ink",
                )}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: active ? "#f8f4ec" : topic.accent }}
                  aria-hidden="true"
                />
                {topic.name}
              </Link>
            );
          })}
        </div>

        <div className="relative shrink-0 sm:ml-auto sm:pt-0.5">
          <label htmlFor="feed-publication-filter" className="sr-only">
            Filter by publication
          </label>
          <select
            id="feed-publication-filter"
            value={activePublication ?? ""}
            onChange={(event) => changePublication(event.target.value)}
            className="h-8 w-full appearance-none rounded-full border border-line bg-card/80 pl-3.5 pr-8 text-[12px] font-semibold text-ink-soft outline-none transition-colors hover:border-line-strong hover:bg-white focus:border-ember sm:w-auto sm:max-w-[220px]"
          >
            <option value="">All publications</option>
            {publications.map((publication) => (
              <option key={publication.slug} value={publication.slug}>
                {publication.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}

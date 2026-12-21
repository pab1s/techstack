"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Topic } from "@/lib/types";
import { cn } from "@/lib/format";

const FEED_ROUTES = new Set(["/", "/latest", "/popular", "/following", "/favorites"]);

const PILL =
  "inline-flex h-10 shrink-0 snap-start items-center whitespace-nowrap rounded-lg px-3.5 text-[13px] font-semibold transition-colors";

/**
 * Category filter row at the top of the feed: one scrollable pill list
 * (topics only — feed views live in the left rail) with edge chevron
 * buttons and edge fades when it overflows.
 */
export function TopicChips({ topics }: { topics: Topic[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTopic = searchParams.get("topic") ?? undefined;
  const navRef = useRef<HTMLElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const measureScroll = useCallback(() => {
    const el = navRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const observer = new ResizeObserver(measureScroll);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measureScroll]);

  function scrollBy(delta: number) {
    navRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  }

  function topicHref(slug: string | null): string {
    const onFeedRoute = FEED_ROUTES.has(pathname);
    const base = onFeedRoute ? pathname : "/";
    const params = new URLSearchParams(onFeedRoute ? searchParams.toString() : "");
    if (slug) params.set("topic", slug);
    else params.delete("topic");
    params.delete("page");
    const query = params.toString();
    return query ? `${base}?${query}` : base;
  }

  // Chevron buttons are a mouse affordance; on touch they only eat
  // width (swipe + edge fades communicate scrollability), so below
  // lg they are hidden and the row bleeds to the screen edges.
  const scrollButtonClass =
    "hidden h-10 w-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-30 lg:grid";

  return (
    <div className="-mx-4 flex min-w-0 items-center gap-1 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <button
        type="button"
        aria-label="Scroll filters left"
        onClick={() => scrollBy(-260)}
        disabled={!canScrollLeft}
        className={scrollButtonClass}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="relative min-w-0 flex-1">
        <nav
          ref={navRef}
          aria-label="Filter by topic"
          className="no-scrollbar flex snap-x items-center gap-2 overflow-x-auto"
          onScroll={measureScroll}
        >
          {topics.map((topic) => {
            const isActiveTopic = activeTopic === topic.slug;
            return (
              <Link
                key={topic.slug}
                href={topicHref(isActiveTopic ? null : topic.slug)}
                scroll={false}
                aria-current={isActiveTopic ? "true" : undefined}
                className={cn(
                  PILL,
                  isActiveTopic ? "bg-ink text-paper" : "bg-paper-deep text-ink-soft hover:text-ink",
                )}
              >
                {topic.name}
              </Link>
            );
          })}
        </nav>
        <span
          className={`pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-paper to-transparent transition-opacity duration-200 ${canScrollLeft ? "opacity-100" : "opacity-0"}`}
          aria-hidden="true"
        />
        <span
          className={`pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-paper to-transparent transition-opacity duration-200 ${canScrollRight ? "opacity-100" : "opacity-0"}`}
          aria-hidden="true"
        />
      </div>

      <button
        type="button"
        aria-label="Scroll filters right"
        onClick={() => scrollBy(260)}
        disabled={!canScrollRight}
        className={scrollButtonClass}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

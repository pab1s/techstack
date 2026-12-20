"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Topic } from "@/lib/types";
import { cn } from "@/lib/format";

export type TabKey = "home" | "latest" | "popular" | "following" | "favorites";

type TabItem = {
  key: string;
  label: string;
  href: string;
};

const TAB_META: Record<string, { label: string; href: string }> = {
  foryou: { label: "For You", href: "/" },
  latest: { label: "Latest", href: "/latest" },
  popular: { label: "Popular", href: "/popular" },
  following: { label: "Following", href: "/following" },
  favorites: { label: "Favorites", href: "/favorites" },
};

const FEED_ROUTES = new Set(["/", "/latest", "/popular", "/following", "/favorites"]);

const PILL =
  "inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-[13px] font-semibold transition-colors";

/**
 * Flattened filter row: feed tabs + topic categories in one scrollable
 * pill list with single selection (a topic or a tab, never both). Edge
 * chevron buttons scroll the row when it overflows.
 */
export function FeedTabs({
  active,
  isSignedIn,
  topics = [],
}: {
  active: TabKey;
  isSignedIn: boolean;
  topics?: Topic[];
}) {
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

  const items: TabItem[] = [];
  const activeKey: string = active;

  if (isSignedIn) {
    items.push({ key: "foryou", ...TAB_META.foryou });
    items.push({ key: "latest", ...TAB_META.latest });
  } else if (active === "home") {
    items.push({ key: "latest", ...TAB_META.latest });
  } else {
    items.push({ key: "latest", ...TAB_META.latest });
  }
  items.push({ key: "popular", ...TAB_META.popular });
  items.push({ key: "following", ...TAB_META.following });
  items.push({ key: "favorites", ...TAB_META.favorites });

  const scrollButtonClass =
    "grid h-10 w-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-30";

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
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
        aria-label="Feed views"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto"
        onScroll={measureScroll}
      >
        {items.map((item) => {
          const isActive =
            !activeTopic && (item.key === activeKey || (active === "home" && item.key === "latest"));
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                PILL,
                isActive ? "bg-ink text-paper" : "bg-paper-deep text-ink-soft hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          );
        })}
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

"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import type { PopularWindow } from "@/lib/types";
import { cn } from "@/lib/format";

const WINDOWS: Array<{ value: PopularWindow; label: string }> = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
];

export function FeedFilters({
  publications,
  activePublication,
  activeWindow,
  showWindow = false,
}: {
  publications: Array<{ slug: string; name: string; companyName: string }>;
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
                    "inline-flex h-7 shrink-0 items-center rounded-md border px-3 text-[11.5px] font-semibold transition-colors",
                    active
                      ? "border-ink bg-ink text-paper"
                      : "border-line bg-card/70 text-muted hover:border-line-strong hover:bg-paper-deep hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="flex justify-end">
        <div className="relative w-full sm:w-auto sm:pt-0.5">
          <label htmlFor="feed-publication-filter" className="sr-only">
            Filter by publication
          </label>
          <select
            id="feed-publication-filter"
            value={activePublication ?? ""}
            onChange={(event) => changePublication(event.target.value)}
            className="h-8 w-full appearance-none rounded-md border border-line bg-card/80 pl-3.5 pr-8 text-[12px] font-semibold text-ink-soft outline-none transition-colors hover:border-line-strong hover:bg-paper-deep focus:border-ink/40 sm:w-auto sm:max-w-[220px]"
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

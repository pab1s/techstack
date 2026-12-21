"use client";

import { useRef, useState, useTransition, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Library, ListFilter, SlidersHorizontal } from "lucide-react";
import type { PopularWindow } from "@/lib/types";
import { cn } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";

const WINDOWS: Array<{ value: PopularWindow; label: string }> = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
];

export type PublicationFilterOption = {
  slug: string;
  name: string;
  companyName: string;
  logoText: string;
  accent: string;
  faviconUrl: string | null;
  faviconFallbackUrl: string | null;
};

export function FeedFilters({
  publications,
  activePublication,
  activeWindow,
  showWindow = false,
  children,
}: {
  publications: PublicationFilterOption[];
  activePublication?: string;
  activeWindow?: PopularWindow;
  showWindow?: boolean;
  /** Server-rendered meta line (e.g. "Showing 1–12…") shown left of the
   * publication filter, so filters + meta share one row on mobile
   * instead of stacking two full-width lines. */
  children?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const active = publications.find((publication) => publication.slug === activePublication);

  function buildHref(key: string, value: string | null): string {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null || value === "") params.delete(key);
    else params.set(key, value);
    params.delete("page");
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  function closeMenu(returnFocus = false) {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus({ preventScroll: true });
  }

  function selectPublication(slug: string | null) {
    closeMenu();
    if ((slug ?? "") === (activePublication ?? "")) return;
    const href = buildHref("publication", slug);
    startTransition(() => router.push(href, { scroll: false }));
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-publication-option]"),
    ];
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      event.key === "ArrowDown"
        ? Math.min(items.length - 1, index + 1)
        : Math.max(0, index - 1);
    items[next]?.focus();
  }

  const optionRowClass = (selected: boolean) =>
    cn(
      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-paper-deep",
      selected ? "text-ink" : "text-ink-soft",
    );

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
              const isActive = (activeWindow ?? "month") === item.value;
              return (
                <Link
                  key={item.value}
                  href={buildHref("window", item.value)}
                  scroll={false}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "inline-flex h-10 shrink-0 items-center rounded-md border px-3.5 text-[12.5px] font-semibold transition-colors",
                    isActive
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

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {children ? (
          <div className="min-w-0 flex-1 text-[11.5px] leading-snug text-muted">{children}</div>
        ) : null}
        <div
          className={cn("relative", children ? "ml-auto w-[168px] shrink-0 sm:w-[220px]" : "w-full sm:w-auto")}
          onKeyDown={onMenuKeyDown}
        >
          <button
            ref={buttonRef}
            type="button"
            id="feed-publication-filter"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={`Filter by publication${active ? `: ${active.name}` : ""}`}
            onClick={() => setOpen((value) => !value)}
            className={cn(
              "inline-flex h-10 w-full items-center gap-1.5 rounded-full border bg-card pl-3 pr-2.5 text-[12.5px] font-semibold text-ink-soft shadow-sm transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember sm:gap-2 sm:pl-3.5 sm:pr-3 sm:text-[13px]",
              open ? "border-line-strong text-ink" : "border-line",
              children ? "" : "sm:w-[220px]",
            )}
          >
            {active ? (
              <PublicationMark
                name={active.name}
                logoText={active.logoText}
                accent={active.accent}
                faviconUrl={active.faviconUrl}
                faviconFallbackUrl={active.faviconFallbackUrl}
                size="xs"
                className="h-5 w-5"
              />
            ) : (
              <ListFilter className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1 truncate text-left">{active?.name ?? "All publications"}</span>
            <ChevronDown
              className={cn("h-4 w-4 shrink-0 text-muted transition-transform", open && "rotate-180")}
              aria-hidden="true"
            />
          </button>

          {open ? (
            <>
              <button
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                onClick={() => closeMenu()}
                className="fixed inset-0 z-40 cursor-default"
              />
              <div
                role="listbox"
                aria-label="Filter by publication"
                className="thin-scrollbar absolute right-0 top-full z-50 mt-2 max-h-[320px] w-[300px] max-w-[calc(100vw-2rem)] animate-fade-in overflow-y-auto rounded-xl border border-line bg-card p-1.5 shadow-xl shadow-black/15"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={!active}
                  data-publication-option=""
                  onClick={() => selectPublication(null)}
                  className={optionRowClass(!active)}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-paper-deep text-muted" aria-hidden="true">
                    <Library className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold leading-tight">All publications</span>
                    <span className="block truncate text-[11px] leading-tight text-muted">Every publication</span>
                  </span>
                  {!active ? <Check className="h-4 w-4 shrink-0 text-pine" aria-hidden="true" /> : null}
                </button>

                {publications.map((publication) => {
                  const selected = publication.slug === activePublication;
                  return (
                    <button
                      key={publication.slug}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      data-publication-option=""
                      onClick={() => selectPublication(publication.slug)}
                      className={optionRowClass(selected)}
                    >
                      <PublicationMark
                        name={publication.name}
                        logoText={publication.logoText}
                        accent={publication.accent}
                        faviconUrl={publication.faviconUrl}
                        faviconFallbackUrl={publication.faviconFallbackUrl}
                        size="sm"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold leading-tight">{publication.name}</span>
                        <span className="block truncate text-[11px] leading-tight text-muted">{publication.companyName}</span>
                      </span>
                      {selected ? <Check className="h-4 w-4 shrink-0 text-pine" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

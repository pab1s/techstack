import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function formatDate(iso: string, style: "short" | "long" = "short"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  if (style === "long") {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  }
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const absolute = () =>
    new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
      ...(date.getUTCFullYear() === now.getUTCFullYear() ? {} : { year: "numeric" }),
    }).format(date);
  // Future dates must not masquerade as "Today" (a scraped pricing date
  // pinned Sakana's Fugu post at "Today" for weeks); show the real date.
  if (diffMs < 0) return absolute();
  const diffDays = Math.floor(diffMs / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return absolute();
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(value);
}

export function readingTimeLabel(minutes: number | null): string | null {
  if (!minutes || minutes < 1) return null;
  return `${minutes} min read`;
}

export function initialsFromName(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function getPopularWindowStart(window: string | undefined): string | null {
  const now = new Date();
  const days: Record<string, number> = { today: 1, week: 7, month: 31, year: 366 };
  const dayCount = window ? days[window] : undefined;
  if (!dayCount) return null;
  const start = new Date(now.getTime() - dayCount * 86_400_000);
  return start.toISOString();
}

/**
 * Merge class names, resolving conflicting Tailwind utilities in favour of
 * the last one passed (e.g. a caller's `absolute` overrides a component's
 * base `relative`). Plain concatenation left both classes in place and let
 * stylesheet order pick the winner, which collapsed image containers to
 * height 0 (see PostImage).
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return twMerge(clsx(classes));
}

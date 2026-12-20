import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/format";

export type QueryParams = Record<string, string | number | undefined | null>;

export function buildHref(path: string, params: QueryParams = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

/**
 * Link-based pagination for server-rendered feeds. Page 1 is always written
 * without a `page` param (when allowPageOne is true) so canonical URLs stay clean.
 */
export function Pagination({
  page,
  total,
  limit,
  path,
  params = {},
  className,
}: {
  page: number;
  total: number;
  limit: number;
  path: string;
  params?: QueryParams;
  className?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (totalPages <= 1) return null;

  const current = Math.min(Math.max(page, 1), totalPages);
  const prevHref =
    current > 1 ? buildHref(path, { ...params, page: current - 1 > 1 ? current - 1 : undefined }) : null;
  const nextHref = current < totalPages ? buildHref(path, { ...params, page: current + 1 }) : null;

  return (
    <nav
      aria-label="Pagination"
      className={cn("mt-8 flex items-center justify-between gap-3", className)}
    >
      {prevHref ? (
        <Link href={prevHref} rel="prev" className={buttonClasses("secondary", "md")}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={buttonClasses("secondary", "md", "pointer-events-none opacity-45")}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </span>
      )}

      <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">
        Page {current} of {totalPages}
      </p>

      {nextHref ? (
        <Link href={nextHref} rel="next" className={buttonClasses("dark", "md")}>
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={buttonClasses("dark", "md", "pointer-events-none opacity-45")}
        >
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}

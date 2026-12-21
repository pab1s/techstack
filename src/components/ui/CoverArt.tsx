import { cn } from "@/lib/format";

/**
 * Placeholder shown while a publisher image loads, if it fails, or when a
 * post has none. Deliberately plain: a flat ground, the topic name, and the
 * title's initial. No gradients, grids, shapes, or generated artwork. The
 * real preview image is the picture; this is just a stand-in.
 */
export function CoverArt({
  title,
  topic,
  className,
  compact = false,
}: {
  title: string;
  accent: string;
  topic?: string;
  className?: string;
  compact?: boolean;
}) {
  // First code point, not UTF-16 unit: indexing [0] splits surrogate
  // pairs (emoji titles) and mismatches between server and client.
  const initial = (Array.from(title.trim())[0] ?? "T").toUpperCase();

  return (
    <div
      className={cn("relative h-full w-full overflow-hidden bg-paper-deep", className)}
      aria-hidden="true"
    >
      <div className={cn("flex h-full flex-col justify-between", compact ? "p-2.5" : "p-4 sm:p-5")}>
        <span className={cn("font-medium text-muted", compact ? "text-[10px] leading-none" : "text-[12px]")}>
          {topic ?? "TechStack"}
        </span>
        <span
          className={cn(
            "font-serif font-medium leading-[0.8] tracking-[-0.04em] text-ink",
            compact ? "text-[28px]" : "text-[48px] sm:text-[56px]",
          )}
        >
          {initial}
        </span>
      </div>
    </div>
  );
}

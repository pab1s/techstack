import { ArrowUpRight } from "lucide-react";
import { cn, formatCompactNumber } from "@/lib/format";

export function HnBadge({
  points,
  comments,
  storyUrl,
  size = "sm",
  className,
  showComments = true,
}: {
  points: number;
  comments: number;
  storyUrl?: string | null;
  size?: "xs" | "sm" | "md";
  className?: string;
  showComments?: boolean;
}) {
  if (points <= 0 && comments <= 0) return null;
  const label = showComments
    ? `${formatCompactNumber(points)} pts · ${formatCompactNumber(comments)} comments`
    : `${formatCompactNumber(points)} pts`;

  const content = (
    <>
      <span
        className={cn(
          "flex items-center justify-center rounded-[4px] bg-[#ff6600] font-sans font-bold leading-none text-white",
          size === "md" ? "h-[18px] w-[18px] text-[9.5px]" : "h-4 w-4 text-[8.5px]",
        )}
        aria-hidden="true"
      >
        Y
      </span>
      <span className="font-medium">{label}</span>
      {storyUrl ? <ArrowUpRight className="h-3 w-3 opacity-50" aria-hidden="true" /> : null}
    </>
  );

  const base = cn(
    "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-line bg-card/75 text-ink-soft transition-colors",
    size === "xs" ? "h-9 px-2.5 text-[11px]" : size === "md" ? "h-10 px-2.5 text-[12px]" : "h-9 px-2.5 text-[11px]",
    storyUrl ? "hover:border-[#ff6600]/45 hover:bg-paper-deep hover:text-ink" : "",
    className,
  );

  if (storyUrl) {
    return (
      <a
        href={storyUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={base}
        title="Open the Hacker News discussion"
      >
        {content}
      </a>
    );
  }
  return <span className={base}>{content}</span>;
}

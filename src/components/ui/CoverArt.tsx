import { cn } from "@/lib/format";

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Original generated artwork for posts without a usable publisher image.
 * It avoids copying publisher photography while keeping the feed visually rich.
 */
export function CoverArt({
  title,
  accent,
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
  const seed = hashString(title);
  const variant = seed % 4;
  const initial = (title.trim()[0] ?? "T").toUpperCase();
  const words = title
    .replace(/[^\w\s-]/g, "")
    .split(/\s+/)
    .filter((word) => word.length > 3)
    .slice(0, 2);
  const label = words.map((word) => word.slice(0, 2).toUpperCase()).join("·") || initial;

  return (
    <div
      className={cn("relative isolate h-full w-full overflow-hidden bg-night", className)}
      style={{
        background: `radial-gradient(120% 120% at 12% 0%, color-mix(in srgb, ${accent} 86%, white 6%) 0%, transparent 58%), linear-gradient(140deg, #23211d 0%, #171613 68%, color-mix(in srgb, ${accent} 28%, #151411) 100%)`,
      }}
      aria-hidden="true"
    >
      {/* fine editorial grid */}
      <div
        className="absolute inset-0 opacity-[0.13]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(248,244,236,0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(248,244,236,0.7) 1px, transparent 1px)",
          backgroundSize: compact ? "22px 22px" : "34px 34px",
        }}
      />
      {variant === 0 ? (
        <>
          <div
            className="absolute -right-[18%] -top-[34%] aspect-square w-[78%] rounded-full border border-cream/20"
            style={{ background: `color-mix(in srgb, ${accent} 55%, transparent)` }}
          />
          <div className="absolute -right-[4%] top-[22%] aspect-square w-[42%] rounded-full border border-cream/25 bg-cream/10" />
          <div className="absolute right-[17%] top-[43%] aspect-square w-[17%] rounded-full bg-ember" />
        </>
      ) : null}
      {variant === 1 ? (
        <>
          <div className="absolute -left-[12%] top-[20%] h-[14%] w-[92%] -rotate-[18deg] rounded-full bg-cream/90" />
          <div
            className="absolute left-[8%] top-[39%] h-[9%] w-[92%] -rotate-[18deg] rounded-full"
            style={{ background: accent, boxShadow: "0 0 0 1px rgba(248,244,236,0.25)" }}
          />
          <div className="absolute left-[2%] top-[55%] h-[9%] w-[86%] -rotate-[18deg] rounded-full bg-cream/25" />
          <div className="absolute -right-[10%] -top-[12%] aspect-square w-[45%] rounded-full border border-cream/20" />
        </>
      ) : null}
      {variant === 2 ? (
        <>
          <div className="absolute -bottom-[38%] -left-[14%] aspect-square w-[78%] rounded-full border-[22px] border-cream/15" />
          <div
            className="absolute -bottom-[24%] -left-[4%] aspect-square w-[54%] rounded-full"
            style={{ background: `color-mix(in srgb, ${accent} 78%, #171613)` }}
          />
          <div className="absolute right-[12%] top-[16%] h-[34%] w-[3px] rotate-[24deg] bg-cream/50" />
          <div className="absolute right-[24%] top-[12%] h-[28%] w-[3px] rotate-[24deg] bg-cream/25" />
        </>
      ) : null}
      {variant === 3 ? (
        <>
          <div className="absolute -right-[16%] -top-[22%] aspect-square w-[72%] rotate-12 rounded-[28%] border border-cream/20 bg-cream/[0.06]" />
          <div
            className="absolute -right-[8%] top-[6%] aspect-square w-[46%] -rotate-12 rounded-[28%]"
            style={{ background: accent }}
          />
          <div className="absolute right-[19%] top-[25%] aspect-square w-[16%] rotate-12 rounded-[28%] bg-cream/85" />
          <div className="absolute -bottom-[18%] -left-[10%] aspect-square w-[48%] rounded-full border border-cream/15" />
        </>
      ) : null}

      <div className="absolute inset-0 bg-gradient-to-t from-night/70 via-transparent to-transparent" />
      <div className={cn("absolute inset-0 flex flex-col justify-between", compact ? "p-2.5" : "p-4 sm:p-5")}>
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "font-mono uppercase tracking-[0.16em] text-cream/70",
              compact ? "text-[7px] leading-none" : "text-[9px]",
            )}
          >
            {topic ?? "TechStack"}
          </span>
          <span className={cn("rounded-full bg-cream/10 backdrop-blur-sm", compact ? "h-1.5 w-1.5" : "h-2 w-2")} />
        </div>
        <div className="flex items-end justify-between gap-2">
          <span
            className={cn(
              "font-serif font-medium italic leading-[0.8] tracking-[-0.06em] text-cream",
              compact ? "text-[28px]" : "text-[48px] sm:text-[58px]",
            )}
          >
            {label}
          </span>
          {!compact ? (
            <span className="mb-1 hidden font-mono text-[8px] uppercase tracking-[0.18em] text-cream/45 sm:block">
              Read · Think · Build
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

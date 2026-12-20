"use client";

import { useState } from "react";
import { cn } from "@/lib/format";

const SIZES: Record<string, { box: string; text: string }> = {
  xs: { box: "h-6 w-6 rounded-[7px]", text: "text-[9px]" },
  sm: { box: "h-8 w-8 rounded-[9px]", text: "text-[11px]" },
  md: { box: "h-11 w-11 rounded-[12px]", text: "text-sm" },
  lg: { box: "h-16 w-16 rounded-[18px]", text: "text-xl" },
  xl: { box: "h-24 w-24 rounded-[26px]", text: "text-3xl" },
};

function readableTextColor(hex: string): string {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((char) => char + char).join("") : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  // Relative luminance approximation; bright brand colors get dark ink lettering.
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#1b1a17" : "#fffaf3";
}

export function PublicationMark({
  name,
  logoText,
  accent,
  faviconUrl,
  faviconFallbackUrl,
  size = "md",
  className,
}: {
  name?: string;
  logoText: string;
  accent: string;
  faviconUrl?: string | null;
  faviconFallbackUrl?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const dims = SIZES[size] ?? SIZES.md;
  const fg = readableTextColor(accent);
  // stage 0: publisher favicon.ico · stage 1: favicon service · stage 2: monogram
  const [stage, setStage] = useState(0);
  const iconSrc = stage === 0 ? faviconUrl : stage === 1 ? faviconFallbackUrl : null;

  const showIcon = Boolean(iconSrc);

  return (
    <span
      title={name}
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden font-sans font-bold leading-none tracking-[-0.04em] shadow-[inset_0_0_0_1px_rgba(27,26,23,0.08),0_1px_2px_rgba(27,26,23,0.10)]",
        dims.box,
        dims.text,
        className,
      )}
      style={
        showIcon
          ? { backgroundColor: "#fffdf8" }
          : {
              background: `linear-gradient(145deg, color-mix(in srgb, ${accent} 88%, white 12%) 0%, ${accent} 48%, color-mix(in srgb, ${accent} 82%, black 18%) 100%)`,
              color: fg,
            }
      }
    >
      {showIcon ? (
        // Publisher favicons are hotlinked for source identification only.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={iconSrc}
          src={iconSrc ?? ""}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setStage((current) => current + 1)}
          className="relative z-10 h-full w-full object-contain p-[17%]"
        />
      ) : (
        <>
          <span className="relative z-10">{logoText}</span>
          <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/15 to-transparent" />
        </>
      )}
    </span>
  );
}

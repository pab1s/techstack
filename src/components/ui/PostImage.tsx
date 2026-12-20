"use client";

import { useState } from "react";
import { cn } from "@/lib/format";
import { CoverArt } from "./CoverArt";

export function PostImage({
  imageUrl,
  title,
  accent,
  topic,
  className,
  compact = false,
}: {
  imageUrl: string | null;
  title: string;
  accent: string;
  topic?: string;
  className?: string;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(imageUrl) && !failed;

  return (
    <div className={cn("relative overflow-hidden bg-night", className)}>
      {/* Generated art sits underneath so there is never an empty grey box
          while a publisher image is loading (or if it fails to load). */}
      <CoverArt title={title} accent={accent} topic={topic} compact={compact} className="absolute inset-0" />
      {showImage ? (
        // Publisher images are hotlinked, never copied, and skip referrer data.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl ?? ""}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
        />
      ) : null}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-night/10" />
    </div>
  );
}

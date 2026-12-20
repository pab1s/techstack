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
  eager = false,
}: {
  imageUrl: string | null;
  title: string;
  accent: string;
  topic?: string;
  className?: string;
  compact?: boolean;
  /** Above-the-fold previews (hero/feature images) load immediately. */
  eager?: boolean;
}) {
  // Remember which URL failed, not a bare boolean: a recycled component
  // instance must not stay stuck hiding a later post's image.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl;

  return (
    // Fill the parent box by default (`h-full w-full`); callers that pass
    // `absolute inset-0` override `relative` via cn()/tailwind-merge.
    // Without a definite size the absolute children (art + <img>) collapse
    // this container -- and the preview -- to height 0.
    <div className={cn("relative h-full w-full overflow-hidden bg-night", className)}>
      {/* Generated art sits underneath so there is never an empty grey box
          while a publisher image is loading (or if it fails to load). */}
      <CoverArt title={title} accent={accent} topic={topic} compact={compact} className="absolute inset-0" />
      {showImage ? (
        // Publisher images are hotlinked, never copied, and skip referrer data.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl ?? ""}
          alt=""
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(imageUrl)}
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out "
        />
      ) : null}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-night/10" />
    </div>
  );
}

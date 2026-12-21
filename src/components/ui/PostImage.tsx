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
  // PNG/SVG/GIF previews are often transparent diagrams (equation renders,
  // charts): show them whole on white instead of cropped over dark art,
  // where black-on-transparent would be illegible and the generated
  // cover text would show through.
  const isDiagram = Boolean(imageUrl) && /\.(png|svg|gif)(\?.*)?$/i.test(imageUrl ?? "");

  return (
    // Fill the parent box by default (`h-full w-full`); callers that pass
    // `absolute inset-0` override `relative` via cn()/tailwind-merge.
    // Without a definite size the absolute children (art + <img>) collapse
    // this container -- and the preview -- to height 0.
    <div className={cn("relative h-full w-full overflow-hidden bg-night", className)}>
      {showImage ? (
        <>
          <div className={cn("absolute inset-0", isDiagram ? "bg-white" : "bg-night")} />
          {/* Publisher images are hotlinked, never copied, and skip referrer data. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl ?? ""}
            alt=""
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : undefined}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(imageUrl)}
            className={cn(
              "absolute inset-0 h-full w-full transition-transform duration-500 ease-out",
              isDiagram ? "object-contain p-2" : "object-cover object-center",
            )}
          />
        </>
      ) : (
        /* Generated art shows while loading (no image yet) or after a
           load failure, so there is never an empty grey box. */
        <CoverArt title={title} accent={accent} topic={topic} compact={compact} className="absolute inset-0" />
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-night/10" />
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/format";

export function FavoriteButton({
  postId,
  initialFavorited,
  isAuthenticated,
  variant = "icon",
  className,
}: {
  postId: number;
  initialFavorited: boolean;
  isAuthenticated: boolean;
  variant?: "icon" | "pill";
  className?: string;
}) {
  const router = useRouter();
  const [favorited, setFavorited] = useState(initialFavorited);
  const [pending, setPending] = useState(false);
  const [, startTransition] = useTransition();

  async function toggle() {
    if (pending) return;
    if (!isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent("/favorites")}`);
      return;
    }
    const next = !favorited;
    setFavorited(next);
    setPending(true);
    try {
      const response = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ postId, favorited: next }),
      });
      if (response.status === 401) {
        setFavorited(!next);
        router.push(`/login?next=${encodeURIComponent("/favorites")}`);
        return;
      }
      if (!response.ok) throw new Error("Request failed");
      startTransition(() => router.refresh());
    } catch {
      setFavorited(!next);
    } finally {
      setPending(false);
    }
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={favorited}
        aria-label={favorited ? "Remove from favorites" : "Save to favorites"}
        className={cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-[13px] font-semibold tracking-[-0.01em] transition-colors ",
          favorited
            ? "border-ink bg-ink text-paper hover:opacity-85"
            : "border-line-strong bg-card text-ink hover:border-ink/35 hover:bg-paper-deep",
          className,
        )}
      >
        {pending ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : favorited ? (
          <BookmarkCheck className="h-4 w-4" fill="currentColor" strokeWidth={2} />
        ) : (
          <Bookmark className="h-4 w-4" strokeWidth={1.9} />
        )}
        {favorited ? "Saved" : "Save"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={favorited}
      aria-label={favorited ? "Remove from favorites" : "Save to favorites"}
      title={favorited ? "Saved to favorites" : "Save to favorites"}
      className={cn(
        "relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors ",
        favorited
          ? "border-ink bg-ink text-paper"
          : "border-line bg-card/90 text-muted hover:border-ink/25 hover:text-ink",
        className,
      )}
    >
      {pending ? (
        <LoaderCircle className="h-[14px] w-[14px] animate-spin" />
      ) : favorited ? (
        <BookmarkCheck className="h-[15px] w-[15px]" fill="currentColor" strokeWidth={2} />
      ) : (
        <Bookmark className="h-[15px] w-[15px]" strokeWidth={1.9} />
      )}
    </button>
  );
}

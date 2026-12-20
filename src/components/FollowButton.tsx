"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, Plus } from "lucide-react";
import { cn } from "@/lib/format";

export function FollowButton({
  publicationId,
  initialFollowing,
  isAuthenticated,
  size = "sm",
  className,
}: {
  publicationId: number;
  initialFollowing: boolean;
  isAuthenticated: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, setPending] = useState(false);
  const [, startTransition] = useTransition();

  async function toggle() {
    if (pending) return;
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    const next = !following;
    setFollowing(next);
    setPending(true);
    try {
      const response = await fetch("/api/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ publicationId, following: next }),
      });
      if (response.status === 401) {
        setFollowing(!next);
        router.push("/login");
        return;
      }
      if (!response.ok) throw new Error("Request failed");
      startTransition(() => router.refresh());
    } catch {
      setFollowing(!next);
    } finally {
      setPending(false);
    }
  }

  const sizes = {
    sm: "h-8 px-3 text-[12px]",
    md: "h-10 px-4 text-[13px]",
    lg: "h-11 px-5 text-[13.5px]",
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={following}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-sans font-semibold tracking-[-0.01em] transition-all active:scale-[0.98]",
        sizes[size],
        following
          ? "border border-line-strong bg-card text-ink hover:border-ink/30 hover:bg-white"
          : "bg-ink text-cream shadow-[0_8px_18px_-12px_rgba(27,26,23,0.8)] hover:bg-night-soft",
        className,
      )}
    >
      {pending ? (
        <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
      ) : following ? (
        <Check className="h-3.5 w-3.5 text-pine" strokeWidth={2.5} />
      ) : (
        <Plus className="h-3.5 w-3.5 text-ember" strokeWidth={2.4} />
      )}
      {following ? "Following" : "Follow"}
    </button>
  );
}

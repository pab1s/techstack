import Link from "next/link";
import { ArrowUpRight, Bookmark, Check, Sparkles, UsersRound } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { FollowButton } from "@/components/FollowButton";
import { PublicationMark } from "@/components/ui/PublicationMark";
import type { PublicationDirectoryItem } from "@/lib/types";

export function SignInGate({ kind }: { kind: "following" | "favorites" }) {
  const isFollowing = kind === "following";
  const Icon = isFollowing ? UsersRound : Bookmark;
  const points = isFollowing
    ? [
        "Follow the engineering teams whose work you want to keep up with.",
        "New posts from those publications arrive here, newest first.",
        "No inbox clutter. No algorithm deciding what you missed.",
      ]
    : [
        "Tap the bookmark on any brief to keep it here for later.",
        "Your favorites are private to you and sync across your devices.",
        "Come back when you have a quiet ten minutes.",
      ];

  return (
    <div className="relative isolate overflow-hidden rounded-[28px] bg-ink px-6 py-8 text-cream shadow-[0_30px_60px_-40px_rgba(27,26,23,0.9)] sm:px-10 sm:py-11">
      <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-ember/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-36 -left-20 h-72 w-72 rounded-full bg-pine/30 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.09]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #f8f4ec 1px, transparent 1px), linear-gradient(to bottom, #f8f4ec 1px, transparent 1px)",
          backgroundSize: "36px 36px",
          maskImage: "linear-gradient(to right, black, transparent 70%)",
          WebkitMaskImage: "linear-gradient(to right, black, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div className="relative max-w-[560px]">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-cream/10 bg-cream/[0.07] text-ember">
          <Icon className="h-5 w-5" strokeWidth={1.9} />
        </span>
        <p className="eyebrow mt-6 text-cream/45">
          {isFollowing ? "Your publications" : "Saved for later"}
        </p>
        <h2 className="mt-2 font-serif text-[32px] font-medium leading-[1.05] tracking-[-0.035em] sm:text-[40px]">
          {isFollowing ? (
            <>
              Your own corner of the <em className="italic text-ember">reading room.</em>
            </>
          ) : (
            <>
              Keep the good ones <em className="italic text-ember">close.</em>
            </>
          )}
        </h2>
        <ul className="mt-6 space-y-2.5">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-cream/75">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ember/20 text-ember">
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
              </span>
              {point}
            </li>
          ))}
        </ul>
        <div className="mt-7 flex flex-wrap items-center gap-2.5">
          <Link href="/login" className={buttonClasses("primary", "md", "h-11 px-5")}>
            Sign in
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-cream/15 bg-cream/[0.05] px-5 text-[13.5px] font-semibold text-cream transition-colors hover:border-cream/30 hover:bg-cream/10"
          >
            Create a free account
          </Link>
        </div>
        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-cream/35">
          Just looking? Try the one-click demo on the sign-in page.
        </p>
      </div>
    </div>
  );
}

export function EmptyFollowing() {
  return (
    <div className="rounded-[28px] border border-line bg-card/80 px-6 py-9 sm:px-9">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-ember-soft text-ember-dark">
        <UsersRound className="h-5 w-5" />
      </span>
      <h2 className="mt-5 font-serif text-[28px] font-medium leading-tight tracking-[-0.03em] text-ink">
        Your library is waiting to be built.
      </h2>
      <p className="mt-2 max-w-[520px] text-[13.5px] leading-relaxed text-ink-soft">
        Start with a few teams whose engineering writing you already trust. Their new posts will
        show up here as soon as they publish.
      </p>
      <Link href="/publications" className={buttonClasses("primary", "sm", "mt-5")}>
        Browse all publications
        <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export function EmptyFavorites() {
  return (
    <div className="rounded-[28px] border border-line bg-card/80 px-6 py-9 sm:px-9">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-ember-soft text-ember-dark">
        <Bookmark className="h-5 w-5" />
      </span>
      <h2 className="mt-5 font-serif text-[28px] font-medium leading-tight tracking-[-0.03em] text-ink">
        Nothing saved yet — only good intentions.
      </h2>
      <p className="mt-2 max-w-[520px] text-[13.5px] leading-relaxed text-ink-soft">
        Tap the bookmark on any post and it will wait for you here. Your favorites are private and
        always in sync.
      </p>
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Link href="/popular" className={buttonClasses("primary", "sm")}>
          <Sparkles className="h-3.5 w-3.5" />
          Find something popular
        </Link>
        <Link href="/latest" className={buttonClasses("secondary", "sm")}>
          Browse the latest
        </Link>
      </div>
    </div>
  );
}

export function FollowSuggestions({
  publications,
  isAuthenticated,
}: {
  publications: PublicationDirectoryItem[];
  isAuthenticated: boolean;
}) {
  if (publications.length === 0) return null;
  return (
    <div className="rounded-[24px] border border-line bg-card/60 p-5 sm:p-6">
      <p className="eyebrow text-muted">Good places to start</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {publications.map((publication) => (
          <div
            key={publication.id}
            className="flex flex-col rounded-2xl border border-line bg-card p-4"
          >
            <div className="flex items-center gap-2.5">
              <PublicationMark
                name={publication.name}
                logoText={publication.logoText}
                accent={publication.accent}
                faviconUrl={publication.faviconUrl}
                faviconFallbackUrl={publication.faviconFallbackUrl}
                size="md"
              />
              <div className="min-w-0">
                <Link
                  href={`/publications/${publication.slug}`}
                  className="block truncate text-[13px] font-semibold leading-tight text-ink hover:text-ember-dark"
                >
                  {publication.name}
                </Link>
                <p className="mt-0.5 truncate text-[11px] text-muted">{publication.companyName}</p>
              </div>
            </div>
            <p className="mt-3 line-clamp-2 flex-1 text-[12px] leading-relaxed text-ink-soft">
              {publication.tagline}
            </p>
            <div className="mt-3">
              <FollowButton
                publicationId={publication.id}
                initialFollowing={publication.isFollowing}
                isAuthenticated={isAuthenticated}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

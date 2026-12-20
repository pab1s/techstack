import Link from "next/link";
import { getPopularPosts, getPublications, getRisingPublications } from "@/lib/queries";
import { cn, formatCompactNumber } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";
import { FollowButton } from "@/components/FollowButton";
import { SearchBox } from "@/components/layout/SearchBox";
import { LogoMark } from "@/components/Logo";
import { buttonClasses } from "@/components/ui/button";

function GuestCard() {
  return (
    <section className="rail-hide-shorter rounded-2xl bg-card p-4 xl:p-5 text-center">
      <div className="rail-hide-short flex justify-center">
        <LogoMark size={24} />
      </div>
      <h2 className="mt-3 text-[17px] font-semibold text-ink">Log in or sign up</h2>
      <p className="rail-hide-short mx-auto mt-1 line-clamp-2 max-w-[280px] text-[12.5px] leading-relaxed text-muted">
        Follow the publications you care about and save the posts worth revisiting.
      </p>
      <Link href="/signup" className={buttonClasses("primary", "md", "mt-3 h-9 w-full")}>
        Create your account
      </Link>
      <Link
        href="/login"
        className="mt-2 flex h-9 w-full items-center justify-center rounded-lg bg-paper-deep text-[13.5px] font-semibold text-ink transition-colors hover:bg-line"
      >
        Sign in
      </Link>
    </section>
  );
}

export function RightRail({
  viewerId,
  activeTopicSlug = null,
  activeTopicName = null,
}: {
  viewerId: number | null;
  activeTopicSlug?: string | null;
  activeTopicName?: string | null;
}) {
  const isAuthenticated = Boolean(viewerId);
  const ranked = getPopularPosts(10, "all", viewerId);
  const popular = [] as typeof ranked;
  const seenPublications = new Set<number>();
  for (const post of ranked) {
    if (seenPublications.has(post.publication.id)) continue;
    seenPublications.add(post.publication.id);
    popular.push(post);
    if (popular.length === 5) break;
  }
  for (const post of ranked) {
    if (popular.length >= 5) break;
    if (!popular.some((item) => item.id === post.id)) popular.push(post);
  }

  const allPublications = getPublications(viewerId);
  const followingById = new Map(allPublications.map((publication) => [publication.id, publication.isFollowing]));
  const suggestions = [
    ...allPublications.filter((publication) => !publication.isFollowing),
    ...allPublications.filter((publication) => publication.isFollowing),
  ].slice(0, 8);

  // Orange dot = published within the last 7 days of the newest post in the set.
  const newestMs = Math.max(
    0,
    ...suggestions.map((publication) => Date.parse(publication.latestPostAt ?? "") || 0),
  );
  const isRecentlyActive = (latestPostAt: string | null) =>
    Boolean(latestPostAt) && newestMs - Date.parse(latestPostAt as string) <= 7 * 24 * 60 * 60 * 1000;

  if (activeTopicSlug && activeTopicName) {
    const rising = getRisingPublications(activeTopicSlug, viewerId, 5);
    return (
      <div className="rail-shell flex flex-col gap-3 p-4 xl:p-5">
        <SearchBox />
        {!isAuthenticated ? <GuestCard /> : null}
        <section className="rounded-2xl bg-card p-4 xl:p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="whitespace-nowrap text-[19px] font-semibold text-ink xl:text-[20px]">Rising in {activeTopicName}</h2>
          <Link
            href={`/topics/${activeTopicSlug}`}
            className="text-[13px] font-medium text-muted transition-colors hover:text-ink"
          >
            See all
          </Link>
        </div>
        <ol>
          {rising.map((publication, index) => (
            <li
              key={publication.id}
              className={cn("group flex items-center gap-2.5 border-b border-line/70 py-1.5 last:border-b-0 last:pb-1", index === 4 && "rail-hide-short")}
            >
              <span className="w-3.5 shrink-0 text-center text-[11px] font-medium tabular-nums text-faint">
                {index + 1}
              </span>
              <PublicationMark
                name={publication.name}
                logoText={publication.logoText}
                accent={publication.accent}
                faviconUrl={publication.faviconUrl}
                faviconFallbackUrl={publication.faviconFallbackUrl}
                size="md"
                className="h-10 w-10"
              />
              <span className="min-w-0 flex-1">
                <Link
                  href={`/publications/${publication.slug}`}
                  className="block truncate text-[15px] font-semibold leading-snug tracking-[-0.01em] text-ink decoration-ink/40 underline-offset-[3px] group-hover:underline"
                >
                  {publication.name}
                </Link>
                <span className="mt-0.5 block truncate text-[12.5px] text-muted">
                  {publication.companyName} · {publication.topicPostCount}{" "}
                  {publication.topicPostCount === 1 ? "post" : "posts"}
                </span>
              </span>
              <FollowButton
                publicationId={publication.id}
                initialFollowing={publication.isFollowing}
                isAuthenticated={isAuthenticated}
                size="sm"
                className="h-8 shrink-0 rounded-lg bg-ember-soft px-2.5 text-[12px] text-ember-dark hover:bg-ember hover:text-white"
              />
            </li>
          ))}
        </ol>
        </section>
      </div>
    );
  }

  return (
    <div className="rail-shell flex flex-col gap-3 p-4 xl:p-5">
      <SearchBox />
      {!isAuthenticated ? <GuestCard /> : null}
      {/* Publications */}
      <section className="rounded-2xl bg-card p-4 xl:p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="whitespace-nowrap text-[19px] font-semibold text-ink xl:text-[20px]">Publications</h2>
          <Link
            href="/publications"
            className="text-[13px] font-medium text-muted transition-colors hover:text-ink"
          >
            See all
          </Link>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {suggestions.map((publication) => (
            <Link
              key={publication.id}
              href={`/publications/${publication.slug}`}
              aria-label={publication.name}
              className="group flex min-w-0 flex-col items-center gap-1.5 text-center"
            >
              <span className="relative">
                <PublicationMark
                  name={publication.name}
                  logoText={publication.logoText}
                  accent={publication.accent}
                  faviconUrl={publication.faviconUrl}
                  faviconFallbackUrl={publication.faviconFallbackUrl}
                  size="md"
                  className="h-9 w-9 ring-1 ring-line"
                />
                {isRecentlyActive(publication.latestPostAt) ? (
                  <span
                    className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-ember ring-2 ring-card"
                    aria-hidden="true"
                  />
                ) : null}
              </span>
              <span className="w-full truncate text-[12px] leading-tight text-ink-soft transition-colors group-hover:text-ink">
                {publication.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Most discussed */}
      <section className="rounded-2xl bg-card p-4 xl:p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="whitespace-nowrap text-[19px] font-semibold text-ink xl:text-[20px]">Most discussed, ever.</h2>
          <Link
            href="/popular?window=all"
            className="text-[13px] font-medium text-muted transition-colors hover:text-ink"
          >
            See all
          </Link>
        </div>
        <ol>
          {popular.map((post, index) => (
            <li
              key={post.id}
              className={cn("group flex items-center gap-2.5 border-b border-line/70 py-1.5 last:border-b-0 last:pb-1", index === 4 && "rail-hide-short")}
            >
              <span className="w-3.5 shrink-0 text-center text-[11px] font-medium tabular-nums text-faint">
                {index + 1}
              </span>
              <PublicationMark
                name={post.publication.name}
                logoText={post.publication.logoText}
                accent={post.publication.accent}
                faviconUrl={post.publication.faviconUrl}
                faviconFallbackUrl={post.publication.faviconFallbackUrl}
                size="md"
                className="h-10 w-10"
              />
              <span className="min-w-0 flex-1">
                <Link
                  href={`/posts/${post.slug}`}
                  className="block truncate text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-ink decoration-ink/40 underline-offset-[3px] group-hover:underline"
                >
                  {post.title}
                </Link>
                <span className="mt-0.5 block truncate text-[11px] text-muted">
                  {post.publication.name} · {formatCompactNumber(post.hnPoints)} pts
                </span>
              </span>
              <FollowButton
                publicationId={post.publication.id}
                initialFollowing={followingById.get(post.publication.id) ?? false}
                isAuthenticated={isAuthenticated}
                size="sm"
                className="h-8 shrink-0 rounded-lg bg-ember-soft px-2.5 text-[12px] text-ember-dark hover:bg-ember hover:text-white"
              />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

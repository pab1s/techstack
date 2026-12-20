import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import {
  getPopularPosts,
  getPublications,
  getSiteStats,
  getTopics,
} from "@/lib/queries";
import { formatCompactNumber } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";
import { TopicIcon } from "@/components/ui/TopicIcon";
import { FollowButton } from "@/components/FollowButton";

export function RightRail({ viewerId }: { viewerId: number | null }) {
  const isAuthenticated = Boolean(viewerId);
  const ranked = getPopularPosts(10, "all", viewerId);
  const popular = [] as typeof ranked;
  const seenPublications = new Set<number>();
  for (const post of ranked) {
    if (seenPublications.has(post.publication.id)) continue;
    seenPublications.add(post.publication.id);
    popular.push(post);
    if (popular.length === 3) break;
  }
  for (const post of ranked) {
    if (popular.length >= 3) break;
    if (!popular.some((item) => item.id === post.id)) popular.push(post);
  }

  const topics = getTopics()
    .filter((topic) => topic.postCount > 0)
    .sort((a, b) => b.postCount - a.postCount)
    .slice(0, 5);

  const allPublications = getPublications(viewerId);
  const suggestions = [
    ...allPublications.filter((publication) => !publication.isFollowing),
    ...allPublications.filter((publication) => publication.isFollowing),
  ].slice(0, 3);
  const stats = getSiteStats();

  return (
    <div className="space-y-5">
      {/* The Stack */}
      <section className="overflow-hidden rounded-[24px] border border-line bg-card/80 shadow-[0_18px_40px_-34px_rgba(27,26,23,0.45)]">
        <div className="flex items-center justify-between border-b border-line px-5 pb-3.5 pt-5">
          <div>
            <p className="eyebrow text-ember">The Stack</p>
            <h2 className="mt-1 font-serif text-[22px] font-medium leading-tight tracking-[-0.025em] text-ink">
              Most discussed, ever.
            </h2>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-[11px] font-bold text-[#ff6600]">
            Y
          </span>
        </div>
        <ol className="px-5">
          {popular.map((post, index) => (
            <li
              key={post.id}
              className="group border-b border-line/80 py-3.5 last:border-b-0 last:pb-4"
            >
              <Link href={`/posts/${post.slug}`} className="flex gap-3">
                <span className="mt-0.5 w-5 shrink-0 font-mono text-[10px] font-medium tabular-nums text-faint">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-muted">
                    <PublicationMark
                      logoText={post.publication.logoText}
                      accent={post.publication.accent}
                      faviconUrl={post.publication.faviconUrl}
                      faviconFallbackUrl={post.publication.faviconFallbackUrl}
                      size="xs"
                      className="!h-4 !w-4 !rounded-[5px] !text-[7px]"
                    />
                    <span className="truncate">{post.publication.name}</span>
                  </span>
                  <span className="mt-1.5 block font-serif text-[15.5px] font-medium leading-[1.22] tracking-[-0.015em] text-ink decoration-ember/50 underline-offset-[3px] group-hover:underline">
                    {post.title}
                  </span>
                  <span className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-muted">
                    <span className="font-semibold text-ember-dark">
                      {formatCompactNumber(post.hnPoints)} points
                    </span>
                    <span className="text-faint">·</span>
                    <span>{formatCompactNumber(post.hnComments)} comments</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <Link
          href="/popular?window=all"
          className="flex items-center justify-between border-t border-line bg-paper/60 px-5 py-3 text-[11.5px] font-semibold text-ink-soft transition-colors hover:bg-paper hover:text-ember-dark"
        >
          See the full ranking
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>

      {/* Topics */}
      <section className="rounded-[24px] border border-line bg-card/70 p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="eyebrow text-muted">Browse by thread</h2>
          <Link
            href="/topics"
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-muted transition-colors hover:text-ember-dark"
          >
            All topics
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="space-y-0.5">
          {topics.map((topic) => (
            <Link
              key={topic.slug}
              href={`/topics/${topic.slug}`}
              className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-paper"
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]"
                style={{
                  backgroundColor: `color-mix(in srgb, ${topic.accent} 13%, transparent)`,
                  color: topic.accent,
                }}
              >
                <TopicIcon icon={topic.icon} className="h-[15px] w-[15px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold tracking-[-0.01em] text-ink">
                  {topic.name}
                </span>
                <span className="block text-[10.5px] text-muted">
                  {topic.postCount} {topic.postCount === 1 ? "post" : "posts"}
                </span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink-soft" />
            </Link>
          ))}
        </div>
      </section>

      {/* Publications */}
      <section className="rounded-[24px] border border-line bg-card/70 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="eyebrow text-muted">Publications to follow</h2>
          <Link
            href="/publications"
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-muted transition-colors hover:text-ember-dark"
          >
            {stats.publications} sources
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="space-y-3.5">
          {suggestions.map((publication) => (
            <div key={publication.id} className="flex items-start gap-2.5">
              <PublicationMark
                name={publication.name}
                logoText={publication.logoText}
                accent={publication.accent}
                faviconUrl={publication.faviconUrl}
                faviconFallbackUrl={publication.faviconFallbackUrl}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/publications/${publication.slug}`}
                  className="block truncate text-[12.5px] font-semibold leading-tight tracking-[-0.01em] text-ink transition-colors hover:text-ember-dark"
                >
                  {publication.name}
                </Link>
                <p className="mt-0.5 line-clamp-1 text-[11px] leading-snug text-muted">
                  {publication.tagline}
                </p>
                <div className="mt-2">
                  <FollowButton
                    publicationId={publication.id}
                    initialFollowing={publication.isFollowing}
                    isAuthenticated={isAuthenticated}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <p className="px-2 text-[11px] leading-relaxed text-muted">
        <span className="font-semibold text-ink-soft">Ranked by people, not clicks.</span> Popular
        uses real Hacker News points and comments.{" "}
        <Link href="/about" className="link-underline font-medium text-ink-soft">
          How it works
        </Link>
      </p>
    </div>
  );
}

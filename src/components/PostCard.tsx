import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PostCardData } from "@/lib/types";
import { cn, formatDate, readingTimeLabel } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";
import { PostImage } from "@/components/ui/PostImage";
import { HnBadge } from "@/components/HnBadge";
import { FavoriteButton } from "@/components/FavoriteButton";

export function PostCard({
  post,
  isAuthenticated,
  className,
  showDivider = true,
  compact = false,
}: {
  post: PostCardData;
  isAuthenticated: boolean;
  className?: string;
  showDivider?: boolean;
  compact?: boolean;
}) {
  const readTime = readingTimeLabel(post.readingMinutes);
  const primaryTopic = post.topics[0]?.name;

  return (
    <article
      className={cn(
        "group relative",
        showDivider ? "border-b border-line" : "",
        compact ? "py-4" : "py-5 sm:py-6",
        className,
      )}
    >
      <div className={cn("flex items-start", compact ? "gap-3.5" : "gap-4 sm:gap-7")}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted">
            <Link
              href={`/publications/${post.publication.slug}`}
              className="inline-flex items-center gap-1.5 rounded-md font-semibold text-ink transition-colors hover:text-ember"
            >
              <PublicationMark
                name={post.publication.name}
                logoText={post.publication.logoText}
                accent={post.publication.accent}
                faviconUrl={post.publication.faviconUrl}
                faviconFallbackUrl={post.publication.faviconFallbackUrl}
                size="xs"
              />
              <span className="max-w-[190px] truncate">{post.publication.name}</span>
            </Link>
            <span className="text-faint" aria-hidden="true">
              ·
            </span>
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            {readTime ? (
              <>
                <span className="hidden text-faint sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline">{readTime}</span>
              </>
            ) : null}
          </div>

          <Link href={`/posts/${post.slug}`} className="mt-2.5 block">
            <h3
              className={cn(
                "font-serif font-medium leading-[1.14] tracking-[-0.028em] text-ink decoration-ember/50 underline-offset-[5px] transition-colors group-hover:text-ember-dark group-hover:underline",
                compact ? "text-[19px] sm:text-[21px]" : "text-[21px] sm:text-[25px]",
              )}
            >
              {post.title}
            </h3>
          </Link>

          <p
            className={cn(
              "mt-2 leading-[1.6] text-ink-soft",
              compact ? "line-clamp-2 text-[13px]" : "line-clamp-2 text-[13.5px] sm:text-[14px]",
            )}
          >
            {post.excerpt}
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-2">
            {post.topics.slice(0, compact ? 1 : 2).map((topic) => (
              <Link
                key={topic.slug}
                href={`/topics/${topic.slug}`}
                className="inline-flex h-6 items-center rounded-full border border-line bg-card/70 px-2.5 text-[10.5px] font-semibold tracking-[0.01em] text-ink-soft transition-colors hover:border-ink/25 hover:bg-white hover:text-ink"
              >
                {topic.name}
              </Link>
            ))}
            <HnBadge points={post.hnPoints} comments={post.hnComments} storyUrl={post.hnStoryUrl} size="xs" />

            <div className="ml-auto flex items-center gap-2">
              <a
                href={post.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-0.5 text-[11.5px] font-semibold text-muted transition-colors hover:text-ember sm:inline-flex"
              >
                Read on {post.publication.companyName}
                <ArrowUpRight className="h-3 w-3" />
              </a>
              <FavoriteButton
                postId={post.id}
                initialFavorited={post.isFavorited}
                isAuthenticated={isAuthenticated}
              />
            </div>
          </div>
        </div>

        <Link
          href={`/posts/${post.slug}`}
          aria-label={post.title}
          className={cn(
            "relative block shrink-0 overflow-hidden rounded-[16px] bg-paper-deep ring-1 ring-line/70 sm:rounded-[20px]",
            compact ? "aspect-[4/3] w-[88px] sm:w-[144px]" : "aspect-[4/3] w-[104px] sm:aspect-[16/11] sm:w-[196px] lg:w-[208px]",
          )}
        >
          <PostImage
            imageUrl={post.imageUrl}
            title={post.title}
            accent={post.publication.accent}
            topic={primaryTopic}
            compact={compact}
            className="absolute inset-0"
          />
        </Link>
      </div>
    </article>
  );
}

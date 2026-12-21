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
  // Diagrams (charts, equations, renders) are illegible in a small
  // object-contain thumbnail, so on mobile they stack full-width above
  // the title; at @md and up every card returns to the side-by-side row.
  // Photos crop-read fine as thumbnails, so they keep the row (larger).
  const isDiagram = Boolean(post.imageUrl) && /\.(png|svg|gif)(\?.*)?$/i.test(post.imageUrl ?? "");
  const stackedImage = !compact && isDiagram;

  return (
    <article
      className={cn(
        "group relative",
        showDivider ? "border-b border-line" : "",
        compact ? "py-4" : "py-5 @md:py-6",
        className,
      )}
    >
      <div
        className={cn(
          compact
            ? "flex items-start gap-3.5"
            : stackedImage
              ? "flex flex-col gap-4 @md:flex-row @md:items-start @md:gap-5"
              : "flex items-start gap-4 @md:gap-5",
        )}
      >
        <div className={cn("min-w-0 flex-1", stackedImage && "order-2 w-full @md:order-1 @md:w-auto")}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted">
            <Link
              href={`/publications/${post.publication.slug}`}
              className="inline-flex items-center gap-1.5 rounded-md font-semibold text-ink transition-colors hover:text-ink"
            >
              <PublicationMark
                name={post.publication.name}
                logoText={post.publication.logoText}
                accent={post.publication.accent}
                faviconUrl={post.publication.faviconUrl}
                faviconFallbackUrl={post.publication.faviconFallbackUrl}
                size="sm"
              />
              <span className={cn("truncate", stackedImage ? "max-w-[190px]" : "max-w-[118px] @md:max-w-[190px]")}>{post.publication.name}</span>
            </Link>
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            {readTime ? (
              <>
                <span className="hidden @sm:inline">{readTime}</span>
              </>
            ) : null}
          </div>

          <Link href={`/posts/${post.slug}`} className="mt-2.5 block">
            <h3
              className={cn(
                "font-semibold leading-[1.18] tracking-[-0.02em] text-ink decoration-ink/40 underline-offset-[5px] transition-colors group-hover:text-ink group-hover:underline",
                compact ? "text-[19px] @sm:text-[21px]" : stackedImage ? "text-[21px] @md:text-[20px]" : "text-[20px]",
              )}
            >
              {post.title}
            </h3>
          </Link>

          {compact ? (
            <p className="mt-2 line-clamp-2 text-[13px] leading-[1.6] text-ink-soft">{post.excerpt}</p>
          ) : stackedImage ? (
            // Wrapper carries @md:hidden: line-clamp's own display would
            // otherwise win the cascade over the variant at @md.
            <div className="@md:hidden">
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-[1.6] text-ink-soft">{post.excerpt}</p>
            </div>
          ) : (
            <div className="@md:hidden">
              <p className="mt-1.5 line-clamp-1 text-[12.5px] leading-[1.6] text-ink-soft">{post.excerpt}</p>
            </div>
          )}

        </div>

        <Link
          href={`/posts/${post.slug}`}
          aria-label={post.title}
          className={cn(
            "relative block shrink-0 overflow-hidden rounded-lg bg-paper-deep ring-1 ring-line/70",
            compact
              ? "aspect-[4/3] w-[88px] @sm:w-[120px]"
              : stackedImage
                ? "order-1 aspect-[16/9] w-full @md:order-2 @md:aspect-[3/2] @md:w-[120px]"
                : post.imageUrl
                  ? "aspect-[4/3] w-[128px] @md:aspect-[3/2] @md:w-[120px]"
                  : "aspect-[3/2] w-[104px] @md:w-[120px]",
          )}
        >
          <PostImage
            imageUrl={post.imageUrl}
            title={post.title}
            accent={post.publication.accent}
            topic={primaryTopic}
            compact={compact || !stackedImage}
            className="absolute inset-0"
          />
        </Link>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-2">
        {(compact ? post.topics.slice(0, 1) : []).map((topic) => (
          <Link
            key={topic.slug}
            href={`/topics/${topic.slug}`}
            className="inline-flex h-8 items-center rounded-md border border-line bg-card/70 px-2.5 text-[10.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:bg-paper-deep hover:text-ink"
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
            className="hidden items-center gap-0.5 text-[11.5px] font-semibold text-muted transition-colors hover:text-ink @sm:inline-flex"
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
    </article>
  );
}

import Link from "next/link";
import type { PostCardData } from "@/lib/types";
import { formatDate, readingTimeLabel } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";
import { PostImage } from "@/components/ui/PostImage";
import { CoverArt } from "@/components/ui/CoverArt";

/**
 * Full-width hero used on the home page. Below @sm the headline sits
 * below the image on paper — publisher images often carry burned-in
 * text that collides with an overlaid headline at phone width. At
 * @sm and up the headline overlays the image (original treatment).
 */
export function FeaturedPostCard({ post }: { post: PostCardData }) {
  const readTime = readingTimeLabel(post.readingMinutes);
  const topic = post.topics[0]?.name;

  return (
    <article className="group relative overflow-hidden rounded-xl border border-line bg-card @sm:bg-night">
      <Link
        href={`/posts/${post.slug}`}
        aria-label={post.title}
        className="relative flex flex-col @sm:block @sm:aspect-[21/9]"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden @sm:absolute @sm:inset-0 @sm:aspect-auto">
          {post.imageUrl ? (
            <PostImage
              imageUrl={post.imageUrl}
              title={post.title}
              accent={post.publication.accent}
              topic={topic}
              eager
              className="absolute inset-0 h-full w-full"
            />
          ) : (
            <CoverArt
              title={post.title}
              accent={post.publication.accent}
              topic={topic}
              className="absolute inset-0 h-full w-full"
            />
          )}
        </div>

        {/* Legibility scrim for the overlaid headline (@sm and up only) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-3/5 bg-gradient-to-t from-night/85 via-night/35 to-transparent @sm:block" />

        <div className="flex flex-wrap items-center gap-2 px-4 pt-4 @sm:absolute @sm:left-4 @sm:top-4 @sm:px-0 @sm:pt-0">
          <span className="inline-flex items-center rounded bg-night px-2 py-1 text-[11px] font-semibold text-cream">
            Editor&apos;s pick
          </span>
          {post.hnPoints > 0 ? (
            <span className="inline-flex items-center gap-2 rounded bg-night px-2.5 py-1.5 text-[11px] font-medium text-cream">
              <span className="flex h-4 w-4 items-center justify-center rounded-[4px] bg-[#ff6600] text-[8.5px] font-bold leading-none text-white">
                Y
              </span>
              {post.hnPoints.toLocaleString()} points on Hacker News
            </span>
          ) : null}
        </div>

        <div className="p-4 pt-3 @sm:absolute @sm:inset-x-0 @sm:bottom-0 @sm:p-6">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-medium text-muted @sm:text-cream/85">
            <PublicationMark
              name={post.publication.name}
              logoText={post.publication.logoText}
              accent={post.publication.accent}
              faviconUrl={post.publication.faviconUrl}
              faviconFallbackUrl={post.publication.faviconFallbackUrl}
              size="xs"
            />
            <span>{post.publication.name}</span>
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            {readTime ? <span>{readTime}</span> : null}
          </p>
          <h2 className="mt-1.5 max-w-[820px] text-[22px] font-semibold leading-[1.12] tracking-[-0.02em] text-ink decoration-ink/40 underline-offset-[6px] group-hover:underline xs:text-[24px] @sm:text-white @sm:decoration-white/60 @md:text-[34px]">
            {post.title}
          </h2>
          <p className="mt-2 hidden max-w-[640px] truncate text-[13px] leading-relaxed text-cream/75 @md:block">
            {post.excerpt}
          </p>
        </div>
      </Link>
    </article>
  );
}

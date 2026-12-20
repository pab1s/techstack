import Link from "next/link";
import { ArrowUpRight, Bookmark } from "lucide-react";
import type { PostCardData } from "@/lib/types";
import { formatDate, readingTimeLabel } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";
import { PostImage } from "@/components/ui/PostImage";
import { CoverArt } from "@/components/ui/CoverArt";
import { HnBadge } from "@/components/HnBadge";
import { buttonClasses } from "@/components/ui/button";

/**
 * Editorial hero card used on the home page. The top half is a full-bleed
 * publisher image; below it, the post is framed like a magazine cover story.
 */
export function FeaturedPostCard({ post }: { post: PostCardData }) {
  const readTime = readingTimeLabel(post.readingMinutes);
  const topic = post.topics[0]?.name;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-ink/10 bg-card shadow-[0_30px_60px_-38px_rgba(27,26,23,0.55),0_2px_4px_rgba(27,26,23,0.04)]">
      <Link
        href={`/posts/${post.slug}`}
        aria-label={post.title}
        className="relative block aspect-[16/9] overflow-hidden bg-night"
      >
        {post.imageUrl ? (
          <PostImage
            imageUrl={post.imageUrl}
            title={post.title}
            accent={post.publication.accent}
            topic={topic}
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
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-night/75 to-transparent" />
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-cream/15 bg-night/65 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.15em] text-cream backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-ember" />
          Editor&apos;s pick
        </span>
        {post.hnPoints > 0 ? (
          <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-cream/15 bg-night/65 px-2.5 py-1.5 text-[11px] font-medium text-cream backdrop-blur-md">
            <span className="flex h-4 w-4 items-center justify-center rounded-[4px] bg-[#ff6600] text-[8.5px] font-bold leading-none text-white">
              Y
            </span>
            {post.hnPoints.toLocaleString()} points on Hacker News
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted">
          <Link
            href={`/publications/${post.publication.slug}`}
            className="inline-flex items-center gap-1.5 font-semibold text-ink transition-colors hover:text-ember"
          >
            <PublicationMark
              name={post.publication.name}
              logoText={post.publication.logoText}
              accent={post.publication.accent}
              faviconUrl={post.publication.faviconUrl}
              faviconFallbackUrl={post.publication.faviconFallbackUrl}
              size="xs"
            />
            {post.publication.name}
          </Link>
          <span className="text-faint">·</span>
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          {readTime ? (
            <>
              <span className="text-faint">·</span>
              <span>{readTime}</span>
            </>
          ) : null}
        </div>

        <Link href={`/posts/${post.slug}`} className="mt-3 block">
          <h2 className="font-serif text-[27px] font-medium leading-[1.08] tracking-[-0.035em] text-ink decoration-ember/50 underline-offset-[6px] transition-colors group-hover:text-ember-dark group-hover:underline sm:text-[32px]">
            {post.title}
          </h2>
        </Link>

        <p className="mt-2.5 line-clamp-2 text-[13.5px] leading-[1.6] text-ink-soft">{post.excerpt}</p>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
          <Link href={`/posts/${post.slug}`} className={buttonClasses("dark", "sm", "h-9 px-4")}>
            <Bookmark className="h-3.5 w-3.5 text-ember" />
            Read the brief
          </Link>
          <a
            href={post.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-[12px] font-semibold text-ink-soft transition-colors hover:bg-ink/[0.055] hover:text-ink"
          >
            Read on {post.publication.companyName}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <HnBadge
            points={post.hnPoints}
            comments={post.hnComments}
            storyUrl={post.hnStoryUrl}
            size="xs"
            showComments={false}
            className="ml-auto hidden xl:inline-flex"
          />
        </div>
      </div>
    </article>
  );
}

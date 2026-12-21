import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  Bookmark,
  Clock3,
  ExternalLink,
  Globe,
  MessageCircle,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getPostBySlug } from "@/lib/queries";
import { formatDate, readingTimeLabel } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";
import { PostImage } from "@/components/ui/PostImage";
import { CoverArt } from "@/components/ui/CoverArt";
import { FavoriteButton } from "@/components/FavoriteButton";
import { FollowButton } from "@/components/FollowButton";
import { HnBadge } from "@/components/HnBadge";
import { buttonClasses } from "@/components/ui/button";
import { PostList, SectionHeading } from "@/components/explore/PostList";
import { SearchBox } from "@/components/layout/SearchBox";

export const dynamic = "force-dynamic";

type PostPageProps = {
  params: Promise<{ slug: string }>;
};

function sourceHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function lowerFirst(value: string): string {
  if (!value) return value;
  return value[0].toLowerCase() + value.slice(1);
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug, null);
  if (!post) return { title: "Brief not found" };
  return {
    title: post.title,
    description: post.excerpt,
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const viewerId = user?.id ?? null;
  const isAuthenticated = Boolean(viewerId);

  const post = getPostBySlug(slug, viewerId);
  if (!post) notFound();

  const publication = post.publicationDetails;
  const primaryTopic = post.topics[0];
  const readTime = readingTimeLabel(post.readingMinutes);
  const hasHn = post.hnPoints > 0 || post.hnComments > 0;
  const host = sourceHost(post.canonicalUrl);
  const related = post.related.slice(0, 4);

  const originalCard = (
          <section className="rounded-2xl border border-line bg-card p-5">
            <p className="eyebrow text-ink">The original</p>
            <div className="mt-4 flex items-start gap-3.5">
              <PublicationMark
                name={publication.name}
                logoText={publication.logoText}
                accent={publication.accent}
                faviconUrl={publication.faviconUrl}
                faviconFallbackUrl={publication.faviconFallbackUrl}
                size="lg"
                className="h-16 w-24"
              />
              <div className="min-w-0">
                <p className="font-sans text-[10px] text-muted">
                  {publication.companyName}
                </p>
                <h2 className="mt-1 break-words font-serif text-[20px] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
                  <Link
                    href={`/publications/${publication.slug}`}
                    className="decoration-ink/40 underline-offset-[4px] transition-colors hover:text-ink hover:underline"
                  >
                    {publication.name}
                  </Link>
                </h2>
              </div>
            </div>

            {publication.tagline ? (
              <p className="mt-3.5 text-[13.5px] font-medium leading-snug text-ink-soft">
                {publication.tagline}
              </p>
            ) : null}
            {publication.description ? (
              <p className="mt-2 text-[12.5px] leading-[1.65] text-muted">
                {publication.description}
              </p>
            ) : null}

            <div className="mt-4">
              <FollowButton
                key={`side-follow-${publication.id}-${publication.isFollowing}`}
                publicationId={publication.id}
                initialFollowing={publication.isFollowing}
                isAuthenticated={isAuthenticated}
                size="md"
              />
            </div>

            <div className="mt-4 space-y-0 border-t border-line pt-1">
              <a
                href={publication.homepageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 py-2.5 text-[12.5px] font-semibold text-ink-soft transition-colors hover:text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <Globe className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  Visit {publication.name}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={post.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 border-t border-line py-2.5 text-[12.5px] font-semibold text-ink-soft transition-colors hover:text-ink"
              >
                <span className="inline-flex items-center gap-2">
                  <ExternalLink className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  Read the original article
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </section>
  );

  const whyParts: string[] = [
    `Selected from ${publication.name}, ${publication.companyName}'s publisher-owned source${
      publication.tagline ? `, ${lowerFirst(publication.tagline)}` : ""
    }.`,
  ];
  if (post.topics.length > 0) {
    whyParts.push(
      `Filed under ${post.topics.map((topic) => topic.name).join(" and ")}.`,
    );
  }
  if (hasHn) {
    whyParts.push(
      `It has drawn ${post.hnPoints.toLocaleString("en-US")} points and ${post.hnComments.toLocaleString("en-US")} comments on Hacker News.`,
    );
  }
  const whyText = whyParts.join(" ");

  const lengthLabel = [
    readTime,
    post.wordCount ? `${post.wordCount.toLocaleString("en-US")} words` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mx-auto max-w-[1040px] px-4 pb-6 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pr-[352px] xl:pr-[432px] 3xl:pr-[472px]">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px]">
        <Link href="/" className="text-muted transition-colors hover:text-ink">
          Home
        </Link>
        <span className="text-faint" aria-hidden="true">
          /
        </span>
        <Link
          href={`/publications/${publication.slug}`}
          className="max-w-[220px] truncate text-muted transition-colors hover:text-ink sm:max-w-none"
        >
          {publication.name}
        </Link>
        <span className="text-faint" aria-hidden="true">
          /
        </span>
        <span className="font-medium text-ink-soft">Brief</span>
      </nav>

      <div className="mt-5">
        {/* Main column */}
        <div className="min-w-0">
          <article>
            <header>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[12px] text-muted">
                <Link
                  href={`/publications/${publication.slug}`}
                  className="inline-flex items-center gap-2 font-semibold text-ink transition-colors hover:text-ink"
                >
                  <PublicationMark
                    name={publication.name}
                    logoText={publication.logoText}
                    accent={publication.accent}
                    faviconUrl={publication.faviconUrl}
                    faviconFallbackUrl={publication.faviconFallbackUrl}
                    size="sm"
                  />
                  <span className="max-w-[220px] truncate">{publication.name}</span>
                </Link>
                <Link
                  href={`/companies/${publication.companySlug}`}
                  className="font-medium text-ink-soft transition-colors hover:text-ink"
                >
                  {publication.companyName}
                </Link>
                <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, "long")}</time>
                {readTime ? (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3 w-3" aria-hidden="true" />
                      {readTime}
                    </span>
                  </>
                ) : null}
              </div>

              <h1 className="mt-4 font-serif text-[36px] font-medium leading-[0.98] tracking-[-0.045em] text-ink sm:text-[52px] lg:text-[60px]">
                {post.title}
              </h1>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <FavoriteButton
                  key={`head-fav-${post.id}-${post.isFavorited}`}
                  postId={post.id}
                  initialFavorited={post.isFavorited}
                  isAuthenticated={isAuthenticated}
                  variant="pill"
                />
                <HnBadge
                  points={post.hnPoints}
                  comments={post.hnComments}
                  storyUrl={post.hnStoryUrl}
                  size="md"
                />
                {post.topics.slice(0, 2).map((topic) => (
                  <Link
                    key={topic.slug}
                    href={`/topics/${topic.slug}`}
                    className="inline-flex h-8 items-center rounded-md border border-line bg-card/70 px-3 text-[11.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:bg-paper-deep hover:text-ink"
                  >
                    {topic.name}
                  </Link>
                ))}
              </div>
            </header>

            {/* Hero */}
            <figure className="relative mt-7 overflow-hidden rounded-lg border border-line bg-night ">
              <div className="relative aspect-[16/9] w-full">
                {post.imageUrl ? (
                  <PostImage
                    imageUrl={post.imageUrl}
                    title={post.title}
                    accent={publication.accent}
                    topic={primaryTopic?.name}
                    eager
                    className="absolute inset-0 h-full w-full rounded-none"
                  />
                ) : (
                  <CoverArt
                    title={post.title}
                    accent={publication.accent}
                    topic={primaryTopic?.name}
                    className="absolute inset-0 h-full w-full"
                  />
                )}
              </div>
              <figcaption className="sr-only">
                Cover illustration for {post.title}
              </figcaption>
            </figure>

            {/* TechStack brief */}
            <section
              aria-labelledby="brief-heading"
              className="relative mt-7 overflow-hidden rounded-lg border border-line bg-card p-5 sm:p-7"
            >
              <div className="flex items-center gap-2.5">
                <Bookmark className="h-4 w-4 text-ink" aria-hidden="true" />
                <h2 id="brief-heading" className="eyebrow text-ink">
                  The TechStack brief
                </h2>
              </div>

              <p className="mt-4 text-[18px] leading-[1.6] text-ink-soft sm:text-[19.5px]">
                {post.excerpt}
              </p>

              <div className="mt-5 rounded-lg border border-line bg-paper/70 p-4 sm:p-5">
                <p className="eyebrow text-muted">Why it&apos;s here</p>
                <p className="mt-2 text-[13.5px] leading-[1.7] text-ink-soft">{whyText}</p>
                {post.topics.length > 0 ? (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {post.topics.map((topic) => (
                      <Link
                        key={topic.slug}
                        href={`/topics/${topic.slug}`}
                        className="inline-flex h-6 items-center rounded-md border border-line bg-card px-2.5 text-[10.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:bg-paper-deep hover:text-ink"
                      >
                        {topic.name}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <a
                  href={post.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses("primary", "lg")}
                >
                  Read the full story on {publication.name}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <FollowButton
                  key={`callout-follow-${publication.id}-${publication.isFollowing}`}
                  publicationId={publication.id}
                  initialFollowing={publication.isFollowing}
                  isAuthenticated={isAuthenticated}
                  size="lg"
                />
              </div>

              <p className="mt-4 text-[11.5px] leading-[1.6] text-faint">
                TechStack doesn&apos;t host full articles. Every brief links straight to the
                publisher&apos;s original.
              </p>
            </section>

            {/* Discussion */}
            <section aria-labelledby="discussion-heading" className="mt-9">
              <h2 id="discussion-heading" className="eyebrow text-muted">
                Discussion
              </h2>
{hasHn ? (
                <div className="mt-3 rounded-lg border border-line bg-card p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <HnBadge
                        points={post.hnPoints}
                        comments={post.hnComments}
                        storyUrl={post.hnStoryUrl}
                        size="md"
                      />
                      <p className="text-[13px] text-muted">
                        Points and comments are read from Hacker News.
                      </p>
                    </div>
                    {post.hnStoryUrl ? (
                      <a
                        href={post.hnStoryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClasses("secondary", "sm")}
                      >
                        Open the Hacker News thread
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>

                  <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-line pt-4">
                    <div>
                      <dt className="font-sans text-[10px] text-faint">
                        Points
                      </dt>
                      <dd className="mt-1 font-serif text-[26px] font-medium leading-none tracking-[-0.02em] text-ink">
                        {post.hnPoints.toLocaleString("en-US")}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-sans text-[10px] text-faint">
                        Comments
                      </dt>
                      <dd className="mt-1 font-serif text-[26px] font-medium leading-none tracking-[-0.02em] text-ink">
                        {post.hnComments.toLocaleString("en-US")}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-sans text-[10px] text-faint">
                        Submitted
                      </dt>
                      <dd className="mt-1.5 text-[13.5px] font-semibold text-ink">
                        {post.hnSubmittedAt ? formatDate(post.hnSubmittedAt, "long") : "Unknown"}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="mt-3 flex items-start gap-2.5 rounded-lg border border-line bg-card/60 px-4 py-3.5 text-[13px] leading-relaxed text-muted">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
                  No Hacker News thread matched yet. If one appears, its points and comments will
                  show up here.
                </p>
              )}
            </section>

            {/* In this brief */}
            <section aria-labelledby="meta-heading" className="mt-9">
              <h2 id="meta-heading" className="eyebrow text-muted">
                In this brief
              </h2>
              <div className="mt-3 rounded-lg border border-line bg-card p-5 sm:p-6">
                <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <dt className="font-sans text-[10px] text-faint">
                      Topics
                    </dt>
                    <dd className="mt-2 flex flex-wrap gap-1.5">
                      {post.topics.length > 0 ? (
                        post.topics.map((topic) => (
                          <Link
                            key={topic.slug}
                            href={`/topics/${topic.slug}`}
                            className="inline-flex h-7 items-center rounded-md border border-line bg-paper/60 px-3 text-[11.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:bg-paper-deep hover:text-ink"
                          >
                            {topic.name}
                          </Link>
                        ))
                      ) : (
                        <span className="text-[13.5px] text-muted">Uncategorized</span>
                      )}
                    </dd>
                  </div>

                  {post.author ? (
                    <div>
                      <dt className="font-sans text-[10px] text-faint">
                        Written by
                      </dt>
                      <dd className="mt-1.5 text-[13.5px] font-semibold text-ink">{post.author}</dd>
                    </div>
                  ) : null}

                  <div>
                    <dt className="font-sans text-[10px] text-faint">
                      Published
                    </dt>
                    <dd className="mt-1.5 text-[13.5px] font-semibold text-ink">
                      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, "long")}</time>
                    </dd>
                  </div>

                  {lengthLabel ? (
                    <div>
                      <dt className="font-sans text-[10px] text-faint">
                        Length
                      </dt>
                      <dd className="mt-1.5 text-[13.5px] font-semibold text-ink">{lengthLabel}</dd>
                    </div>
                  ) : null}

                  <div>
                    <dt className="font-sans text-[10px] text-faint">
                      Source
                    </dt>
                    <dd className="mt-1.5 text-[13.5px] font-semibold text-ink">
                      <a
                        href={post.canonicalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 decoration-ink/40 underline-offset-[3px] transition-colors hover:text-ink hover:underline"
                      >
                        {host}
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          </article>

          {related.length > 0 ? (
            <section aria-label="More like this" className="mt-10">
              <SectionHeading eyebrow="Keep reading" title="More like this" />
              <PostList posts={related} isAuthenticated={isAuthenticated} />
            </section>
          ) : null}

          {/* No mobile duplicate of the sidebar "original" card: the
              brief callout already carries Follow + read-original, and
              "In this brief" carries the source link. */}
        </div>

        {/* Sidebar */}
        <aside
          className="fixed bottom-3 right-3 top-3 z-30 hidden w-[340px] overflow-hidden lg:block xl:w-[420px] 3xl:w-[460px]"
          aria-label="Post sidebar"
        >
          <div className="rail-shell flex flex-col gap-3 p-4 xl:p-5">
            <SearchBox />
            {originalCard}
          </div>


            </aside>
      </div>
    </div>
  );
}

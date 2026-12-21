import type { Metadata } from "next";
import { SearchBox } from "@/components/layout/SearchBox";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Clock3,
  MessageCircle,
  Radio,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getFeed, getPublicationBySlug } from "@/lib/queries";
import { cn, formatCompactNumber, formatDate, readingTimeLabel } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";
import { PostImage } from "@/components/ui/PostImage";
import { FollowButton } from "@/components/FollowButton";
import { HnBadge } from "@/components/HnBadge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, PostList, SectionHeading } from "@/components/explore/PostList";

export const dynamic = "force-dynamic";

type PublicationPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PublicationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const publication = getPublicationBySlug(slug, null);
  if (!publication) return { title: "Publication not found" };
  return {
    title: publication.name,
    description: publication.tagline || publication.description,
  };
}

export default async function PublicationPage({ params }: PublicationPageProps) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const viewerId = user?.id ?? null;
  const isAuthenticated = Boolean(viewerId);

  const publication = getPublicationBySlug(slug, viewerId);
  if (!publication) notFound();

  const feed = getFeed(
    { sort: "latest", limit: 12, page: 1 },
    viewerId,
    { kind: "publication", slug },
  );
  const popular = getFeed(
    { sort: "popular", window: "all", limit: 3 },
    viewerId,
    { kind: "publication", slug },
  );

  const [featured, ...rest] = feed.posts;
  const readTime = featured ? readingTimeLabel(featured.readingMinutes) : null;

  const mostDiscussedCard = popular.posts.length > 0 ? (
                <section className="rounded-2xl border border-line bg-card p-4 xl:p-5">
                  <p className="eyebrow text-ink">Most discussed</p>
                  <h2 className="mt-1.5 font-serif text-[22px] font-medium leading-[1.1] tracking-[-0.028em] text-ink">
                    Talked about most
                  </h2>
                  <ol className="mt-4 space-y-0">
                    {popular.posts.map((post, index) => (
                      <li
                        key={post.id}
                        className={cn("border-t border-line py-2 first:border-t-0 first:pt-0 last:pb-0", index === 4 && "rail-hide-short")}
                      >
                        <div className="flex gap-3">
                          <span className="mt-0.5 font-sans text-[10.5px] tabular-nums text-faint">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <Link
                              href={`/posts/${post.slug}`}
                              className="font-serif text-[15px] font-medium leading-snug tracking-[-0.015em] text-ink decoration-ink/40 underline-offset-4 transition-colors hover:text-ink hover:underline"
                            >
                              {post.title}
                            </Link>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <HnBadge
                                points={post.hnPoints}
                                comments={post.hnComments}
                                storyUrl={post.hnStoryUrl}
                                size="xs"
                              />
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
  ) : null;

  const asideRest = (
    <>
              {publication.topTopics.length > 0 ? (
                <section className="rounded-2xl border border-line bg-card p-4 xl:p-5">
                  <p className="eyebrow text-muted">Topics in this feed</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {publication.topTopics.map((topic) => (
                      <Link
                        key={topic.slug}
                        href={`/topics/${topic.slug}`}
                        className="inline-flex h-7 items-center rounded-md border border-line bg-paper/60 px-3 text-[11.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:bg-paper-deep hover:text-ink"
                      >
                        {topic.name}
                      </Link>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="rail-hide-short rounded-2xl border border-line bg-paper-deep/60 p-4 xl:p-5">
                <div className="flex items-center gap-2 text-muted">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <p className="eyebrow">About this source</p>
                </div>
                <p className="mt-2.5 text-[13px] leading-[1.65] text-ink-soft">
                  {publication.name} is published by{" "}
                  <Link
                    href={`/companies/${publication.companySlug}`}
                    className="font-semibold text-ink underline decoration-ink/40 underline-offset-[3px] transition-colors hover:text-ink"
                  >
                    {publication.companyName}
                  </Link>
                  . TechStack only indexes its public feed and links every brief back to the
                  original.
                </p>
              </section>
    </>
  );

  const asideCards = (
    <>
              <SearchBox />
              {mostDiscussedCard}
              {asideRest}
    </>
  );

  return (
    <div className="mx-auto max-w-[1020px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:pr-[352px] xl:pr-[432px] 3xl:pr-[472px]">
      <Link
        href="/publications"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        All publications
      </Link>

      {/* Masthead */}
      <header className="relative mt-4 overflow-hidden rounded-2xl border border-line bg-card ">
        <div className="p-5 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-7">
            <PublicationMark
              name={publication.name}
              logoText={publication.logoText}
              accent={publication.accent}
              faviconUrl={publication.faviconUrl}
              faviconFallbackUrl={publication.faviconFallbackUrl}
              size="xl"
              className="h-20 w-28 sm:h-24 sm:w-36"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <p className="eyebrow text-ink">Publication</p>
                <Link
                  href={`/companies/${publication.companySlug}`}
                  className="text-[12.5px] font-semibold text-ink-soft transition-colors hover:text-ink"
                >
                  {publication.companyName}
                </Link>
              </div>

              <h1 className="mt-2 break-words font-serif text-[38px] font-medium leading-[0.96] tracking-[-0.04em] text-ink sm:text-[44px] lg:text-[48px]">
                {publication.name}
              </h1>

              {publication.tagline ? (
                <p className="mt-3 text-[16px] font-medium leading-snug text-ink-soft sm:text-[17px]">
                  {publication.tagline}
                </p>
              ) : null}

              {publication.description ? (
                <p className="mt-3 max-w-[62ch] text-[14.5px] leading-[1.7] text-muted">
                  {publication.description}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-2">
                <FollowButton
                  publicationId={publication.id}
                  initialFollowing={publication.isFollowing}
                  isAuthenticated={isAuthenticated}
                  size="lg"
                />
                <a
                  href={publication.homepageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses("secondary", "lg")}
                >
                  Visit original blog
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line pt-5 sm:grid-cols-4">
            <div>
              <dt className="font-sans text-[10px] text-faint">
                Posts indexed
              </dt>
              <dd className="mt-1 font-serif text-[24px] font-medium leading-none tracking-[-0.02em] text-ink">
                {publication.postCount}
              </dd>
            </div>
            <div>
              <dt className="font-sans text-[10px] text-faint">
                Followers
              </dt>
              <dd className="mt-1 font-serif text-[24px] font-medium leading-none tracking-[-0.02em] text-ink">
                {formatCompactNumber(publication.followerCount)}
              </dd>
            </div>
            <div>
              <dt className="font-sans text-[10px] text-faint">
                Latest post
              </dt>
              <dd className="mt-1.5 text-[14px] font-semibold text-ink">
                {publication.latestPostAt ? formatDate(publication.latestPostAt) : "No posts yet"}
              </dd>
            </div>
            <div>
              <dt className="font-sans text-[10px] text-faint">
                HN threads
              </dt>
              <dd className="mt-1.5 text-[14px] font-semibold text-ink">
                {popular.total > 0 ? `${popular.total} discussed` : "None yet"}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      {!featured ? (
        <div className="mt-10">
          <EmptyState
            icon={<Radio className="h-5 w-5" aria-hidden="true" />}
            title="No posts indexed yet"
            action={
              <a
                href={publication.homepageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses("secondary", "md")}
              >
                Visit {publication.name}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            }
          >
            We pull new entries from this publication continuously. Follow it and its first
            briefs will land in your feed as soon as they are indexed.
          </EmptyState>
        </div>
      ) : (
        <>
          {/* Latest brief feature */}
          <section aria-label="Latest brief" className="mt-8 sm:mt-10">
            <article className="group overflow-hidden rounded-2xl border border-line bg-card">
              <Link
                href={`/posts/${featured.slug}`}
                aria-label={featured.title}
                className="relative block aspect-[16/10] overflow-hidden bg-night sm:aspect-[21/9]"
              >
                <PostImage
                  imageUrl={featured.imageUrl}
                  title={featured.title}
                  accent={featured.publication.accent}
                  topic={featured.topics[0]?.name}
                  eager
                  className="absolute inset-0 h-full w-full rounded-none"
                />
                <span className="absolute left-4 top-4 inline-flex items-center rounded bg-night px-2 py-1 text-[11px] font-semibold text-cream">
                  Latest brief
                </span>
              </Link>

              <div className="flex min-w-0 flex-col p-5 sm:p-8">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted">
                  <time dateTime={featured.publishedAt}>{formatDate(featured.publishedAt, "long")}</time>
                  {readTime ? (
                    <>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3 w-3" aria-hidden="true" />
                        {readTime}
                      </span>
                    </>
                  ) : null}
                </div>

                <Link href={`/posts/${featured.slug}`} className="mt-3 block">
                  <h2 className="font-serif text-[27px] font-medium leading-[1.08] tracking-[-0.032em] text-ink decoration-ink/40 underline-offset-[6px] transition-colors group-hover:text-ink group-hover:underline sm:text-[33px]">
                    {featured.title}
                  </h2>
                </Link>

                <p className="mt-3 line-clamp-3 text-[14px] leading-[1.68] text-ink-soft">
                  {featured.excerpt}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {featured.topics.slice(0, 3).map((topic) => (
                    <Link
                      key={topic.slug}
                      href={`/topics/${topic.slug}`}
                      className="inline-flex h-6 items-center rounded-md border border-line bg-paper/60 px-2.5 text-[10.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:bg-paper-deep hover:text-ink"
                    >
                      {topic.name}
                    </Link>
                  ))}
                  <HnBadge
                    points={featured.hnPoints}
                    comments={featured.hnComments}
                    storyUrl={featured.hnStoryUrl}
                    size="xs"
                  />
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
                  <Link href={`/posts/${featured.slug}`} className={buttonClasses("dark", "md")}>
                    <BookOpen className="h-4 w-4 text-ink" aria-hidden="true" />
                    Read the brief
                  </Link>
                  <a
                    href={featured.canonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1 rounded-md px-3 text-[12.5px] font-semibold text-ink-soft transition-colors hover:bg-ink/[0.055] hover:text-ink"
                  >
                    Read on {featured.publication.companyName}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          </section>

          {/* Latest list + sidebar */}
          <div className="mt-10">
            <section aria-label={`Latest from ${publication.name}`}>
              {mostDiscussedCard ? <div className="mb-6 lg:hidden">{mostDiscussedCard}</div> : null}
              <SectionHeading
                eyebrow="Archive"
                title={`Latest from ${publication.name}`}
                action={
                  <span className="font-sans text-[10.5px] text-muted">
                    {publication.postCount} {publication.postCount === 1 ? "post" : "posts"}
                  </span>
                }
              />
              {rest.length > 0 ? (
                <>
                  <PostList posts={rest} isAuthenticated={isAuthenticated} />
                  {feed.total > feed.posts.length ? (
                    <div className="mt-5">
                      <Link
                        href={`/latest?publication=${publication.slug}`}
                        className={buttonClasses("secondary", "md")}
                      >
                        View all {feed.total} posts
                      </Link>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="rounded-2xl border border-line bg-card p-6">
                  <p className="text-[13.5px] leading-[1.7] text-muted">
                    That is the only brief indexed from {publication.name} so far. New entries are
                    pulled continuously. Check back soon, or read the original archive.
                  </p>
                  <a
                    href={publication.homepageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink transition-colors hover:text-ink"
                  >
                    Browse the original blog
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </section>

            <aside
              className="fixed bottom-3 right-3 top-3 z-30 hidden w-[340px] overflow-hidden lg:block xl:w-[420px] 3xl:w-[460px]"
              aria-label="Publication sidebar"
            >
              <div className="rail-shell flex flex-col gap-3 p-4 xl:p-5">{asideCards}</div>
            </aside>

            <div className="mt-8 flex flex-col gap-4 lg:hidden">{asideRest}</div>
          </div>
        </>
      )}
    </div>
  );
}

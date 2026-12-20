import type { Metadata } from "next";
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
import { formatCompactNumber, formatDate, readingTimeLabel } from "@/lib/format";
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

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <Link
        href="/publications"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        All publications
      </Link>

      {/* Masthead */}
      <header className="relative mt-4 overflow-hidden rounded-[28px] border border-line bg-card shadow-[0_1px_0_rgba(255,255,255,0.7)_inset]">
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: publication.accent }}
          aria-hidden="true"
        />
        <div className="p-5 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-7">
            <PublicationMark
              name={publication.name}
              logoText={publication.logoText}
              accent={publication.accent}
              faviconUrl={publication.faviconUrl}
              faviconFallbackUrl={publication.faviconFallbackUrl}
              size="xl"
              className="shadow-[0_18px_30px_-18px_rgba(27,26,23,0.5)]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <p className="eyebrow text-ember">Publication</p>
                <span className="text-faint" aria-hidden="true">
                  ·
                </span>
                <Link
                  href={`/companies/${publication.companySlug}`}
                  className="text-[12.5px] font-semibold text-ink-soft transition-colors hover:text-ember"
                >
                  {publication.companyName}
                </Link>
              </div>

              <h1 className="mt-2 font-serif text-[38px] font-medium leading-[0.96] tracking-[-0.04em] text-ink sm:text-[48px] lg:text-[56px]">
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
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                Posts indexed
              </dt>
              <dd className="mt-1 font-serif text-[24px] font-medium leading-none tracking-[-0.02em] text-ink">
                {publication.postCount}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                Followers
              </dt>
              <dd className="mt-1 font-serif text-[24px] font-medium leading-none tracking-[-0.02em] text-ink">
                {formatCompactNumber(publication.followerCount)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                Latest post
              </dt>
              <dd className="mt-1.5 text-[14px] font-semibold text-ink">
                {publication.latestPostAt ? formatDate(publication.latestPostAt) : "—"}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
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
            <article className="group grid overflow-hidden rounded-[28px] border border-line bg-card lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
              <Link
                href={`/posts/${featured.slug}`}
                aria-label={featured.title}
                className="relative block aspect-[16/10] overflow-hidden bg-night lg:aspect-auto lg:min-h-[360px]"
              >
                <PostImage
                  imageUrl={featured.imageUrl}
                  title={featured.title}
                  accent={featured.publication.accent}
                  topic={featured.topics[0]?.name}
                  className="absolute inset-0 h-full w-full rounded-none"
                />
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-cream/15 bg-night/65 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.15em] text-cream backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-ember" aria-hidden="true" />
                  Latest brief
                </span>
              </Link>

              <div className="flex min-w-0 flex-col p-5 sm:p-8">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted">
                  <time dateTime={featured.publishedAt}>{formatDate(featured.publishedAt, "long")}</time>
                  {readTime ? (
                    <>
                      <span className="text-faint" aria-hidden="true">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3 w-3" aria-hidden="true" />
                        {readTime}
                      </span>
                    </>
                  ) : null}
                </div>

                <Link href={`/posts/${featured.slug}`} className="mt-3 block">
                  <h2 className="font-serif text-[27px] font-medium leading-[1.08] tracking-[-0.032em] text-ink decoration-ember/50 underline-offset-[6px] transition-colors group-hover:text-ember-dark group-hover:underline sm:text-[33px]">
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
                      className="inline-flex h-6 items-center rounded-full border border-line bg-paper/60 px-2.5 text-[10.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:bg-white hover:text-ink"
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
                    <BookOpen className="h-4 w-4 text-ember" aria-hidden="true" />
                    Read the brief
                  </Link>
                  <a
                    href={featured.canonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-[12.5px] font-semibold text-ink-soft transition-colors hover:bg-ink/[0.055] hover:text-ink"
                  >
                    Read on {featured.publication.companyName}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          </section>

          {/* Latest list + sidebar */}
          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-10">
            <section aria-label={`Latest from ${publication.name}`}>
              <SectionHeading
                eyebrow="Archive"
                title={`Latest from ${publication.name}`}
                action={
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">
                    {publication.postCount} {publication.postCount === 1 ? "post" : "posts"}
                  </span>
                }
              />
              {rest.length > 0 ? (
                <PostList posts={rest} isAuthenticated={isAuthenticated} />
              ) : (
                <div className="rounded-[28px] border border-line bg-card p-6">
                  <p className="text-[13.5px] leading-[1.7] text-muted">
                    That is the only brief indexed from {publication.name} so far. New entries are
                    pulled continuously — check back soon, or read the original archive.
                  </p>
                  <a
                    href={publication.homepageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink transition-colors hover:text-ember"
                  >
                    Browse the original blog
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </section>

            <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
              {popular.posts.length > 0 ? (
                <section className="rounded-[24px] border border-line bg-card p-5">
                  <p className="eyebrow text-ember">Most discussed</p>
                  <h2 className="mt-1.5 font-serif text-[22px] font-medium leading-[1.1] tracking-[-0.028em] text-ink">
                    Talked about most
                  </h2>
                  <ol className="mt-4 space-y-0">
                    {popular.posts.map((post, index) => (
                      <li
                        key={post.id}
                        className="border-t border-line py-3.5 first:border-t-0 first:pt-0 last:pb-0"
                      >
                        <div className="flex gap-3">
                          <span className="mt-0.5 font-mono text-[10.5px] tabular-nums text-faint">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <Link
                              href={`/posts/${post.slug}`}
                              className="font-serif text-[16.5px] font-medium leading-[1.25] tracking-[-0.015em] text-ink decoration-ember/40 underline-offset-4 transition-colors hover:text-ember-dark hover:underline"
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
              ) : null}

              {publication.topTopics.length > 0 ? (
                <section className="rounded-[24px] border border-line bg-card p-5">
                  <p className="eyebrow text-muted">Topics in this feed</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {publication.topTopics.map((topic) => (
                      <Link
                        key={topic.slug}
                        href={`/topics/${topic.slug}`}
                        className="inline-flex h-7 items-center rounded-full border border-line bg-paper/60 px-3 text-[11.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:bg-white hover:text-ink"
                      >
                        {topic.name}
                      </Link>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="rounded-[24px] border border-line bg-paper-deep/60 p-5">
                <div className="flex items-center gap-2 text-muted">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <p className="eyebrow">About this source</p>
                </div>
                <p className="mt-2.5 text-[13px] leading-[1.65] text-ink-soft">
                  {publication.name} is published by{" "}
                  <Link
                    href={`/companies/${publication.companySlug}`}
                    className="font-semibold text-ink underline decoration-ember/50 underline-offset-[3px] transition-colors hover:text-ember"
                  >
                    {publication.companyName}
                  </Link>
                  . TechStack only indexes its public feed and links every brief back to the
                  original.
                </p>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

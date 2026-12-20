import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Globe, Inbox } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCompanyBySlug, getFeed } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import { PublicationMark } from "@/components/ui/PublicationMark";
import { FollowButton } from "@/components/FollowButton";
import { EmptyState, PostList, SectionHeading } from "@/components/explore/PostList";

export const dynamic = "force-dynamic";

type CompanyPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: CompanyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const company = getCompanyBySlug(slug, null);
  if (!company) return { title: "Company not found" };
  return {
    title: `${company.name} | Engineering publications`,
    description: company.description,
  };
}

function monogram(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0].toUpperCase() : "·";
}

export default async function CompanyPage({ params }: CompanyPageProps) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const viewerId = user?.id ?? null;
  const isAuthenticated = Boolean(viewerId);

  const company = getCompanyBySlug(slug, viewerId);
  if (!company) notFound();

  const feed = getFeed(
    { sort: "latest", limit: 12, page: 1 },
    viewerId,
    { kind: "company", slug },
  );

  const publicationCount = company.publications.length;

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <Link
        href="/publications"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        All publications
      </Link>

      <header className="relative mt-4 overflow-hidden rounded-2xl border border-line bg-card p-5 sm:p-8 lg:p-10">
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-7">
          <div
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-line bg-paper font-serif text-[42px] font-medium leading-none text-ink sm:h-24 sm:w-24 sm:text-[52px]"
            aria-hidden="true"
          >
            {monogram(company.name)}
          </div>

          <div className="min-w-0 flex-1">
            <p className="eyebrow text-ink">Company</p>
            <h1 className="mt-2 break-words font-serif text-[38px] font-medium leading-[0.96] tracking-[-0.04em] text-ink sm:text-[44px] lg:text-[48px]">
              {company.name}
            </h1>
            {company.description ? (
              <p className="mt-3 max-w-[64ch] text-[15.5px] leading-[1.7] text-ink-soft">
                {company.description}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
              {company.websiteUrl ? (
                <a
                  href={company.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink transition-colors hover:text-ink"
                >
                  <Globe className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  Visit {company.name} online
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </div>
        </div>

        <dl className="relative mt-7 grid max-w-md grid-cols-2 gap-x-4 border-t border-line pt-5">
          <div>
            <dt className="font-sans text-[10px] text-faint">
              Publications
            </dt>
            <dd className="mt-1 font-serif text-[26px] font-medium leading-none tracking-[-0.02em] text-ink">
              {publicationCount}
            </dd>
          </div>
          <div>
            <dt className="font-sans text-[10px] text-faint">
              Posts indexed
            </dt>
            <dd className="mt-1 font-serif text-[26px] font-medium leading-none tracking-[-0.02em] text-ink">
              {company.postCount}
            </dd>
          </div>
        </dl>
      </header>

      <section aria-label={`Publications from ${company.name}`} className="mt-10">
        <SectionHeading
          eyebrow="Publications"
          title={
            publicationCount === 1
              ? `The ${company.name} publication`
              : `Publications from ${company.name}`
          }
        />

        {publicationCount === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-card/60 p-6 text-[13.5px] leading-relaxed text-muted">
            No active publications are indexed for {company.name} yet.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {company.publications.map((publication) => (
              <article
                key={publication.id}
                className="group relative flex h-full flex-col rounded-2xl border border-line bg-card p-5 transition-colors duration-200 hover:border-ink/25 sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <PublicationMark
                    name={publication.name}
                    logoText={publication.logoText}
                    accent={publication.accent}
                    faviconUrl={publication.faviconUrl}
                    faviconFallbackUrl={publication.faviconFallbackUrl}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-serif text-[23px] font-medium leading-[1.1] tracking-[-0.028em] text-ink">
                      <Link
                        href={`/publications/${publication.slug}`}
                        className="decoration-ink/40 underline-offset-[5px] transition-colors group-hover:text-ink group-hover:underline"
                      >
                        {publication.name}
                      </Link>
                    </h3>
                    {publication.tagline ? (
                      <p className="mt-1 text-[13px] font-medium leading-snug text-ink-soft">
                        {publication.tagline}
                      </p>
                    ) : null}
                  </div>
                </div>

                {publication.description ? (
                  <p className="mt-4 line-clamp-2 text-[13.5px] leading-[1.62] text-muted">
                    {publication.description}
                  </p>
                ) : null}

                {(publication.topTopics ?? []).length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(publication.topTopics ?? []).map((topic) => (
                      <Link
                        key={topic.slug}
                        href={`/topics/${topic.slug}`}
                        className="inline-flex h-6 items-center rounded-md border border-line bg-paper/60 px-2.5 text-[10.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:bg-paper-deep hover:text-ink"
                      >
                        {topic.name}
                      </Link>
                    ))}
                  </div>
                ) : null}

                <div className="flex-1" aria-hidden="true" />

                <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4">
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-ink-soft">
                      {publication.postCount} {publication.postCount === 1 ? "post" : "posts"}
                      {publication.latestPostAt ? (
                        <span className="text-muted">
                          {" "}
                          · Updated {formatDate(publication.latestPostAt)}
                        </span>
                      ) : null}
                    </p>
                    <Link
                      href={`/publications/${publication.slug}`}
                      className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink transition-colors hover:text-ink"
                    >
                      View publication
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-200 "
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                  <FollowButton
                    publicationId={publication.id}
                    initialFollowing={publication.isFollowing}
                    isAuthenticated={isAuthenticated}
                    size="sm"
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-label={`Latest from ${company.name}`} className="mt-10">
        <SectionHeading
          eyebrow="Recent"
          title={`Latest from ${company.name}`}
          action={
            <span className="font-sans text-[10.5px] text-muted">
              {feed.total} {feed.total === 1 ? "brief" : "briefs"}
            </span>
          }
        />
        {feed.posts.length > 0 ? (
          <PostList posts={feed.posts} isAuthenticated={isAuthenticated} />
        ) : (
          <EmptyState
            icon={<Inbox className="h-5 w-5" aria-hidden="true" />}
            title="No posts indexed yet"
          >
            Nothing from {company.name} has been indexed so far. Follow its publications to see
            new briefs as soon as they are pulled in.
          </EmptyState>
        )}
      </section>
    </div>
  );
}

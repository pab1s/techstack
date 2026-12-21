import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX, TrendingUp } from "lucide-react";
import { getFeed, getPublications, getTopics } from "@/lib/queries";
import type { FeedSort, PopularWindow, User } from "@/lib/types";
import { cn } from "@/lib/format";
import { PostCard } from "@/components/PostCard";
import { buttonClasses } from "@/components/ui/button";
import { FeedFilters } from "./FeedFilters";
import { RightRail } from "./RightRail";
import { HomeHero } from "./HomeHero";
import { TopicChips } from "./TopicChips";
import {
  EmptyFavorites,
  EmptyFollowing,
  FollowSuggestions,
  SignInGate,
} from "./SignInGate";

export type FeedTab = "home" | "latest" | "popular" | "following" | "favorites";
export type SearchParamsMap = { [key: string]: string | string[] | undefined };

const PAGE_LIMIT = 12;

const TAB_PATH: Record<FeedTab, string> = {
  home: "/",
  latest: "/latest",
  popular: "/popular",
  following: "/following",
  favorites: "/favorites",
};

const HEADINGS: Record<Exclude<FeedTab, "home">, { eyebrow: string; title: string; description: string }> = {
  latest: {
    eyebrow: "The Wire",
    title: "Fresh from the engineering blogs.",
    description:
      "New posts from the teams doing the work, in the order they were published. No filler, no recycled press releases.",
  },
  popular: {
    eyebrow: "Most Discussed",
    title: "What engineers are talking about.",
    description:
      "Ranked by real Hacker News discussion: points plus twice the comments. No mystery score, no pay-to-rank.",
  },
  following: {
    eyebrow: "Your Publications",
    title: "From the teams you follow.",
    description:
      "Everything new from the publications in your library, gathered in one quiet place.",
  },
  favorites: {
    eyebrow: "Saved For Later",
    title: "Your reading list, kept close.",
    description:
      "The briefs you bookmarked, ready when you have a quiet ten minutes. Private to you, synced across devices.",
  },
};

const WINDOW_LABEL: Record<PopularWindow, string> = {
  today: "today",
  week: "this week",
  month: "this month",
  year: "this year",
  all: "all time",
};

const VALID_WINDOWS: PopularWindow[] = ["today", "week", "month", "year", "all"];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parsePage(value: string | string[] | undefined): number {
  const raw = Number.parseInt(first(value) ?? "", 10);
  if (!Number.isFinite(raw) || raw < 1) return 1;
  return Math.min(raw, 10000);
}

function buildPageHref(
  basePath: string,
  searchParams: SearchParamsMap,
  page: number,
  overrides: Record<string, string | undefined> = {},
): string {
  const params = new URLSearchParams();
  const keys = ["topic", "publication", "window", "q"] as const;
  for (const key of keys) {
    const value = key in overrides ? overrides[key] : first(searchParams[key]);
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

function EmptyFiltered({ clearHref }: { clearHref: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-line-strong bg-card/55 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-paper-deep text-muted">
        <SearchX className="h-5 w-5" />
      </span>
      <h3 className="mt-4 font-serif text-[27px] font-medium leading-tight tracking-[-0.03em] text-ink">
        No stories match this mix.
      </h3>
      <p className="mt-2 max-w-[420px] text-[13.5px] leading-relaxed text-ink-soft">
        Try a different topic or publication, or clear the filters to see the whole reading room.
      </p>
      <Link href={clearHref} className={buttonClasses("secondary", "sm", "mt-5")}>
        Clear filters
      </Link>
    </div>
  );
}

export function FeedPage({
  tab,
  searchParams,
  user,
}: {
  tab: FeedTab;
  searchParams: SearchParamsMap;
  user: User | null;
}) {
  const viewerId = user?.id ?? null;
  const isAuthenticated = Boolean(user);
  const pathname = TAB_PATH[tab];

  const topics = getTopics().filter((topic) => topic.postCount > 0);
  const allPublications = getPublications(viewerId);
  const publicationOptions = allPublications.map((publication) => ({
    slug: publication.slug,
    name: publication.name,
    companyName: publication.companyName,
    logoText: publication.logoText,
    accent: publication.accent,
    faviconUrl: publication.faviconUrl,
    faviconFallbackUrl: publication.faviconFallbackUrl,
  }));

  const rawTopic = first(searchParams.topic);
  const rawPublication = first(searchParams.publication);
  const activeTopic = rawTopic && topics.some((topic) => topic.slug === rawTopic) ? rawTopic : undefined;
  const activePublication =
    rawPublication && allPublications.some((publication) => publication.slug === rawPublication)
      ? rawPublication
      : undefined;

  const rawWindow = first(searchParams.window);
  const activeWindow: PopularWindow =
    tab === "popular" && rawWindow && VALID_WINDOWS.includes(rawWindow as PopularWindow)
      ? (rawWindow as PopularWindow)
      : "month";

  const page = parsePage(searchParams.page);
  const hasFilters = Boolean(activeTopic || activePublication);
  const requiresAuth = tab === "following" || tab === "favorites";
  const gate = requiresAuth && !user;

  let sort: FeedSort = "latest";
  if (tab === "home") sort = user ? "foryou" : "latest";
  else sort = tab;

  const result = gate
    ? { posts: [], total: 0, page, hasMore: false }
    : getFeed(
        {
          sort,
          topic: activeTopic,
          publication: activePublication,
          window: tab === "popular" ? activeWindow : undefined,
          page,
          limit: PAGE_LIMIT,
        },
        viewerId,
      );

  const { posts, total, hasMore } = result;
  const start = total === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const end = Math.min(total, (page - 1) * PAGE_LIMIT + posts.length);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  const suggestionPubs = user
    ? [...allPublications.filter((publication) => !publication.isFollowing)].slice(0, 3)
    : [];

  const summaryCaption =
    sort === "popular"
      ? "Ranked by Hacker News points + 2× comments"
      : sort === "following"
        ? "From publications you follow"
        : sort === "favorites"
          ? "Most recently saved first"
          : sort === "foryou"
            ? "Tuned to your follows and favorites"
            : "Newest first";

  const clearHref = pathname;
  const showAuthGate = !gate && requiresAuth && total === 0 && !hasFilters;

  return (
    <div className="w-full px-4 pb-4 pt-4 sm:px-6 sm:pt-5 lg:px-8 lg:pt-5 lg:pr-[352px] xl:pr-[432px] 3xl:pr-[472px]">
      <div>
        <div className="@container mx-auto w-full max-w-[690px]">
          <TopicChips topics={topics} />

          <div className="mt-5">

      {tab === "home" ? (
        activeTopic ? null : <HomeHero viewerId={viewerId} />
      ) : (
        <header className="border-b border-line pb-4 sm:pb-6">
          <p className="eyebrow flex items-center gap-2 text-ink">
            {HEADINGS[tab].eyebrow}
          </p>
          <div className="mt-2.5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <h1 className="max-w-[720px] font-serif text-[28px] font-medium leading-[1.02] tracking-[-0.04em] text-ink sm:text-[46px]">
              {HEADINGS[tab].title}
            </h1>
            <p className="hidden max-w-[460px] text-[13.5px] leading-[1.65] text-ink-soft sm:block lg:pb-1 lg:text-right">
              {HEADINGS[tab].description}
            </p>
          </div>
        </header>
      )}


          {activeTopic ? (
            <nav aria-label="Category sort" className="mb-5 flex border-b border-line">
              {[
                { label: "Top", href: `/popular?topic=${activeTopic}${activePublication ? `&publication=${activePublication}` : ""}`, isActive: tab === "popular" },
                { label: "Recent", href: `/latest?topic=${activeTopic}${activePublication ? `&publication=${activePublication}` : ""}`, isActive: tab !== "popular" },
              ].map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={item.isActive ? "true" : undefined}
                  className={`relative flex-1 py-3 text-center text-[14px] font-semibold transition-colors ${
                    item.isActive ? "text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                  {item.isActive ? (
                    <span className="absolute inset-x-0 -bottom-px h-[2px] bg-ink" aria-hidden="true" />
                  ) : null}
                </Link>
              ))}
            </nav>
          ) : null}

          {gate ? (
            <div className="mt-6">
              <SignInGate kind={tab === "following" ? "following" : "favorites"} />
            </div>
          ) : (
            <>
              <div className="mb-3 mt-3">
                <FeedFilters
                  publications={publicationOptions}
                  activePublication={activePublication}
                  activeWindow={tab === "popular" ? activeWindow : undefined}
                  showWindow={tab === "popular"}
                >
                  {total > 0 ? (
                    <span>
                      Showing{" "}
                      <span className="font-semibold text-ink-soft">
                        {start}–{end}
                      </span>{" "}
                      of <span className="font-semibold text-ink-soft">{total}</span>{" "}
                      {sort === "favorites" ? "saved posts" : "posts"}
                      <span className="hidden lg:inline"> · {summaryCaption}</span>
                    </span>
                  ) : undefined}
                </FeedFilters>
              </div>

              {posts.length > 0 ? (
                <div className="border-t border-line">
                  {posts.map((post, index) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      isAuthenticated={isAuthenticated}
                      showDivider={index < posts.length - 1}
                    />
                  ))}
                </div>
              ) : showAuthGate && tab === "following" ? (
                <div className="space-y-5">
                  <EmptyFollowing />
                  <FollowSuggestions publications={suggestionPubs} isAuthenticated={isAuthenticated} />
                </div>
              ) : showAuthGate && tab === "favorites" ? (
                <EmptyFavorites />
              ) : tab === "popular" && !hasFilters ? (
                <div className="flex flex-col items-center rounded-lg border border-dashed border-line-strong bg-card/55 px-6 py-14 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-paper text-ink-soft">
                    <TrendingUp className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-serif text-[28px] font-medium leading-tight tracking-[-0.03em] text-ink">
                    The chart is quiet {WINDOW_LABEL[activeWindow]}.
                  </h3>
                  <p className="mt-2 max-w-[430px] text-[13.5px] leading-relaxed text-ink-soft">
                    Nobody has stirred up a Hacker News thread on these posts yet. Widen the window
                    to see the conversations that did happen.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                    <Link
                      href={buildPageHref(pathname, {}, 1, { window: "all" })}
                      className={buttonClasses("primary", "sm")}
                    >
                      View all time
                    </Link>
                    <Link href="/latest" className={buttonClasses("secondary", "sm")}>
                      Read the latest
                    </Link>
                  </div>
                </div>
              ) : (
                <EmptyFiltered clearHref={clearHref} />
              )}

              {posts.length > 0 && (page > 1 || hasMore) ? (
                <nav
                  aria-label="Pagination"
                  className="mt-5 flex items-center justify-between gap-3"
                >
                  {page > 1 ? (
                    <Link
                      href={buildPageHref(pathname, searchParams, page - 1)}
                      className={buttonClasses("secondary", "sm", "h-11 lg:h-9")}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </Link>
                  ) : (
                    <span
                      className={cn(buttonClasses("secondary", "sm", "h-11 pointer-events-none opacity-40 lg:h-9"))}
                      aria-disabled="true"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </span>
                  )}
                  <span className="font-sans text-[10px] text-muted">
                    Page {page} of {totalPages}
                  </span>
                  {hasMore ? (
                    <Link
                      href={buildPageHref(pathname, searchParams, page + 1)}
                      className={buttonClasses("secondary", "sm", "h-11 lg:h-9")}
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <span
                      className={cn(buttonClasses("secondary", "sm", "h-11 pointer-events-none opacity-40 lg:h-9"))}
                      aria-disabled="true"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  )}
                </nav>
              ) : null}
            </>
          )}
          </div>
        </div>

        <aside
          className="fixed bottom-3 right-3 top-3 z-30 hidden w-[340px] overflow-hidden lg:block xl:w-[420px] 3xl:w-[460px]"
          aria-label="Discover more"
        >
          <RightRail
            viewerId={viewerId}
            activeTopicSlug={activeTopic ?? null}
            activeTopicName={topics.find((topic) => topic.slug === activeTopic)?.name ?? null}
          />
        </aside>
      </div>
    </div>
  );
}

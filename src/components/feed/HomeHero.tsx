import Link from "next/link";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { getFeaturedPost, getSiteStats } from "@/lib/queries";
import { buttonClasses } from "@/components/ui/button";
import { FeaturedPostCard } from "@/components/FeaturedPostCard";

export function HomeHero({ viewerId }: { viewerId: number | null }) {
  const featured = getFeaturedPost(viewerId);
  const stats = getSiteStats();
  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date());

  return (
    <section
      className="relative isolate overflow-hidden rounded-[30px] border border-line shadow-[0_30px_60px_-48px_rgba(27,26,23,0.5)]"
      style={{
        background:
          "radial-gradient(85% 110% at 0% 0%, rgba(217,88,43,0.13) 0%, transparent 54%), radial-gradient(70% 100% at 100% 100%, rgba(47,107,92,0.10) 0%, transparent 58%), #f0eadf",
      }}
    >
      {/* subtle editorial background details */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(27,26,23,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(27,26,23,0.07) 1px, transparent 1px)",
          backgroundSize: "42px 42px",
          maskImage: "linear-gradient(to right, black, transparent 46%)",
          WebkitMaskImage: "linear-gradient(to right, black, transparent 46%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-24 top-1/2 hidden h-[340px] w-[340px] -translate-y-1/2 rounded-full border border-ink/[0.06] lg:block"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-10 top-1/2 hidden h-[470px] w-[470px] -translate-y-1/2 rounded-full border border-ink/[0.045] lg:block"
        aria-hidden="true"
      />

      <div className="relative grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-7 lg:p-9 xl:gap-10 xl:p-11">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-soft">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember opacity-40" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-ember" />
            </span>
            The Daily Stack
            <span className="text-faint">/</span>
            <span className="text-muted">{today}</span>
          </p>

          <h1 className="mt-4 font-serif text-[40px] font-medium leading-[0.98] tracking-[-0.045em] text-ink sm:text-[52px] lg:text-[48px] xl:text-[61px]">
            The best writing from the teams{" "}
            <em className="relative whitespace-nowrap font-medium italic text-ember-dark">
              building the internet.
              <svg
                className="absolute -bottom-1.5 left-0 h-2.5 w-full text-ember/55 sm:-bottom-2"
                viewBox="0 0 300 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M2 8.5C56 3.5 128 2.5 298 6.5"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </em>
          </h1>

          <p className="mt-5 max-w-[510px] text-[14px] leading-[1.68] text-ink-soft sm:text-[15.5px]">
            Uber, Netflix, Meta, DoorDash, Airbnb, Google, Spotify and the rest — collected in one
            calm reading room, ranked by real engineering discussion, and always linked to the
            source.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Link href="/popular?window=month" className={buttonClasses("dark", "md", "h-11 px-5")}>
              <Sparkles className="h-3.5 w-3.5 text-ember" />
              Explore what&apos;s popular
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/publications" className={buttonClasses("secondary", "md", "h-11 bg-card/70 px-5")}>
              Browse publications
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <dl className="mt-7 grid max-w-[430px] grid-cols-3 gap-4 border-t border-ink/10 pt-4">
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-[0.15em] text-muted">
                Publications
              </dt>
              <dd className="mt-1 font-serif text-[25px] font-medium leading-none tracking-[-0.03em] text-ink">
                {stats.publications}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-[0.15em] text-muted">
                Briefs indexed
              </dt>
              <dd className="mt-1 font-serif text-[25px] font-medium leading-none tracking-[-0.03em] text-ink">
                {stats.posts.toLocaleString("en-US")}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] uppercase tracking-[0.15em] text-muted">
                Discussed on HN
              </dt>
              <dd className="mt-1 font-serif text-[25px] font-medium leading-none tracking-[-0.03em] text-ink">
                {stats.discussedPosts.toLocaleString("en-US")}
              </dd>
            </div>
          </dl>

          {featured ? (
            <Link
              href={`/posts/${featured.slug}`}
              className="group mt-5 flex items-center gap-3 rounded-2xl border border-ink/10 bg-card/75 p-2.5 pr-3.5 transition-colors hover:border-ink/20 hover:bg-card lg:hidden"
            >
              <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-xl bg-ink font-mono text-[8px] uppercase tracking-[0.13em] text-ember">
                Pick
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted">
                  Today&apos;s pick · {featured.publication.name}
                </span>
                <span className="mt-0.5 block truncate font-serif text-[15.5px] font-medium tracking-[-0.015em] text-ink">
                  {featured.title}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-ember transition-transform group-hover:translate-x-0.5" />
            </Link>
          ) : null}
        </div>

        <div className="hidden min-w-0 lg:block lg:justify-self-end">
          {featured ? (
            <div className="relative mx-auto w-full max-w-[560px] lg:max-w-none">
              <div
                className="absolute -inset-2 -z-10 hidden rotate-[1.2deg] rounded-[32px] border border-ink/10 bg-card/55 xl:block"
                aria-hidden="true"
              />
              <FeaturedPostCard post={featured} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

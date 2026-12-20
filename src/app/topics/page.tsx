import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Compass } from "lucide-react";
import { getTopics } from "@/lib/queries";
import { TopicIcon } from "@/components/ui/TopicIcon";
import { buttonClasses } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Topics",
  description:
    "Browse TechStack by subject — AI, systems, data, security, frontend, mobile, backend, culture, and product design.",
};

export default async function TopicsPage() {
  const topics = getTopics();
  const totalPosts = topics.reduce((sum, topic) => sum + topic.postCount, 0);
  const busiest = [...topics].sort((a, b) => b.postCount - a.postCount)[0];

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
      <header className="animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-[3px] w-9 rounded-full bg-ember" aria-hidden="true" />
          <p className="eyebrow text-ember">Read by Subject</p>
        </div>
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-end lg:gap-12">
          <h1 className="max-w-[14ch] font-serif text-[38px] font-medium leading-[0.98] tracking-[-0.04em] text-ink sm:text-[52px] lg:text-[60px]">
            Pick a thread. Pull on it.
          </h1>
          <p className="max-w-[46ch] text-[15px] leading-[1.7] text-ink-soft lg:pb-1.5">
            Every brief is filed under one or more subjects — from distributed systems to design
            craft. Choose a thread to see the latest writing and the most discussed pieces in it.
          </p>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">
          <span>
            <span className="text-ink">{topics.length}</span> subjects
          </span>
          <span className="text-faint" aria-hidden="true">
            /
          </span>
          <span>
            <span className="text-ink">{totalPosts.toLocaleString("en-US")}</span> topic placements
          </span>
          {busiest ? (
            <>
              <span className="text-faint" aria-hidden="true">
                /
              </span>
              <span>
                Busiest: <span className="text-ink">{busiest.name}</span>
              </span>
            </>
          ) : null}
        </div>
      </header>

      <section aria-label="All topics" className="mt-8 sm:mt-10">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {topics.map((topic, index) => (
            <Link
              key={topic.id}
              href={`/topics/${topic.slug}`}
              className="group relative flex h-full flex-col rounded-[24px] border border-line bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[0_26px_48px_-34px_rgba(27,26,23,0.45)]"
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-[16px] border"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${topic.accent} 12%, #fbf9f4)`,
                    borderColor: `color-mix(in srgb, ${topic.accent} 24%, #e2dbce)`,
                    color: topic.accent,
                  }}
                >
                  <TopicIcon icon={topic.icon} className="h-[22px] w-[22px]" strokeWidth={1.8} />
                </span>
                <span className="font-mono text-[10.5px] tabular-nums tracking-[0.12em] text-faint">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <h2 className="mt-5 font-serif text-[26px] font-medium leading-[1.05] tracking-[-0.03em] text-ink transition-colors group-hover:text-ember-dark">
                {topic.name}
              </h2>
              <p className="mt-2.5 line-clamp-3 text-[13.5px] leading-[1.65] text-muted">
                {topic.description}
              </p>

              <div className="flex-1" aria-hidden="true" />

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
                <span className="inline-flex items-center gap-2.5">
                  <span
                    className="h-[3px] w-7 rounded-full transition-all duration-300 group-hover:w-11"
                    style={{ backgroundColor: topic.accent }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
                    {topic.postCount} {topic.postCount === 1 ? "post" : "posts"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink">
                  Explore
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section
        aria-label="How topics work"
        className="relative mt-10 overflow-hidden rounded-[28px] bg-night px-6 py-7 text-cream sm:px-8 sm:py-9"
      >
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-ember/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-[56ch]">
            <div className="flex items-center gap-2.5">
              <Compass className="h-3.5 w-3.5 text-ember" aria-hidden="true" />
              <p className="eyebrow text-cream/60">How topics work</p>
            </div>
            <h2 className="mt-3 font-serif text-[26px] font-medium leading-[1.1] tracking-[-0.03em] text-cream sm:text-[32px]">
              One brief can live in more than one thread.
            </h2>
            <p className="mt-3 text-[14px] leading-[1.7] text-cream/70">
              Briefs are read and classified as they are indexed, so a post about database
              reliability can sit in both Systems and Data. Follow a topic, or open one to switch
              between the latest writing and the most discussed pieces.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/publications" className={buttonClasses("secondary", "md")}>
              Browse publications
            </Link>
            <Link
              href="/latest"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-cream/20 px-4 text-[13.5px] font-semibold text-cream transition-colors hover:border-cream/40 hover:bg-cream/10"
            >
              See what&apos;s new
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

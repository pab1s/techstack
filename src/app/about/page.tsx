import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Flame,
  Library,
  Rss,
  ShieldCheck,
} from "lucide-react";
import { getSiteStats } from "@/lib/queries";
import { formatCompactNumber } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";
import { SuggestionForm } from "@/components/explore/SuggestionForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "How TechStack works",
  description:
    "TechStack is a calmer front page for engineering writing: a discovery layer that links to publisher-owned originals and ranks by real Hacker News discussion.",
};

const SECTIONS = [
  { id: "what", number: "01", label: "What TechStack is" },
  { id: "ranking", number: "02", label: "How ranking works" },
  { id: "sources", number: "03", label: "How sources are chosen" },
  { id: "privacy", number: "04", label: "Privacy & independence" },
  { id: "suggest", number: "05", label: "Suggest a publication" },
];

export default async function AboutPage() {
  const stats = getSiteStats();

  const band = [
    {
      label: "Publications",
      value: formatCompactNumber(stats.publications),
      hint: "publisher-owned sources",
    },
    {
      label: "Companies",
      value: formatCompactNumber(stats.companies),
      hint: "engineering organizations",
    },
    {
      label: "Posts indexed",
      value: formatCompactNumber(stats.posts),
      hint: "briefs in the catalog",
    },
    {
      label: "Discussed on HN",
      value: formatCompactNumber(stats.discussedPosts),
      hint: "briefs with a real thread",
    },
  ];

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
      {/* Hero */}
      <header className="animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-[3px] w-9 rounded-full bg-ember" aria-hidden="true" />
          <p className="eyebrow text-ember">About TechStack</p>
        </div>
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-end lg:gap-12">
          <h1 className="max-w-[14ch] font-serif text-[40px] font-medium leading-[0.96] tracking-[-0.045em] text-ink sm:text-[54px] lg:text-[64px]">
            A calmer front page for engineering writing.
          </h1>
          <p className="max-w-[44ch] text-[15.5px] leading-[1.72] text-ink-soft lg:pb-1.5">
            TechStack gathers technical writing from publisher-owned engineering blogs and
            research labs, then presents it as short, honest briefs. No hot takes, no invented
            metrics, no walls of republished text — just a clear path to the original.
          </p>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[28px] border border-line bg-line lg:grid-cols-4">
          {band.map((item) => (
            <div key={item.label} className="bg-card p-5 sm:p-6">
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                {item.label}
              </dt>
              <dd className="mt-2 font-serif text-[32px] font-medium leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-[38px]">
                {item.value}
              </dd>
              <p className="mt-2 text-[12px] leading-snug text-muted">{item.hint}</p>
            </div>
          ))}
        </dl>
      </header>

      {/* Explainer body */}
      <div className="mt-12 grid gap-10 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-14">
        <nav
          aria-label="On this page"
          className="hidden lg:sticky lg:top-24 lg:block lg:self-start"
        >
          <p className="eyebrow text-muted">On this page</p>
          <ul className="mt-3 space-y-0.5 border-l border-line">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="-ml-px flex items-baseline gap-2.5 border-l-2 border-transparent py-2 pl-3.5 text-[13px] font-medium text-ink-soft transition-colors hover:border-ember hover:text-ink"
                >
                  <span className="font-mono text-[10px] text-faint">{section.number}</span>
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 max-w-[720px] space-y-14">
          {/* 01 What */}
          <section id="what" className="scroll-mt-24">
            <p className="eyebrow text-ember">01 — What it is</p>
            <h2 className="mt-2 font-serif text-[30px] font-medium leading-[1.05] tracking-[-0.032em] text-ink sm:text-[36px]">
              What TechStack is
            </h2>
            <div className="mt-4 space-y-4 text-[15px] leading-[1.8] text-ink-soft">
              <p>
                TechStack is a discovery layer for engineering writing. We index posts published
                by technology companies, research labs, and product teams, then present each one
                as a short, factual brief that points you to the publisher&apos;s original
                article.
              </p>
              <p>
                We never host full articles and we don&apos;t rewrite them. Every brief carries
                the headline, the publisher&apos;s own summary, verified metadata, and a link
                straight to the source. Publisher images are hotlinked with no-referrer
                requests; the words belong to their authors.
              </p>
              <p>
                TechStack is independent and not affiliated with any of the companies in the
                directory or with Hacker News. Publication names and marks are used only to
                identify the source of a link.
              </p>
            </div>
          </section>

          {/* 02 Ranking */}
          <section id="ranking" className="scroll-mt-24">
            <p className="eyebrow text-ember">02 — Ranking</p>
            <h2 className="mt-2 font-serif text-[30px] font-medium leading-[1.05] tracking-[-0.032em] text-ink sm:text-[36px]">
              How ranking works
            </h2>
            <div className="mt-4 space-y-4 text-[15px] leading-[1.8] text-ink-soft">
              <p>
                <span className="font-semibold text-ink">Latest</span> is strictly
                chronological: the newest indexed briefs from the sources you are looking at,
                with no weighting and no boosts.
              </p>
              <p>
                <span className="font-semibold text-ink">Popular</span> is built entirely from
                real Hacker News discussion attached to the article. We don&apos;t measure, store,
                or estimate pageviews — there are no fabricated view counts anywhere on the site.
              </p>
            </div>

            <div className="relative mt-5 overflow-hidden rounded-[24px] bg-night p-6 text-cream sm:p-7">
              <div
                className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-ember/25 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative">
                <div className="flex items-center gap-2">
                  <Flame className="h-3.5 w-3.5 text-ember" aria-hidden="true" />
                  <p className="eyebrow text-cream/60">The popularity score</p>
                </div>
                <p className="mt-3 font-serif text-[26px] font-medium leading-[1.1] tracking-[-0.025em] text-cream sm:text-[32px]">
                  score = points + 2 × comments
                </p>
                <p className="mt-3 max-w-[52ch] text-[13px] leading-[1.7] text-cream/70">
                  A point of interest counts once; a comment — the effort of joining the thread —
                  counts twice. Every brief shows the same transparent arithmetic, and time
                  windows (Today, This week, This month, This year, All time) are measured
                  against the publish date.
                </p>
              </div>
            </div>
          </section>

          {/* 03 Sources */}
          <section id="sources" className="scroll-mt-24">
            <p className="eyebrow text-ember">03 — Sources</p>
            <h2 className="mt-2 font-serif text-[30px] font-medium leading-[1.05] tracking-[-0.032em] text-ink sm:text-[36px]">
              How sources are chosen
            </h2>
            <div className="mt-4 space-y-4 text-[15px] leading-[1.8] text-ink-soft">
              <p>
                The catalog includes only primary, publisher-owned sources: company engineering
                blogs, research lab publications, and the technical blogs of product teams.
                Aggregators, repost farms, and syndicated copies are left out.
              </p>
              <p>
                Most feeds come in over RSS or Atom. A handful of sites that don&apos;t publish a
                complete feed have small custom adapters. New entries are pulled
                continuously, deduplicated against canonical URLs, and filed under subjects as
                they arrive.
              </p>
              <p>
                The directory grows deliberately, one publisher at a time. You can browse every
                source — and see who publishes it — in the directory.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link href="/publications" className={buttonClasses("secondary", "md")}>
                <Library className="h-4 w-4 text-ember" aria-hidden="true" />
                Browse the directory
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <span className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-card/60 px-4 text-[12.5px] font-medium text-muted">
                <Rss className="h-3.5 w-3.5 text-ember" aria-hidden="true" />
                RSS, Atom, and a few custom adapters
              </span>
            </div>
          </section>

          {/* 04 Privacy */}
          <section id="privacy" className="scroll-mt-24">
            <p className="eyebrow text-ember">04 — Privacy &amp; independence</p>
            <h2 className="mt-2 font-serif text-[30px] font-medium leading-[1.05] tracking-[-0.032em] text-ink sm:text-[36px]">
              Privacy and independence
            </h2>
            <div className="mt-4 space-y-4 text-[15px] leading-[1.8] text-ink-soft">
              <p>
                TechStack asks for as little as possible and keeps it that way. There are no ad
                trackers, no third-party analytics scripts, and no data sales.
              </p>
              <ul className="space-y-2.5 pl-0">
                {[
                  "One cookie, used only to keep you signed in to your account.",
                  "Favorites and follows live in the site's own database and belong to the account that saved them.",
                  "Nothing in the feed is sponsored, and no source can pay for placement.",
                ].map((item) => (
                  <li key={item} className="flex gap-3">
                    <ShieldCheck
                      className="mt-[5px] h-4 w-4 shrink-0 text-ember"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 05 Suggest */}
          <section id="suggest" className="scroll-mt-24">
            <p className="eyebrow text-ember">05 — Suggest a publication</p>
            <h2 className="mt-2 font-serif text-[30px] font-medium leading-[1.05] tracking-[-0.032em] text-ink sm:text-[36px]">
              Suggest a publication
            </h2>
            <p className="mt-4 max-w-[60ch] text-[15px] leading-[1.8] text-ink-soft">
              Know a publisher-owned engineering blog or research lab that belongs in the
              directory? Send it in. Suggestions are reviewed by hand; we only add primary,
              publisher-owned sources.
            </p>
            <div className="mt-5">
              <SuggestionForm />
            </div>
            <p className="mt-4 text-[12.5px] text-muted">
              Prefer email? Write to{" "}
              <a
                href="mailto:hello@techstack.dev?subject=Suggest%20a%20publication"
                className="link-underline font-semibold text-ink transition-colors hover:text-ember"
              >
                hello@techstack.dev
              </a>{" "}
              with the publication name and URL.
            </p>
          </section>
        </div>
      </div>

      {/* Closing links */}
      <section aria-label="Explore TechStack" className="mt-14 grid gap-4 border-t border-line pt-8 md:grid-cols-2">
        <Link
          href="/publications"
          className="group relative flex flex-col overflow-hidden rounded-[24px] border border-line bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[0_26px_48px_-34px_rgba(27,26,23,0.45)]"
        >
          <div className="flex items-center gap-2">
            <Library className="h-3.5 w-3.5 text-ember" aria-hidden="true" />
            <p className="eyebrow text-muted">The directory</p>
          </div>
          <h2 className="mt-2.5 font-serif text-[24px] font-medium leading-[1.1] tracking-[-0.028em] text-ink">
            Publications worth your attention
          </h2>
          <p className="mt-2 max-w-[44ch] text-[13.5px] leading-[1.65] text-muted">
            Searchable by company and subject — follow the sources you care about.
          </p>
          <span className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink transition-colors group-hover:text-ember">
            Open the directory
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href="/topics"
          className="group relative flex flex-col overflow-hidden rounded-[24px] border border-line bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[0_26px_48px_-34px_rgba(27,26,23,0.45)]"
        >
          <div className="flex items-center gap-2">
            <Compass className="h-3.5 w-3.5 text-ember" aria-hidden="true" />
            <p className="eyebrow text-muted">By subject</p>
          </div>
          <h2 className="mt-2.5 font-serif text-[24px] font-medium leading-[1.1] tracking-[-0.028em] text-ink">
            Pick a thread. Pull on it.
          </h2>
          <p className="mt-2 max-w-[44ch] text-[13.5px] leading-[1.65] text-muted">
            Nine subjects, from distributed systems to product design — latest writing and most
            discussed in one place.
          </p>
          <span className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink transition-colors group-hover:text-ember">
            Browse topics
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      </section>
    </div>
  );
}

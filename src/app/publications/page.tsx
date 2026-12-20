import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getPublications, getSiteStats } from "@/lib/queries";
import { formatCompactNumber } from "@/lib/format";
import { PublicationDirectory } from "@/components/explore/PublicationDirectory";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Publications",
  description:
    "The TechStack directory of publisher-owned engineering blogs, research labs, and product teams — searchable by company and subject.",
};

export default async function PublicationsPage() {
  const user = await getCurrentUser();
  const viewerId = user?.id ?? null;
  const publications = getPublications(viewerId);
  const stats = getSiteStats();

  const chips = [
    { label: "publications", value: stats.publications },
    { label: "companies", value: stats.companies },
    { label: "posts indexed", value: stats.posts },
    { label: "discussed on HN", value: stats.discussedPosts },
  ];

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
      <header className="animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="h-[3px] w-9 rounded-full bg-ember" aria-hidden="true" />
          <p className="eyebrow text-ember">The Stack Directory</p>
        </div>
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-end lg:gap-12">
          <h1 className="max-w-[15ch] font-serif text-[38px] font-medium leading-[0.98] tracking-[-0.04em] text-ink sm:text-[52px] lg:text-[60px]">
            Publications worth your attention.
          </h1>
          <p className="max-w-[46ch] text-[15px] leading-[1.7] text-ink-soft lg:pb-1.5">
            Company engineering blogs, research labs, and product teams — all publisher-owned
            sources, updated continuously. Follow the ones you care about and their briefs show
            up in your feed.
          </p>
        </div>

        <dl className="mt-7 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <div
              key={chip.label}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-card/80 px-3.5"
            >
              <dt className="sr-only">{chip.label}</dt>
              <dd className="inline-flex items-baseline gap-1.5 text-[12px] text-ink-soft">
                <span className="font-semibold tabular-nums text-ink">
                  {formatCompactNumber(chip.value)}
                </span>
                <span className="text-muted">{chip.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <section aria-label="Directory" className="mt-8 sm:mt-10">
        <PublicationDirectory
          publications={publications}
          isAuthenticated={Boolean(viewerId)}
        />
      </section>
    </div>
  );
}

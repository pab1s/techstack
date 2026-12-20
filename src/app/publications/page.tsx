import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getPublications } from "@/lib/queries";
import { PublicationDirectory } from "@/components/explore/PublicationDirectory";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Publications",
  description:
    "The TechStack directory of publisher-owned engineering blogs, research labs, and product teams, searchable by company and subject.",
};

export default async function PublicationsPage() {
  const user = await getCurrentUser();
  const viewerId = user?.id ?? null;
  const publications = getPublications(viewerId);

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
      <header className="">
        <div className="flex items-center gap-3">
          <p className="eyebrow text-ink">The Stack Directory</p>
        </div>
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-end lg:gap-12">
          <h1 className="max-w-[15ch] font-serif text-[38px] font-medium leading-[0.98] tracking-[-0.04em] text-ink sm:text-[52px] lg:text-[60px]">
            Publications worth your attention.
          </h1>
          <p className="max-w-[46ch] text-[15px] leading-[1.7] text-ink-soft lg:pb-1.5">
            Company engineering blogs, research labs, and product teams, all publisher-owned
            sources, updated continuously. Follow the ones you care about and their briefs show
            up in your feed.
          </p>
        </div>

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

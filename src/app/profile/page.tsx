import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bookmark, LogOut, UsersRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getFeed, getPublications } from "@/lib/queries";
import { initialsFromName } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Your profile",
  description: "Your TechStack account: followed publications and saved posts.",
};

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fprofile");

  const followingCount = getPublications(user.id).filter((publication) => publication.isFollowing).length;
  const favoritesCount = getFeed({ sort: "favorites", limit: 1 }, user.id).total;

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pb-12 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      <p className="eyebrow text-muted">Account</p>

      <section className="mt-4 rounded-2xl border border-line bg-card p-6">
        <div className="flex flex-wrap items-center gap-4">
          <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-[20px] font-bold text-white"
            style={{ backgroundColor: user.avatarColor }}
            aria-hidden="true"
          >
            {initialsFromName(user.name)}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              {user.name}
            </h1>
            <p className="mt-0.5 truncate text-[13.5px] text-muted">{user.email}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href="/following"
            className="group flex items-center gap-3.5 rounded-xl border border-line bg-paper p-4 transition-colors hover:border-ink/25"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-paper-deep text-ink-soft">
              <UsersRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[20px] font-semibold leading-none text-ink">{followingCount}</span>
              <span className="mt-1 block text-[12px] text-muted">
                {followingCount === 1 ? "publication followed" : "publications followed"}
              </span>
            </span>
          </Link>

          <Link
            href="/favorites"
            className="group flex items-center gap-3.5 rounded-xl border border-line bg-paper p-4 transition-colors hover:border-ink/25"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-paper-deep text-ink-soft">
              <Bookmark className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[20px] font-semibold leading-none text-ink">{favoritesCount}</span>
              <span className="mt-1 block text-[12px] text-muted">
                {favoritesCount === 1 ? "post saved" : "posts saved"}
              </span>
            </span>
          </Link>
        </div>

        <form action="/api/auth/logout" method="post" className="mt-6 border-t border-line pt-5">
          <button type="submit" className={buttonClasses("ghost", "md", "border border-line")}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </form>
      </section>
    </div>
  );
}

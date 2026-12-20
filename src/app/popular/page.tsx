import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { FeedPage, type SearchParamsMap } from "@/components/feed/FeedPage";

export const metadata: Metadata = {
  title: "Popular",
  description:
    "The engineering posts engineers are discussing most, ranked transparently by Hacker News points and comments.",
};

export default async function PopularPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsMap>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  return <FeedPage tab="popular" searchParams={params} user={user} />;
}

import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { FeedPage, type SearchParamsMap } from "@/components/feed/FeedPage";

export const metadata: Metadata = {
  title: "Latest",
  description: "Fresh posts from the best engineering blogs, in the order they were published.",
};

export default async function LatestPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsMap>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  return <FeedPage tab="latest" searchParams={params} user={user} />;
}

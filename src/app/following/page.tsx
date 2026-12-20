import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { FeedPage, type SearchParamsMap } from "@/components/feed/FeedPage";

export const metadata: Metadata = {
  title: "Following",
  description: "New posts from the engineering publications you follow on TechStack.",
};

export default async function FollowingPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsMap>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  return <FeedPage tab="following" searchParams={params} user={user} />;
}

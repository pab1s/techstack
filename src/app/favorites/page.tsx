import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { FeedPage, type SearchParamsMap } from "@/components/feed/FeedPage";

export const metadata: Metadata = {
  title: "Favorites",
  description: "The TechStack briefs you saved for later, private and synced across devices.",
};

export default async function FavoritesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsMap>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  return <FeedPage tab="favorites" searchParams={params} user={user} />;
}

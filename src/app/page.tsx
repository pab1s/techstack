import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { FeedPage, type SearchParamsMap } from "@/components/feed/FeedPage";

export const metadata: Metadata = {
  title: "TechStack — The engineering reading room",
  description:
    "The best writing from the teams building the internet — Uber, Netflix, Meta, DoorDash, Airbnb, Google, Spotify and more — in one calm, searchable reading room.",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsMap>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  return <FeedPage tab="home" searchParams={params} user={user} />;
}

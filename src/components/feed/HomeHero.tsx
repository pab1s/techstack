import { getFeaturedPost } from "@/lib/queries";
import { FeaturedPostCard } from "@/components/FeaturedPostCard";

export function HomeHero({ viewerId }: { viewerId: number | null }) {
  const featured = getFeaturedPost(viewerId);

  return (
    <section aria-label="Editor's pick" className="@container">
      <h1 className="sr-only">The best writing from the teams building the internet.</h1>
      {featured ? <FeaturedPostCard post={featured} /> : null}
    </section>
  );
}

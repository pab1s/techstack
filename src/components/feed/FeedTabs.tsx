import Link from "next/link";
import { Bookmark, Clock3, Flame, Sparkles, UsersRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/format";

type TabKey = "home" | "latest" | "popular" | "following" | "favorites";

type TabItem = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
};

const TAB_META: Record<string, { label: string; href: string; icon: LucideIcon }> = {
  foryou: { label: "For You", href: "/", icon: Sparkles },
  latest: { label: "Latest", href: "/latest", icon: Clock3 },
  popular: { label: "Popular", href: "/popular", icon: Flame },
  following: { label: "Following", href: "/following", icon: UsersRound },
  favorites: { label: "Favorites", href: "/favorites", icon: Bookmark },
};

export function FeedTabs({
  active,
  isSignedIn,
}: {
  active: TabKey;
  isSignedIn: boolean;
}) {
  const items: TabItem[] = [];
  const activeKey: string = active;

  if (isSignedIn) {
    items.push({ key: "foryou", ...TAB_META.foryou });
    items.push({ key: "latest", ...TAB_META.latest });
  } else if (active === "home") {
    items.push({ key: "latest", ...TAB_META.latest });
  } else {
    items.push({ key: "latest", ...TAB_META.latest });
  }
  items.push({ key: "popular", ...TAB_META.popular });
  items.push({ key: "following", ...TAB_META.following });
  items.push({ key: "favorites", ...TAB_META.favorites });

  return (
    <div className="border-b border-line">
      <nav
        aria-label="Feed views"
        className="no-scrollbar -mb-px flex items-center gap-0.5 overflow-x-auto sm:gap-2"
      >
        {items.map((item) => {
          const isActive = item.key === activeKey;
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 text-[13px] font-semibold tracking-[-0.01em] transition-colors first:pl-0 sm:gap-2 sm:px-3.5 sm:text-[13.5px]",
                isActive
                  ? "border-ember text-ink"
                  : "border-transparent text-muted hover:border-line-strong hover:text-ink",
              )}
            >
              <Icon
                className={cn(
                  "hidden h-4 w-4 sm:block",
                  isActive ? "text-ember" : "text-faint",
                )}
                strokeWidth={isActive ? 2.3 : 1.8}
              />
              {item.label}
              {isActive ? (
                <span className="absolute -bottom-[2px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-ember sm:hidden" />
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

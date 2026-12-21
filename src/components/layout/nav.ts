import {
  Bookmark,
  Clock3,
  Compass,
  Flame,
  Home,
  Library,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: string;
};

export const DISCOVER_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/latest", label: "Latest", icon: Clock3 },
  { href: "/popular", label: "Popular", icon: Flame },
];

export const LIBRARY_NAV: NavItem[] = [
  { href: "/following", label: "Following", icon: UsersRound },
  { href: "/favorites", label: "Favorites", icon: Bookmark },
];

export const EXPLORE_NAV: NavItem[] = [
  { href: "/topics", label: "Topics", icon: Compass },
  { href: "/publications", label: "Publications", icon: Library },
];

/** Primary (thumb-zone) destinations. Everything else — Latest, Topics,
 * Publications, profile/theme — lives in the drawer behind the Menu tab. */
export const MOBILE_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/popular", label: "Popular", icon: Flame },
  { href: "/following", label: "Following", icon: UsersRound },
  { href: "/favorites", label: "Favorites", icon: Bookmark },
];

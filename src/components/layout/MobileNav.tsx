"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { MOBILE_NAV, type NavItem } from "./nav";
import { cn } from "@/lib/format";

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Bottom tab bar: the four primary destinations plus a labelled Menu
 * tab (thumb zone) that opens the drawer with everything secondary.
 * This replaces the old top-left hamburger, which sat in the hardest
 * thumb position and duplicated these destinations. */
export function MobileNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/92 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="grid h-[52px] grid-cols-5">
        {MOBILE_NAV.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold transition-colors",
                active ? "text-ink" : "text-muted hover:text-ink-soft",
              )}
            >
              {active ? <span className="absolute top-0 h-[2px] w-7 rounded-md bg-ink" /> : null}
              <Icon
                className={cn("h-5 w-5", active ? "text-ink" : "text-muted")}
                strokeWidth={active ? 2.3 : 1.8}
              />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-haspopup="dialog"
          className="relative flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold text-muted transition-colors hover:text-ink-soft"
        >
          <Menu className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
          Menu
        </button>
      </div>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MOBILE_NAV, type NavItem } from "./nav";
import { cn } from "@/lib/format";

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <div className="grid h-[58px] grid-cols-5">
        {MOBILE_NAV.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 text-[9.5px] font-semibold tracking-[0.01em] transition-colors",
                active ? "text-ink" : "text-muted hover:text-ink-soft",
              )}
            >
              {active ? <span className="absolute top-0 h-[2px] w-7 rounded-full bg-ember" /> : null}
              <Icon
                className={cn("h-[18px] w-[18px]", active ? "text-ember" : "text-muted")}
                strokeWidth={active ? 2.3 : 1.8}
              />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

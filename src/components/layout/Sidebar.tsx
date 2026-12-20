"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LogOut, Sparkles } from "lucide-react";
import { Logo } from "@/components/Logo";
import { DISCOVER_NAV, EXPLORE_NAV, LIBRARY_NAV, type NavItem } from "./nav";
import type { User } from "@/lib/types";
import { cn, initialsFromName } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate?: () => void }) {
  const active = isActive(pathname, item);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium tracking-[-0.01em] transition-colors",
        active ? "bg-ink text-cream shadow-[0_8px_18px_-12px_rgba(27,26,23,0.8)]" : "text-ink-soft hover:bg-ink/[0.055] hover:text-ink",
      )}
    >
      <Icon
        className={cn("h-[17px] w-[17px] shrink-0", active ? "text-ember" : "text-muted group-hover:text-ink-soft")}
        strokeWidth={active ? 2.2 : 1.8}
      />
      <span>{item.label}</span>
      {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-ember" /> : null}
    </Link>
  );
}

function SidebarBody({ user, pathname, onNavigate }: { user: User | null; pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-7 pt-6">
        <Logo size={36} />
        <p className="mt-3 pl-[46px] font-mono text-[9px] uppercase tracking-[0.17em] text-muted">
          The engineering reading room
        </p>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4 thin-scrollbar" aria-label="Primary">
        <div>
          <p className="px-3 pb-2 font-mono text-[9.5px] uppercase tracking-[0.17em] text-faint">Discover</p>
          <div className="space-y-0.5">
            {DISCOVER_NAV.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
        <div>
          <p className="px-3 pb-2 font-mono text-[9.5px] uppercase tracking-[0.17em] text-faint">Your library</p>
          <div className="space-y-0.5">
            {LIBRARY_NAV.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
        <div>
          <p className="px-3 pb-2 font-mono text-[9.5px] uppercase tracking-[0.17em] text-faint">Explore</p>
          <div className="space-y-0.5">
            {EXPLORE_NAV.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      </nav>

      <div className="px-4 pb-4">
        {user ? (
          <div className="rounded-2xl border border-line bg-card p-2.5 shadow-[0_10px_28px_-24px_rgba(27,26,23,0.5)]">
            <div className="flex items-center gap-2.5 px-1.5 py-1">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
                style={{ backgroundColor: user.avatarColor }}
                aria-hidden="true"
              >
                {initialsFromName(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold leading-tight text-ink">{user.name}</p>
                <p className="truncate text-[11px] leading-tight text-muted">{user.email}</p>
              </div>
              <form action="/api/auth/logout" method="post">
                <button
                  type="submit"
                  aria-label="Sign out"
                  title="Sign out"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/[0.06] hover:text-ink"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-2xl bg-ink p-4 text-cream shadow-[0_18px_34px_-24px_rgba(27,26,23,0.9)]">
            <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-ember/30 blur-2xl" />
            <Sparkles className="h-4 w-4 text-ember" />
            <p className="mt-3 font-serif text-[19px] font-medium leading-[1.15] tracking-[-0.02em]">
              Make TechStack yours.
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-cream/60">
              Follow the teams you trust and keep the posts worth revisiting.
            </p>
            <Link href="/login" onClick={onNavigate} className={buttonClasses("primary", "sm", "mt-3.5 w-full")}>
              Sign in to start
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      <div className="border-t border-line px-5 py-3.5">
        <div className="flex items-center justify-between text-[11px] text-muted">
          <Link href="/about" onClick={onNavigate} className="transition-colors hover:text-ink">
            How TechStack works
          </Link>
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-faint">Est. 2026</span>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ user }: { user: User | null }) {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line bg-paper/80 backdrop-blur-xl lg:block">
      <SidebarBody user={user} pathname={pathname} />
    </aside>
  );
}

export function SidebarDrawer({
  user,
  open,
  onClose,
}: {
  user: User | null;
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="absolute inset-0 bg-night/40 backdrop-blur-sm animate-fade-in"
      />
      <div className="absolute inset-y-0 left-0 w-[290px] max-w-[86vw] border-r border-line bg-paper shadow-2xl animate-fade-in">
        <SidebarBody user={user} pathname={pathname} onNavigate={onClose} />
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, LogOut, UserRound } from "lucide-react";
import { Logo, LogoMark } from "@/components/Logo";
import { ThemeToggle } from "./ThemeToggle";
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
        "group relative flex h-10 items-center gap-3 rounded-md px-3 text-[13.5px] font-medium tracking-[-0.01em] transition-colors",
        active ? "bg-ink text-paper" : "text-ink-soft hover:bg-ink/[0.055] hover:text-ink",
      )}
    >
      <Icon
        className={cn("h-[17px] w-[17px] shrink-0", active ? "text-paper" : "text-muted group-hover:text-ink-soft")}
        strokeWidth={active ? 2.2 : 1.8}
      />
      <span>{item.label}</span>
    </Link>
  );
}

function SidebarBody({ user, pathname, onNavigate }: { user: User | null; pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-7 pt-6">
        <Logo size={36} />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4 thin-scrollbar" aria-label="Primary">
        <div>
          <p className="px-3 pb-2 text-[11px] font-semibold text-faint">Discover</p>
          <div className="space-y-0.5">
            {DISCOVER_NAV.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
        <div>
          <p className="px-3 pb-2 text-[11px] font-semibold text-faint">Your library</p>
          <div className="space-y-0.5">
            {LIBRARY_NAV.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
        <div>
          <p className="px-3 pb-2 text-[11px] font-semibold text-faint">Explore</p>
          <div className="space-y-0.5">
            {EXPLORE_NAV.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      </nav>

      <div className="px-4 pb-4">
        {user ? (
          <div className="rounded-xl border border-line bg-card p-2.5 ">
            <div className="flex items-center gap-2.5 px-1.5 py-1">
              <Link
                href="/profile"
                onClick={onNavigate}
                aria-label="Your profile"
                className="flex min-w-0 flex-1 items-center gap-2.5"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
                  style={{ backgroundColor: user.avatarColor }}
                  aria-hidden="true"
                >
                  {initialsFromName(user.name)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold leading-tight text-ink">{user.name}</span>
                  <span className="block truncate text-[11px] leading-tight text-muted">{user.email}</span>
                </span>
              </Link>
              <form action="/api/auth/logout" method="post">
                <button
                  type="submit"
                  aria-label="Sign out"
                  title="Sign out"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/[0.06] hover:text-ink"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-xl border border-line bg-night p-4 text-cream">
            <p className="text-[19px] font-medium leading-[1.15] tracking-[-0.02em]">
              Make TechStack yours.
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-cream/60">
              Follow the teams you trust and keep the posts worth revisiting.
            </p>
            <Link href="/login" onClick={onNavigate} className={buttonClasses("primary", "sm", "mt-3.5 w-full")}>
              Sign in to start
            </Link>
          </div>
        )}
      </div>

    </div>
  );
}

function RailLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-label={item.label}
      title={item.label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-lg transition-colors",
        active ? "text-ink" : "text-muted hover:text-ink",
      )}
    >
      <Icon
        className={cn("h-[22px] w-[22px]", active ? "text-ink" : "text-muted")}
        strokeWidth={active ? 2 : 1.6}
        aria-hidden="true"
      />
      <span className="sr-only">{item.label}</span>
    </Link>
  );
}

/** Avatar button opening a small account menu: profile/settings and sign out. */
function RailUserMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Your profile"
        aria-haspopup="menu"
        aria-expanded={open}
        title={`${user.name}'s profile`}
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-bold text-white"
        style={{ backgroundColor: user.avatarColor }}
      >
        {initialsFromName(user.name)}
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={close}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div
            role="menu"
            aria-label="Account"
            className="absolute bottom-0 left-full z-50 ml-3 w-[220px] rounded-xl border border-line bg-card p-1.5 shadow-xl shadow-black/25"
          >
            <div className="px-2.5 pb-2 pt-1.5">
              <p className="truncate text-[13px] font-semibold leading-tight text-ink">{user.name}</p>
              <p className="mt-0.5 truncate text-[11px] leading-tight text-muted">{user.email}</p>
            </div>
            <Link
              href="/profile"
              role="menuitem"
              onClick={close}
              className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-paper-deep"
            >
              <UserRound className="h-4 w-4 text-muted" aria-hidden="true" />
              Profile
            </Link>
            <form action="/api/auth/logout" method="post">
              <button
                type="submit"
                role="menuitem"
                className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[13px] font-medium text-ink transition-colors hover:bg-paper-deep"
              >
                <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                Log out
              </button>
            </form>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** Narrow icon rail used on desktop; the labelled sidebar lives in the mobile drawer. */
function IconRail({ user }: { user: User | null }) {
  const pathname = usePathname();
  const items = [...DISCOVER_NAV, ...LIBRARY_NAV, ...EXPLORE_NAV];
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[80px] flex-col items-center bg-paper py-4 lg:flex">
      <Link href="/" aria-label="TechStack home" className="mb-5 shrink-0">
        <LogoMark size={36} />
      </Link>

      <nav aria-label="Primary" className="flex flex-col items-center gap-2.5">
        {items.map((item) => (
          <RailLink key={`${item.href}:${item.label}`} item={item} pathname={pathname} />
        ))}
      </nav>

      <div className="mt-auto flex flex-col items-center gap-3">
        <ThemeToggle />
        {user ? (
          <RailUserMenu user={user} />
        ) : (
          <Link
            href="/login"
            aria-label="Sign in"
            title="Sign in"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition-colors hover:text-ink"
          >
            <LogIn className="h-5 w-5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </aside>
  );
}

export function Sidebar({ user }: { user: User | null }) {
  return <IconRail user={user} />;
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
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef(onClose);
  const pathnameRef = useRef(pathname);
  useEffect(() => {
    closeRef.current = onClose;
    pathnameRef.current = pathname;
  });

  useEffect(() => {
    if (!open) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const openedAtPath = pathnameRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus({ preventScroll: true });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeRef.current();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      // Return focus to the trigger (Menu tab) only when closing in
      // place; after navigation, focus belongs to the new page.
      if (pathnameRef.current === openedAtPath) {
        previouslyFocused?.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="absolute inset-0 bg-night/40 animate-fade-in"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="absolute inset-y-0 left-0 w-[290px] max-w-[86vw] border-r border-line bg-paper outline-none animate-fade-in"
      >
        <SidebarBody user={user} pathname={pathname} onNavigate={onClose} />
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { buttonClasses } from "@/components/ui/button";
import type { User } from "@/lib/types";
import { cn, initialsFromName } from "@/lib/format";

export function TopBar({
  user,
  onOpenMenu,
}: {
  user: User | null;
  onOpenMenu: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const currentQuery = pathname === "/search" ? searchParams.get("q") ?? "" : "";

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-xl">
      <div className="flex h-[62px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-ink/[0.06] lg:hidden"
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>
        <Logo size={30} withWordmark={false} className="shrink-0 lg:hidden" />

        <form
          action="/search"
          method="get"
          role="search"
          className="group relative hidden w-full max-w-[460px] items-center lg:flex"
        >
          <Search className="pointer-events-none absolute left-3.5 h-[15px] w-[15px] text-muted transition-colors group-focus-within:text-ember" />
          <input
            key={`${pathname}:${currentQuery}`}
            ref={inputRef}
            type="search"
            name="q"
            defaultValue={currentQuery}
            placeholder="Search posts, companies, topics…"
            aria-label="Search TechStack"
            autoComplete="off"
            className="h-10 w-full rounded-full border border-line bg-card/80 pl-10 pr-16 text-[13px] text-ink shadow-[0_1px_2px_rgba(27,26,23,0.03)] outline-none transition-all placeholder:text-muted/85 focus:border-ink/30 focus:bg-white focus:shadow-[0_6px_20px_-14px_rgba(27,26,23,0.4)]"
          />
          <kbd className="pointer-events-none absolute right-3 hidden items-center gap-0.5 rounded-md border border-line bg-paper px-1.5 py-0.5 font-mono text-[9px] font-medium text-muted sm:flex">
            ⌘K
          </kbd>
        </form>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/search"
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-ink/[0.06] lg:hidden"
          >
            <Search className="h-[18px] w-[18px]" />
          </Link>

          {user ? (
            <Link
              href="/following"
              className="group flex items-center gap-2 rounded-full border border-transparent py-1 pl-1 pr-1.5 transition-colors hover:border-line hover:bg-card sm:pr-3"
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm"
                style={{ backgroundColor: user.avatarColor }}
                aria-hidden="true"
              >
                {initialsFromName(user.name)}
              </span>
              <span className="hidden text-[12.5px] font-semibold tracking-[-0.01em] text-ink sm:inline">
                {user.name.split(" ")[0]}&apos;s library
              </span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-9 items-center rounded-full px-3 text-[13px] font-semibold text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink sm:inline-flex"
              >
                Sign in
              </Link>
              <Link href="/signup" className={buttonClasses("dark", "sm", "h-9 px-4")}>
                Join free
                <ArrowUpRight className="h-3.5 w-3.5 text-ember" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function TopBarFallback() {
  return (
    <header className="sticky top-0 z-30 h-[62px] border-b border-line bg-paper/85 backdrop-blur-xl">
      <div className="flex h-full items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="hidden h-10 w-full max-w-[460px] rounded-full border border-line bg-card/70 lg:block" />
        <div className={cn("ml-auto h-9 w-24 rounded-full bg-ink/[0.06]")} />
      </div>
    </header>
  );
}

export function SearchClearButton() {
  return (
    <span className="pointer-events-none inline-flex items-center gap-1 text-[11px] text-muted">
      <X className="h-3 w-3" /> esc
    </span>
  );
}

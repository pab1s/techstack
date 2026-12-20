"use client";

import Link from "next/link";
import { Menu, Search, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "./ThemeToggle";

export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {


  return (
    <header className="sticky top-0 z-30 bg-paper lg:hidden">
      <div className="flex h-[76px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] lg:hidden"
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>
        <Logo size={30} withWordmark={false} className="shrink-0 lg:hidden" />

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <span className="lg:hidden"><ThemeToggle /></span>

          <Link
            href="/search"
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] lg:hidden"
          >
            <Search className="h-[18px] w-[18px]" />
          </Link>

        </div>
      </div>
    </header>
  );
}

export function TopBarFallback() {
  return <header className="sticky top-0 z-30 h-[76px] bg-paper lg:hidden" aria-hidden="true" />;
}

export function SearchClearButton() {
  return (
    <span className="pointer-events-none inline-flex items-center gap-1 text-[11px] text-muted">
      <X className="h-3 w-3" /> esc
    </span>
  );
}

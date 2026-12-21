"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

/**
 * Search field shown above the right rail (desktop). ⌘K / Ctrl+K / "/"
 * focuses it from anywhere on feed pages.
 */
export function SearchBox() {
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
    <form action="/search" method="get" role="search" className="group relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted transition-colors group-focus-within:text-ink" />
      <input
        key={`${pathname}:${currentQuery}`}
        ref={inputRef}
        type="search"
        name="q"
        defaultValue={currentQuery}
        placeholder="Search posts, companies, topics…"
        aria-label="Search TechStack"
        autoComplete="off"
        className="h-10 w-full rounded-xl border border-line bg-paper-deep pl-10 pr-4 text-[16px] text-ink outline-none transition-colors placeholder:text-muted/85 focus:border-line-strong focus:bg-card lg:text-[15px]"
      />
    </form>
  );
}

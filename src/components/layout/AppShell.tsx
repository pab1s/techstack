"use client";

import Link from "next/link";
import { Suspense, useState, type ReactNode } from "react";
import { Sidebar, SidebarDrawer } from "./Sidebar";
import { TopBar, TopBarFallback } from "./TopBar";
import { MobileNav } from "./MobileNav";
import type { User } from "@/lib/types";

export function AppShell({ user, children }: { user: User | null; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <Sidebar user={user} />
      <SidebarDrawer user={user} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="min-h-screen lg:pl-[80px]">
        <Suspense fallback={<TopBarFallback />}>
          <TopBar onOpenMenu={() => setMenuOpen(true)} />
        </Suspense>
        <main className="pb-24 lg:pb-10">{children}</main>
        <footer className="border-t border-line px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-6 lg:pr-[352px] xl:pr-[432px] 3xl:pr-[472px]">
          <p className="text-center text-[12px] leading-relaxed text-muted">
            <span className="font-semibold text-ink-soft">Ranked by people, not clicks.</span>{" "}
            Popular uses real Hacker News points and comments.{" "}
            <Link href="/about" className="link-underline font-medium text-ink-soft">
              How it works
            </Link>
          </p>
        </footer>
        <MobileNav />
      </div>
    </div>
  );
}

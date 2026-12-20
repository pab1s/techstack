"use client";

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
      <div className="min-h-screen lg:pl-[248px]">
        <Suspense fallback={<TopBarFallback />}>
          <TopBar user={user} onOpenMenu={() => setMenuOpen(true)} />
        </Suspense>
        <main className="pb-24 lg:pb-10">{children}</main>
        <MobileNav />
      </div>
    </div>
  );
}

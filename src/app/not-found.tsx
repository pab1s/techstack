import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Compass } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[72vh] w-full max-w-[900px] flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <div className="relative isolate w-full overflow-hidden rounded-[32px] border border-line bg-card/70 px-6 py-14 shadow-[0_30px_60px_-48px_rgba(27,26,23,0.5)] sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-ember/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -right-16 h-64 w-64 rounded-full bg-pine/15 blur-3xl" />
        <p className="eyebrow relative text-ember-dark">404 / Off the stack</p>
        <p className="relative mt-5 font-serif text-[88px] font-medium leading-none tracking-[-0.06em] text-ink/10 sm:text-[124px]">
          404
        </p>
        <h1 className="relative -mt-5 font-serif text-[36px] font-medium leading-[1.02] tracking-[-0.04em] text-ink sm:text-[48px]">
          This page isn&apos;t in the stack.
        </h1>
        <p className="relative mx-auto mt-3 max-w-[460px] text-[14px] leading-relaxed text-ink-soft">
          The link may have moved, the publication may have changed its archive, or the URL picked up
          a typo somewhere. The good reading is still right where you left it.
        </p>
        <div className="relative mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Link href="/" className={buttonClasses("dark", "md", "h-11 px-5")}>
            <ArrowLeft className="h-3.5 w-3.5 text-ember" />
            Back to the reading room
          </Link>
          <Link href="/publications" className={buttonClasses("secondary", "md", "h-11 px-5")}>
            <Compass className="h-3.5 w-3.5" />
            Browse publications
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

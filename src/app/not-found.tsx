import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Compass } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[72vh] w-full max-w-[900px] flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <div className="relative isolate w-full overflow-hidden rounded-lg border border-line bg-card/70 px-6 py-14 sm:px-12 sm:py-20">
        
        
        <p className="eyebrow relative text-ink">404 / Off the stack</p>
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
            <ArrowLeft className="h-3.5 w-3.5 text-ink" />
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

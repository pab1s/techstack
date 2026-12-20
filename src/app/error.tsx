"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[72vh] w-full max-w-[900px] flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <div className="w-full rounded-lg border border-line bg-card/75 px-6 py-14 sm:px-12 sm:py-20">
        <p className="eyebrow text-ink">A wrinkle in the page</p>
        <h1 className="mx-auto mt-4 max-w-[540px] font-serif text-[36px] font-medium leading-[1.03] tracking-[-0.04em] text-ink sm:text-[46px]">
          Something slipped between the pages.
        </h1>
        <p className="mx-auto mt-3 max-w-[440px] text-[14px] leading-relaxed text-ink-soft">
          This one is on us, not on your reading list. Try loading the page again. If it keeps
          happening, head back to the reading room.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <button type="button" onClick={reset} className={buttonClasses("dark", "md", "h-11 px-5")}>
            <RefreshCw className="h-3.5 w-3.5 text-ink" />
            Try again
          </button>
          <Link href="/" className={buttonClasses("secondary", "md", "h-11 px-5")}>
            Back home
          </Link>
        </div>
      </div>
    </div>
  );
}

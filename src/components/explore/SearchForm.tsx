import { Search } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/format";

/**
 * Plain GET form so search works without JavaScript. Submits `q` plus any
 * hidden params (sort, topic, window) to the search page.
 */
export function SearchForm({
  action = "/search",
  defaultValue = "",
  hidden = {},
  autoFocus = false,
  id = "site-search",
  label = "Search TechStack",
  placeholder = "Search briefs, publications, authors, topics…",
  size = "lg",
  className,
}: {
  action?: string;
  defaultValue?: string;
  hidden?: Record<string, string | undefined>;
  autoFocus?: boolean;
  id?: string;
  label?: string;
  placeholder?: string;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <form action={action} method="get" role="search" className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        className={cn(
          "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint",
          size === "lg" ? "h-[18px] w-[18px] left-5" : "h-4 w-4",
        )}
        aria-hidden="true"
      />
      <input
        id={id}
        type="search"
        name="q"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        className={cn(
          "w-full rounded-2xl border border-line-strong bg-card text-ink shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_1px_2px_rgba(27,26,23,0.04)] outline-none transition-colors placeholder:text-faint focus:border-ink/40 focus:bg-white",
          size === "lg"
            ? "h-14 pl-12 pr-[104px] text-[16px] sm:pr-[116px]"
            : "h-12 pl-10 pr-[92px] text-[14px]",
        )}
      />
      {Object.entries(hidden).map(([key, value]) =>
        value ? <input key={key} type="hidden" name={key} value={value} /> : null,
      )}
      <button
        type="submit"
        className={buttonClasses(
          "primary",
          size === "lg" ? "md" : "sm",
          "absolute right-2 top-1/2 -translate-y-1/2",
        )}
      >
        Search
      </button>
    </form>
  );
}

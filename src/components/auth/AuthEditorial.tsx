import { Bookmark, MessagesSquare, Rss, type LucideIcon } from "lucide-react";

type Variant = "login" | "signup";

const COPY: Record<
  Variant,
  {
    eyebrow: string;
    headline: string;
    accent: string;
    description: string;
    quote: string;
    attribution: string;
  }
> = {
  login: {
    eyebrow: "TechStack membership",
    headline: "Build your own",
    accent: "reading room.",
    description:
      "Sign in to pick up where you left off — your followed publications, saved posts, and ranked feed are waiting.",
    quote: "“The rare feed that leaves you sharper than it found you.”",
    attribution: "The TechStack desk",
  },
  signup: {
    eyebrow: "TechStack membership",
    headline: "A calmer way to",
    accent: "keep up.",
    description:
      "One account keeps your follows and favorites in sync, with a feed shaped by real engineering discussion.",
    quote: "“A reading list should feel like a desk, not a treadmill.”",
    attribution: "The TechStack desk",
  },
};

const BENEFITS: Array<{ icon: LucideIcon; title: string; detail: string }> = [
  {
    icon: Rss,
    title: "Follow the teams doing the work",
    detail: "Engineering blogs and publications, gathered in one place.",
  },
  {
    icon: Bookmark,
    title: "Save the posts worth revisiting",
    detail: "Keep a personal shelf of ideas you want to come back to.",
  },
  {
    icon: MessagesSquare,
    title: "A feed ranked by real discussion, not clicks",
    detail: "Signal from Hacker News and the community, not engagement bait.",
  },
];

export function AuthEditorial({ variant }: { variant: Variant }) {
  const copy = COPY[variant];

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-[32px] bg-ink p-6 text-cream shadow-[0_32px_80px_-50px_rgba(27,26,23,0.95)] sm:p-9 lg:p-11">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-ember/35 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-pine/35 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,88,43,0.2),transparent_55%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-1 flex-col">
        <p className="eyebrow inline-flex items-center gap-2 text-cream/55">
          <span className="h-1.5 w-1.5 rounded-full bg-ember" aria-hidden="true" />
          {copy.eyebrow}
        </p>

        <h2 className="mt-4 font-serif text-[30px] font-medium leading-[1.04] tracking-[-0.03em] text-cream sm:mt-6 sm:text-[42px] lg:text-[52px]">
          {copy.headline}{" "}
          <em className="font-serif italic text-ember">{copy.accent}</em>
        </h2>

        <p className="mt-3 max-w-[42ch] text-[13px] leading-relaxed text-cream/65 sm:mt-4 sm:text-[14.5px]">
          {copy.description}
        </p>

        <ul className="mt-6 space-y-2.5 sm:mt-8 sm:space-y-3.5">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <li key={benefit.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cream/10 bg-cream/[0.06] text-ember sm:h-9 sm:w-9">
                  <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium leading-snug tracking-[-0.01em] text-cream sm:text-[13.5px]">
                    {benefit.title}
                  </span>
                  <span className="mt-0.5 hidden text-[12px] leading-snug text-cream/50 sm:block">
                    {benefit.detail}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-auto hidden pt-10 lg:block">
          <div className="border-t border-cream/10 pt-5">
            <p className="font-serif text-[17px] italic leading-snug tracking-[-0.01em] text-cream/80">
              {copy.quote}
            </p>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-cream/40">
              {copy.attribution}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

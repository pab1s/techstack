import { Bookmark, MessagesSquare, Rss, type LucideIcon } from "lucide-react";

type Variant = "login" | "signup";

const COPY: Record<
  Variant,
  {
    eyebrow: string;
    headline: string;
    accent: string;
    description: string;
  }
> = {
  login: {
    eyebrow: "TechStack membership",
    headline: "Build your own",
    accent: "reading room.",
    description:
      "Sign in to pick up where you left off: your followed publications, saved posts, and ranked feed are waiting.",
  },
  signup: {
    eyebrow: "TechStack membership",
    headline: "A calmer way to",
    accent: "keep up.",
    description:
      "One account keeps your follows and favorites in sync, with a feed shaped by real engineering discussion.",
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
    <div className="relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-night p-6 text-cream sm:p-9 lg:p-11">

      <div className="relative z-10 flex flex-1 flex-col">
        <p className="eyebrow text-cream/55">{copy.eyebrow}</p>

        <h2 className="mt-4 font-serif text-[30px] font-medium leading-[1.04] tracking-[-0.03em] text-cream sm:mt-6 sm:text-[42px] lg:text-[52px]">
          {copy.headline}{" "}
          <em className="font-serif italic">{copy.accent}</em>
        </h2>

        <p className="mt-3 max-w-[42ch] text-[13px] leading-relaxed text-cream/65 sm:mt-4 sm:text-[14.5px]">
          {copy.description}
        </p>

        <ul className="mt-6 space-y-2.5 sm:mt-8 sm:space-y-3.5">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <li key={benefit.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-cream/10 bg-cream/[0.06] text-cream sm:h-9 sm:w-9">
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

      </div>
    </div>
  );
}

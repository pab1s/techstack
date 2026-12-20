import Link from "next/link";
import { cn } from "@/lib/format";

export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill="#1B1A17" />
      <rect x="0.5" y="0.5" width="39" height="39" rx="10.5" stroke="#F8F4EC" strokeOpacity="0.12" />
      <path d="M9 15.4L20 9.4L31 15.4L20 21.4L9 15.4Z" fill="#F8F4EC" />
      <path
        d="M9.8 20.4L20 26.1L30.2 20.4"
        stroke="#E06536"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.8 25.6L20 31.3L30.2 25.6"
        stroke="#F8F4EC"
        strokeOpacity="0.52"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32.25" cy="8.25" r="3.25" fill="#D9582B" stroke="#1B1A17" strokeWidth="1.5" />
    </svg>
  );
}

export function Logo({
  size = 34,
  withWordmark = true,
  className,
  href = "/",
}: {
  size?: number;
  withWordmark?: boolean;
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="TechStack home"
      className={cn("inline-flex items-center gap-2.5 rounded-lg", className)}
    >
      <LogoMark size={size} />
      {withWordmark ? (
        <span className="font-serif text-[25px] font-semibold leading-none tracking-[-0.04em] text-ink">
          Tech<span className="italic font-medium">Stack</span>
        </span>
      ) : null}
    </Link>
  );
}

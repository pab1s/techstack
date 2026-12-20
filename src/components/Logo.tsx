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
      <rect width="40" height="40" rx="10" fill="#FF6719" />
      <rect x="11" y="11.5" width="18" height="3.6" rx="1.8" fill="#FFFFFF" />
      <rect x="13.5" y="18.2" width="13" height="3.6" rx="1.8" fill="#FFFFFF" opacity="0.8" />
      <rect x="16" y="24.9" width="8" height="3.6" rx="1.8" fill="#FFFFFF" opacity="0.6" />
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

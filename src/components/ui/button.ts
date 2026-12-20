import { cn } from "@/lib/format";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "dark" | "soft";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  // Accent primary: solid orange with white text in both themes.
  primary: "bg-ember text-white hover:bg-ember-dark",
  secondary:
    "border border-line-strong bg-card text-ink hover:border-ink/35 hover:bg-paper-deep",
  ghost: "text-ink-soft hover:bg-ink/[0.055] hover:text-ink",
  dark: "bg-ink text-paper hover:opacity-85",
  soft: "bg-ink/[0.06] text-ink hover:bg-ink/[0.1]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-md px-3 text-[12.5px]",
  md: "h-10 gap-2 rounded-md px-4 text-[13.5px]",
  lg: "h-12 gap-2 rounded-md px-5 text-[14.5px]",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
): string {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap font-sans font-semibold tracking-[-0.01em] transition-colors duration-150 disabled:pointer-events-none disabled:opacity-55",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

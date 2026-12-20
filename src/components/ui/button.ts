import { cn } from "@/lib/format";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "dark" | "soft";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-ember text-white shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_6px_16px_-8px_rgba(181,65,28,0.65)] hover:bg-ember-dark",
  secondary:
    "border border-line-strong bg-card text-ink shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_1px_2px_rgba(27,26,23,0.04)] hover:border-ink/35 hover:bg-white",
  ghost: "text-ink-soft hover:bg-ink/[0.055] hover:text-ink",
  dark: "bg-ink text-cream shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_8px_18px_-10px_rgba(27,26,23,0.7)] hover:bg-night-soft",
  soft: "bg-ember-soft text-ember-dark hover:bg-[#f2d5c6]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-full px-3 text-[12.5px]",
  md: "h-10 gap-2 rounded-full px-4 text-[13.5px]",
  lg: "h-12 gap-2 rounded-full px-5 text-[14.5px]",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
): string {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap font-sans font-semibold tracking-[-0.01em] transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

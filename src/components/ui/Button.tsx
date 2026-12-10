import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "mediterranean"
  | "outline"
  | "ghost"
  | "editorial";

export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-terracotta text-ivory border border-terracotta hover:bg-terracotta-hover hover:border-terracotta-hover",
  secondary:
    "bg-charcoal text-ivory border border-charcoal hover:bg-charcoal/90",
  mediterranean:
    "bg-mediterranean text-ivory border border-mediterranean hover:bg-mediterranean-hover hover:border-mediterranean-hover",
  outline:
    "bg-transparent text-charcoal border border-sand hover:bg-linen hover:border-charcoal/30",
  ghost: "bg-transparent text-charcoal border border-transparent hover:bg-linen",
  editorial:
    "min-h-11 md:min-h-0 bg-transparent text-charcoal border-b border-charcoal/40 hover:border-terracotta hover:text-terracotta px-0 py-2.5 md:py-1 rounded-none",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-11 md:min-h-0 px-3.5 py-2.5 md:py-2 text-xs font-semibold tracking-[0.04em]",
  md: "min-h-11 md:min-h-0 px-5 py-2.5 text-sm font-semibold tracking-[0.02em]",
  lg: "min-h-12 px-6 py-3.5 text-sm font-semibold tracking-[0.03em]",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-[3px] transition-colors duration-150 cursor-pointer select-none disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
    variant !== "editorial" && SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonVariants({ variant, size, className })}
      {...props}
    >
      {children}
    </button>
  );
}

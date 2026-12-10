import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "ivory"
  | "linen"
  | "sand"
  | "terracotta"
  | "mediterranean"
  | "olive"
  | "charcoal";

const TONE_CLASSES: Record<BadgeTone, string> = {
  ivory: "bg-ivory text-charcoal border-sand",
  linen: "bg-linen text-charcoal border-sand",
  sand: "bg-sand/40 text-charcoal border-sand",
  terracotta: "bg-terracotta/12 text-terracotta-hover border-terracotta/30",
  mediterranean:
    "bg-mediterranean/10 text-mediterranean border-mediterranean/25",
  olive: "bg-olive/12 text-olive border-olive/30",
  charcoal: "bg-charcoal text-ivory border-charcoal",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

export function Badge({
  tone = "linen",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] leading-snug",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

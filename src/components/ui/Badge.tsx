import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "ivory"
  | "linen"
  | "sand"
  | "terracotta"
  | "mediterranean"
  | "petrol"
  | "aqua"
  | "olive"
  | "charcoal";

const TONE_CLASSES: Record<BadgeTone, string> = {
  ivory: "bg-ivory text-ink border-sand",
  linen: "bg-linen text-ink border-sand",
  sand: "bg-sand/40 text-ink border-sand",
  terracotta: "bg-terracotta/12 text-terracotta-hover border-terracotta/30",
  mediterranean: "bg-petrol/10 text-petrol border-petrol/25",
  petrol: "bg-petrol text-ivory border-petrol",
  aqua: "bg-aqua/15 text-petrol border-aqua/45",
  olive: "bg-olive/12 text-olive border-olive/30",
  charcoal: "bg-ink text-ivory border-ink",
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
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] leading-snug",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

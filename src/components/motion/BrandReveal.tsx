"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export interface BrandRevealProps {
  children?: ReactNode;
  className?: string;
  showHorizonLine?: boolean;
  horizonTone?: "sand" | "terracotta" | "aqua";
}

const HORIZON_TONE_CLASS = {
  sand: "bg-sand",
  terracotta: "bg-terracotta",
  aqua: "bg-aqua/60",
} as const;

/**
 * Non-blocking editorial brand reveal: content renders immediately at full
 * opacity (protecting LCP and E2E responsiveness) while a refined horizon rule
 * draws across cleanly when reduced motion is not active.
 */
export function BrandReveal({
  children,
  className,
  showHorizonLine = true,
  horizonTone = "terracotta",
}: BrandRevealProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className={cn("relative", className)}>
      {children}
      {showHorizonLine &&
        (shouldReduceMotion ? (
          <div
            aria-hidden="true"
            className={cn("mt-3 h-px w-full", HORIZON_TONE_CLASS[horizonTone])}
          />
        ) : (
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0.15, opacity: 0.4 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
            style={{ transformOrigin: "left center" }}
            className={cn("mt-3 h-px w-full", HORIZON_TONE_CLASS[horizonTone])}
          />
        ))}
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export interface WordmarkRevealProps {
  children: ReactNode;
  className?: string;
}

/**
 * Subtle scroll reveal for the monumental footer adaymore wordmark.
 */
export function WordmarkReveal({ children, className }: WordmarkRevealProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.25, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}

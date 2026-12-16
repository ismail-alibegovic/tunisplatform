"use client";

import type { ReactNode } from "react";
import { useTravelSeason } from "@/lib/useTravelSeason";
import { cn } from "@/lib/utils";

/**
 * The theme doorways in the order that suits the time of year: culture and
 * the Sahara lead in autumn and winter. Only the order changes.
 */
export function SeasonalRail({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { season, source } = useTravelSeason();
  const cool = source !== null && (season === "autumn" || season === "winter");
  return (
    <ul
      data-testid="theme-rail-list"
      data-order={cool ? "cool" : "warm"}
      className={cn(className, cool && "[&>[data-cool-first]]:-order-1")}
    >
      {children}
    </ul>
  );
}

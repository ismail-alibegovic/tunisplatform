"use client";

import type { ReactNode } from "react";
import { getSeasonFocus } from "@/lib/seasonalStrategy";
import { useTravelSeason } from "@/lib/useTravelSeason";
import { cn } from "@/lib/utils";

/**
 * Puts the hotel days or the journeys first, by season. Only the order
 * changes; both stay on the page.
 */
export function SeasonalOrder({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { season, source, month } = useTravelSeason();
  const journeysFirst = source !== null && getSeasonFocus(season, month) === "journeys";
  return (
    <div
      data-testid="journey-split-order"
      data-first={journeysFirst ? "journey" : "hotel"}
      className={cn(
        className,
        journeysFirst && "[&>[data-side=journey]]:-order-1",
      )}
    >
      {children}
    </div>
  );
}

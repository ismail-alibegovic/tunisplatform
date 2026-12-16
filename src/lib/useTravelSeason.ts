import { useCallback, useSyncExternalStore } from "react";
import {
  getTravelDates,
  getTravelSeasonChoice,
  setTravelSeasonChoice,
  TRAVEL_SEASON_EVENT,
} from "@/lib/storage";
import { resolveTravelSeason, type SeasonSource } from "@/lib/seasonalStrategy";
import { toIsoDateString } from "@/lib/utils";
import type { Season } from "@/types/domain";

function subscribe(onChange: () => void) {
  window.addEventListener(TRAVEL_SEASON_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(TRAVEL_SEASON_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// A string, so React can compare snapshots without new objects each render.
function snapshot(): string {
  const { season, source } = resolveTravelSeason({
    chosen: getTravelSeasonChoice(),
    travelFrom: getTravelDates()?.from ?? null,
    today: toIsoDateString(new Date()),
  });
  return `${season}|${source}`;
}

/**
 * The season the homepage follows, and a way to pick another. Before the page
 * is live in the browser it reports spring with no source, as before.
 */
export function useTravelSeason(serverSeason: Season = "spring"): {
  season: Season;
  source: SeasonSource | null;
  choose: (season: Season) => void;
} {
  const value = useSyncExternalStore(subscribe, snapshot, () => `${serverSeason}|`);
  const [season, source] = value.split("|") as [Season, SeasonSource | ""];
  const choose = useCallback((next: Season) => setTravelSeasonChoice(next), []);
  return { season, source: source || null, choose };
}

import {
  getRecommendedSeasonsForMonth,
  getSeasonSuitability,
} from "@/lib/availability";
import { isCircuit } from "@/lib/publicCatalogue";
import { pickForSeason } from "@/lib/seasonPicks";
import { SEASONS, type DepartureHubSlug, type Season, type Tour } from "@/types/domain";

/**
 * What a season puts first. This is marketing emphasis only: every trip keeps
 * its own operating months, and nothing here opens or closes a departure.
 *
 * - excursions: summer, when guests stay at a hotel and want days out.
 * - journeys: autumn and winter, the season for circuits and the Sahara.
 * - balanced: spring, culture and nature with a few circuits.
 */
export type SeasonFocus = "excursions" | "balanced" | "journeys";

export function getSeasonFocus(season: Season): SeasonFocus {
  if (season === "summer" || season === "peak-summer") return "excursions";
  if (season === "autumn" || season === "winter") return "journeys";
  return "balanced";
}

export type SeasonSource = "chosen" | "dates" | "today" | "default";

/**
 * The season the homepage shows. A season someone picked comes first, then
 * the dates of their holiday, then today's date.
 */
export function resolveTravelSeason({
  chosen,
  travelFrom,
  today,
}: {
  chosen: string | null;
  travelFrom: string | null;
  today: string | null;
}): { season: Season; source: SeasonSource } {
  if (chosen && (SEASONS as readonly string[]).includes(chosen)) {
    return { season: chosen as Season, source: "chosen" };
  }
  const fromDate = (iso: string | null) =>
    iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)
      ? getRecommendedSeasonsForMonth(Number(iso.slice(5, 7)))[0] ?? null
      : null;
  const dated = fromDate(travelFrom);
  if (dated) return { season: dated, source: "dates" };
  const now = fromDate(today);
  if (now) return { season: now, source: "today" };
  return { season: "spring", source: "default" };
}

/** Circuits that suit a season, one from each length band before a second. */
export function pickCircuitsForSeason(
  circuits: Tour[],
  season: Season,
  city: DepartureHubSlug,
  count: number,
): Tour[] {
  const ideal = circuits
    .filter(
      (tour) =>
        isCircuit(tour) &&
        tour.departureCitySlugs.includes(city) &&
        getSeasonSuitability(tour, season, city) === "ideal",
    )
    .sort((a, b) => b.durationDays - a.durationDays);
  const band = (tour: Tour) =>
    tour.durationDays >= 8 ? 0 : tour.durationDays >= 5 ? 1 : 2;
  const picks: Tour[] = [];
  for (const wanted of [0, 1, 2]) {
    const first = ideal.find((tour) => band(tour) === wanted);
    if (first) picks.push(first);
  }
  for (const tour of ideal) {
    if (!picks.includes(tour)) picks.push(tour);
  }
  return picks.slice(0, count);
}

/**
 * The four trips the homepage puts forward for a season: excursions in
 * summer, circuits first in autumn and winter, an even mix in spring.
 */
export function pickSeasonalTrips(
  excursions: Tour[],
  circuits: Tour[],
  season: Season,
  city: DepartureHubSlug,
  count = 4,
): Tour[] {
  const focus = getSeasonFocus(season);
  const journeys =
    focus === "excursions"
      ? []
      : pickCircuitsForSeason(
          circuits,
          season,
          city,
          focus === "journeys" ? count - 1 : Math.floor(count / 2),
        );
  const days = pickForSeason(excursions, season, city, count).filter(
    (tour) => !journeys.includes(tour),
  );
  return [...journeys, ...days].slice(0, count);
}

import {
  getRecommendedSeasonsForMonth,
  getSeasonSuitability,
} from "@/lib/availability";
import { isCircuitSeasonMonth } from "@/lib/circuitSeason";
import { isCircuit } from "@/lib/publicCatalogue";
import { pickForSeason } from "@/lib/seasonPicks";
import { SEASONS, type DepartureHubSlug, type Season, type Tour } from "@/types/domain";

/**
 * What a season puts first. This is marketing emphasis only: every trip keeps
 * its own operating months, and nothing here opens or closes a departure.
 *
 * Circuits run only from November to April, so a known month decides first:
 * - journeys: November to April, the season for circuits, culture and the Sahara.
 * - excursions: May to October, when guests stay at a hotel and want days out,
 *   with the two-day Sahara trips that still run then.
 * Without a month (a season tab someone picked), winter is journeys, summer is
 * excursions, and spring and autumn, which straddle the change, are balanced.
 */
export type SeasonFocus = "excursions" | "balanced" | "journeys";

export function getSeasonFocus(season: Season, month?: number | null): SeasonFocus {
  if (month && Number.isInteger(month) && month >= 1 && month <= 12) {
    return isCircuitSeasonMonth(month) ? "journeys" : "excursions";
  }
  if (season === "summer" || season === "peak-summer") return "excursions";
  if (season === "winter") return "journeys";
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
}): { season: Season; source: SeasonSource; month: number | null } {
  if (chosen && (SEASONS as readonly string[]).includes(chosen)) {
    return { season: chosen as Season, source: "chosen", month: null };
  }
  const monthOf = (iso: string | null) =>
    iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? Number(iso.slice(5, 7)) : null;
  const fromDate = (iso: string | null) => {
    const month = monthOf(iso);
    return month ? getRecommendedSeasonsForMonth(month)[0] ?? null : null;
  };
  const dated = fromDate(travelFrom);
  if (dated) return { season: dated, source: "dates", month: monthOf(travelFrom) };
  const now = fromDate(today);
  if (now) return { season: now, source: "today", month: monthOf(today) };
  return { season: "spring", source: "default", month: null };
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
 * The four trips the homepage puts forward: circuits first from November to
 * April; from May to October, days out from the hotel with a two-day Sahara
 * trip among them; an even mix when only a straddling season is known.
 */
export function pickSeasonalTrips(
  excursions: Tour[],
  circuits: Tour[],
  season: Season,
  city: DepartureHubSlug,
  count = 4,
  month: number | null = null,
): Tour[] {
  const focus = getSeasonFocus(season, month);
  const journeys =
    focus === "excursions"
      ? []
      : pickCircuitsForSeason(
          circuits,
          season,
          city,
          focus === "journeys" ? count - 1 : Math.floor(count / 2),
        );
  const days = pickForSeason(excursions, season, city, count + 4).filter(
    (tour) => !journeys.includes(tour),
  );
  if (focus === "excursions") {
    const shown = days.slice(0, count);
    // The two-day Sahara trips run all summer (with a heat note), unlike circuits.
    const sahara =
      days.find((tour) => tour.durationDays === 2) ??
      excursions.find(
        (tour) =>
          tour.durationDays === 2 &&
          tour.departureCitySlugs.includes(city) &&
          getSeasonSuitability(tour, month ?? season, city) !== "out-of-season",
      );
    if (sahara && !shown.includes(sahara)) {
      return [...shown.slice(0, 1), sahara, ...shown.slice(1)].slice(0, count);
    }
  }
  return [...journeys, ...days].slice(0, count);
}

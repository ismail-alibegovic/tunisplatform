import { getSeasonSuitability, isTourAvailableInSeason } from "@/lib/availability";
import type { DepartureHubSlug, Season, Tour } from "@/types/domain";

/**
 * Trips to put first in a season: those that suit it best, starting with the
 * ones that suit little else, and one of each kind before a second of any. Trips that are merely
 * comfortable fill the gaps; those in strong heat are never put forward.
 */
export function pickForSeason(
  tours: Tour[],
  season: Season,
  city: DepartureHubSlug,
  count = 4,
): Tour[] {
  const ideal = tours
    .filter(
      (tour) =>
        tour.departureCitySlugs.includes(city) &&
        getSeasonSuitability(tour, season, city) === "ideal",
    )
    .sort(
      (a, b) =>
        a.recommendedSeasons.length - b.recommendedSeasons.length ||
        (a.featuredPriority ?? 50) - (b.featuredPriority ?? 50),
    );
  const picks: Tour[] = [];
  for (const tour of ideal) {
    if (!picks.some((p) => p.category === tour.category)) picks.push(tour);
  }
  for (const tour of ideal) {
    if (!picks.includes(tour)) picks.push(tour);
  }
  for (const tour of tours) {
    if (picks.length >= count) break;
    if (
      tour.departureCitySlugs.includes(city) &&
      getSeasonSuitability(tour, season, city) === "available"
    ) {
      picks.push(tour);
    }
  }
  return picks.slice(0, count);
}

/** How many trips from this town are closed, or run in strong heat, in a season. */
export function countSeasonLimits(
  tours: Tour[],
  season: Season,
  city: DepartureHubSlug,
): { resting: number; heat: number } {
  const local = tours.filter((t) => t.departureCitySlugs.includes(city));
  return {
    resting: local.filter((t) => !isTourAvailableInSeason(t, season, city))
      .length,
    heat: local.filter(
      (t) => getSeasonSuitability(t, season, city) === "heat-caution",
    ).length,
  };
}

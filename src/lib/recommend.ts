import { isDateAvailableForTour, isTourAvailableInSeason } from "@/lib/availability";
import { tourServesRegion } from "@/lib/hubRegion";
import { getStartingPriceForTour } from "@/lib/pricing";
import { getPublicDuration } from "@/lib/publicCatalogue";
import type { DepartureHubSlug, Season, Tour } from "@/types/domain";

export interface RecommendContext {
  city: DepartureHubSlug;
  /** Chosen travel date, if there is one. */
  date?: string;
  /** Season to fit when there is no date. */
  season?: Season;
  /** Excursions this visitor saved or opened, as a light sign of taste. */
  liked?: readonly Tour[];
}

export type RecommendReason =
  | { kind: "place"; placeId: string }
  | { kind: "date" }
  | { kind: "length" }
  | { kind: "price" };

export interface Recommendation {
  tour: Tour;
  score: number;
  /** Strongest first. Each one is a fact the visitor can check. */
  reasons: RecommendReason[];
}

const categoriesOf = (tour: Tour) => [tour.category, ...tour.secondaryCategories];

/**
 * Orders other excursions by what they share with this one and how well they
 * fit the visitor's town, date and budget. It knows nothing about popularity
 * or reviews, because there is no such data.
 */
export function recommendTours(
  base: Tour,
  candidates: readonly Tour[],
  context: RecommendContext,
  /** Places each excursion stops at, by slug. */
  places: Readonly<Record<string, readonly string[]>> = {},
  limit = 3,
): Recommendation[] {
  const priceOf = (tour: Tour) =>
    getStartingPriceForTour(tour, context.city).amount;
  const basePrice = priceOf(base);
  const baseDuration = getPublicDuration(base);
  const basePlaces = new Set(places[base.slug]);
  const tastes = new Set(
    (context.liked ?? [])
      .filter((tour) => tour.slug !== base.slug)
      .flatMap(categoriesOf),
  );

  return candidates
    // Djerba and the mainland are never suggested to each other's guests.
    .filter((tour) => tour.slug !== base.slug && tourServesRegion(tour, context.city))
    .map((tour): Recommendation => {
      const reasons: RecommendReason[] = [];
      let score = 0;

      if (!tour.departureCitySlugs.includes(context.city)) score -= 8;

      if (context.date) {
        if (isDateAvailableForTour(tour, context.date, context.city).available) {
          score += 2;
          reasons.push({ kind: "date" });
        } else {
          score -= 6;
        }
      } else if (
        context.season &&
        !isTourAvailableInSeason(tour, context.season, context.city)
      ) {
        score -= 4;
      }

      const shared = (places[tour.slug] ?? []).filter((id) => basePlaces.has(id));
      if (shared.length > 0) {
        score += Math.min(shared.length, 2) * 1.5;
        reasons.push({ kind: "place", placeId: shared[0] });
      }

      if (tour.category === base.category) score += 3;
      score += tour.secondaryCategories.filter((c) =>
        categoriesOf(base).includes(c),
      ).length;
      if (categoriesOf(tour).some((c) => tastes.has(c))) score += 1;

      if (getPublicDuration(tour) === baseDuration) {
        score += 2;
        reasons.push({ kind: "length" });
      }

      const price = priceOf(tour);
      if (
        basePrice !== null &&
        price !== null &&
        Math.abs(price - basePrice) <= basePrice * 0.25
      ) {
        score += 1.5;
        reasons.push({ kind: "price" });
      }

      return { tour, score, reasons };
    })
    .sort((a, b) => b.score - a.score || a.tour.title.localeCompare(b.tour.title))
    .slice(0, limit);
}

/** The places an excursion stops at, in order and without repeats. */
export function getPlaceIds(tour: Pick<Tour, "checkpoints">): string[] {
  return [
    ...new Set(tour.checkpoints.flatMap((cp) => cp.attractionId ?? [])),
  ];
}

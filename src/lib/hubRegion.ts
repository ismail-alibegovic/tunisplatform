import type { DepartureHubSlug, Tour } from "@/types/domain";

/**
 * Djerba is an island several hundred kilometres from the mainland towns, and
 * no transfer between the two is offered. Trips from the island and from the
 * mainland are therefore never offered, recommended or planned together.
 * See docs/DJERBA-SUPPLIER-RESEARCH.md.
 */
export const ISLAND_HUB = "djerba" satisfies DepartureHubSlug;

export type HubRegion = "island" | "mainland";

export const hubRegion = (slug: string): HubRegion =>
  slug === ISLAND_HUB ? "island" : "mainland";

export const isSameRegion = (a: string, b: string): boolean =>
  hubRegion(a) === hubRegion(b);

/** Whether a tour picks up guests anywhere in the region of this town. */
export const tourServesRegion = (tour: Pick<Tour, "departureCitySlugs">, city: string): boolean =>
  tour.departureCitySlugs.some((slug) => isSameRegion(slug, city));

/** The island with the causeway, in degrees. */
const onIsland = ([lat, lng]: readonly [number, number]): boolean =>
  lat > 33.6 && lat < 33.95 && lng > 10.7 && lng < 11.1;

export const OFFER_GROUPS = ["island", "days", "journeys"] as const;
export type OfferGroup = (typeof OFFER_GROUPS)[number];

/** Where a trip from Djerba belongs on its page: on the island, a day away, or with nights away. */
export function offerGroup(tour: Pick<Tour, "durationDays" | "checkpoints">): OfferGroup {
  if (tour.durationDays > 1) return "journeys";
  return tour.checkpoints.every((stop) => onIsland(stop.coordinates)) ? "island" : "days";
}

/** A tour that only leaves from the island. */
export const isIslandTour = (tour: Pick<Tour, "departureCitySlugs">): boolean =>
  tour.departureCitySlugs.length > 0 &&
  tour.departureCitySlugs.every((slug) => hubRegion(slug) === "island");

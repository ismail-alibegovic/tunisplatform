import { HALF_DAY_MAX_HOURS } from "@/lib/dayline";
import type { Collection, Tour } from "@/types/domain";

export const PUBLIC_DURATIONS = ["half-day", "full-day", "two-day"] as const;
export type PublicDuration = (typeof PUBLIC_DURATIONS)[number];

export function getPublicDuration(tour: Tour): PublicDuration | null {
  if (tour.durationDays === 2 && tour.category === "sahara-desert") {
    return "two-day";
  }
  if (tour.durationDays !== 1) return null;
  return tour.durationHours <= HALF_DAY_MAX_HOURS ? "half-day" : "full-day";
}

/** Circuits run three days or more. They live apart from the short excursions. */
export const CIRCUIT_MIN_DAYS = 3;

export function isCircuit(tour: Pick<Tour, "durationDays">): boolean {
  return tour.durationDays >= CIRCUIT_MIN_DAYS;
}

/** Excursions and circuits have their own pages, so links ask for the path. */
export function getTourPath(tour: Pick<Tour, "slug" | "durationDays">): string {
  return `${isCircuit(tour) ? "/circuits" : "/tours"}/${tour.slug}`;
}

export function getPublicCollections<T extends Collection>(
  collections: T[],
  tours: Tour[],
): T[] {
  const slugs = new Set(tours.map((tour) => tour.slug));
  return collections
    .map((collection) => ({
      ...collection,
      items: collection.items.filter((item) => slugs.has(item.tourSlug)),
    }))
    .filter((collection) => collection.items.length > 0);
}

import type { CircuitSummary } from "@/components/journeys/CircuitCard";
import { getTourPath } from "@/lib/publicCatalogue";
import type { Tour } from "@/types/domain";

/** Brighter covers than the first record photo, from the route's own pictures. */
const COVERS: Record<string, string> = {
  "five-day-star-wars-unesco-grand-tunisia-circuit":
    "tataouine-ksar-ouled-soltane",
  "seven-day-north-to-south-grand-circuit": "sidi-bou-said-rooftops",
};

export function getCircuitCover(tour: Tour): Tour["images"][number] {
  return (
    tour.images.find(({ id }) => id === COVERS[tour.slug]) ??
    tour.images.find(({ isPrimary }) => isPrimary) ??
    tour.images[0]
  );
}

/** The lowest adult price for one tier across the six towns. */
function lowest(tour: Tour, tourType: "group" | "private"): number | null {
  const prices = tour.departureOptions
    .filter((option) => option.isAvailable)
    .flatMap((option) => option.variants)
    .filter((variant) => variant.tourType === tourType)
    .flatMap(({ priceRule }) =>
      priceRule.basis !== "on-request" && priceRule.adultPrice
        ? [priceRule.adultPrice]
        : [],
    );
  return prices.length > 0 ? Math.min(...prices) : null;
}

export function toCircuitSummary(tour: Tour): CircuitSummary {
  const photo = getCircuitCover(tour);
  return {
    slug: tour.slug,
    path: getTourPath(tour),
    title: tour.title,
    subtitle: tour.subtitle,
    days: tour.durationDays,
    route: tour.destinationRegion,
    standard: lowest(tour, "group"),
    vip: lowest(tour, "private"),
    photo: { src: photo.src, alt: photo.alt },
  };
}

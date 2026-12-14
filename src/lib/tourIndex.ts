import type { Tour } from "@/types/domain";

/**
 * Tours cut down to what search needs: prices, dates, seasons and a cover photo.
 * The long text goes, so the client can run the same search as the catalogue
 * and show the same number of results. Equal calendars share one object, which
 * React then sends once.
 */
export function toTourIndex(tours: Tour[]): Tour[] {
  const seen = new Map<string, unknown>();
  const share = <T>(value: T): T => {
    const key = JSON.stringify(value);
    if (!seen.has(key)) seen.set(key, value);
    return seen.get(key) as T;
  };
  return tours.map((tour) => ({
    ...tour,
    summary: "",
    editorialDescription: "",
    highlights: [],
    included: [],
    excluded: [],
    goodToKnow: [],
    checkpoints: [],
    optionalExtras: [],
    cancellationPolicy: "",
    sourceUrls: [],
    faqs: [],
    images: [tour.images.find((i) => i.isPrimary) ?? tour.images[0]],
    departureOptions: tour.departureOptions.map((option) => ({
      citySlug: option.citySlug,
      cityName: option.cityName,
      isAvailable: option.isAvailable,
      schedule: share(option.schedule),
      availability: share(option.availability),
      pickupLocationIds: [],
      variants: option.variants.map(({ id, tourType, priceRule }) => ({
        id,
        tourType,
        title: "",
        description: "",
        vehicleLabel: "",
        languages: [],
        priceRule: share({ ...priceRule, id: "", priceNote: undefined }),
      })),
    })),
  }));
}

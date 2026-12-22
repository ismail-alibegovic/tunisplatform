import own from "../../data/excursions.json";
import supplier from "../../data/tours-sans-soucis.json";
import sources from "../../data/tours-sans-soucis-sources.json";

// The offer as guests see it: our own trips and the supplier's, without the
// listings kept out of it.
const excluded = new Set(
  sources.listings.filter((listing) => listing.stage === "excluded").map((listing) => listing.listingId),
);
const facts = (tour: { slug: string; durationDays: number; departureCitySlugs: string[] }) => ({
  slug: tour.slug,
  durationDays: tour.durationDays,
  departureCitySlugs: tour.departureCitySlugs,
});

export const OFFER = [
  ...own.map(facts),
  ...supplier.map(facts).filter((tour) => !excluded.has(tour.slug.match(/-(t\d+)$/)?.[1] ?? "")),
];
/** Three days and more is a Circuit, with its own pages; shorter is an excursion. */
export const CIRCUITS = OFFER.filter((tour) => tour.durationDays >= 3);
export const EXCURSIONS = OFFER.filter((tour) => tour.durationDays < 3);
export const isIslandOnly = (tour: { departureCitySlugs: string[] }) =>
  tour.departureCitySlugs.every((city) => city === "djerba");

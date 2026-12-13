import { HALF_DAY_MAX_HOURS } from "@/lib/dayline";
import {
  getActiveCountries,
  getAllCountries,
  getCountryBySlug,
  getRegionsForCountry,
} from "@/config/countries";
import type { DepartureHubMeta } from "@/config/navigation";
import {
  isDateAvailableForTour,
  isTourAvailableInSeason,
} from "@/lib/availability";
import { getStartingPriceForTour } from "@/lib/pricing";
import type {
  Collection,
  CountryDefinition,
  DepartureCity,
  DepartureHubSlug,
  ExperienceCategorySlug,
  PickupLocation,
  SeasonFilter,
  Tour,
  TourType,
} from "@/types/domain";

export { getActiveCountries, getAllCountries, getCountryBySlug, getRegionsForCountry };

export type TourSortOption =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "duration-asc"
  | "duration-desc";

export interface TourFilterCriteria {
  query?: string;
  countrySlug?: string;
  departureCity?: DepartureHubSlug | "all";
  category?: ExperienceCategorySlug | "all";
  season?: SeasonFilter;
  date?: string;
  tourType?: TourType | "all";
  durationBucket?: "half-day" | "full-day" | "multi-day" | "all";
  maxPriceEur?: number;
  familyFriendlyOnly?: boolean;
  sortBy?: TourSortOption;
}

export interface CatalogDataset {
  countries?: CountryDefinition[];
  tours: Tour[];
  collections: Collection[];
  departureCities: DepartureCity[];
  pickupLocations: PickupLocation[];
}

export interface CatalogService {
  getActiveCountries(): CountryDefinition[];
  getCountryBySlug(slug: string): CountryDefinition | undefined;
  getRegionsForCountry(countrySlug: string): DepartureHubMeta[];
  getAllTours(): Tour[];
  getFeaturedTours(limit?: number): Tour[];
  getTourBySlug(slug: string): Tour | undefined;
  filterTours(criteria: TourFilterCriteria): Tour[];
  getToursByDepartureCity(citySlug: DepartureHubSlug): Tour[];
  getToursByCategory(categorySlug: ExperienceCategorySlug): Tour[];
  getRelatedTours(tourSlug: string, limit?: number): Tour[];
  getAllCollections(): Collection[];
  getCollectionBySlug(slug: string): Collection | undefined;
  getAllDepartureCities(): DepartureCity[];
  getDepartureCityBySlug(slug: DepartureHubSlug): DepartureCity | undefined;
  getPickupLocationsForCity(citySlug: DepartureHubSlug): PickupLocation[];
}

function matchesDurationBucket(
  tour: Tour,
  bucket: TourFilterCriteria["durationBucket"],
): boolean {
  if (!bucket || bucket === "all") return true;
  if (bucket === "multi-day") return tour.durationDays >= 2;
  if (bucket === "half-day") {
    return tour.durationDays === 1 && tour.durationHours <= HALF_DAY_MAX_HOURS;
  }
  return tour.durationDays === 1 && tour.durationHours > HALF_DAY_MAX_HOURS;
}

export function filterAndSortTours(
  tours: Tour[],
  criteria: TourFilterCriteria = {},
): Tour[] {
  const normalizedQuery = criteria.query?.trim().toLowerCase() ?? "";
  const cityFilter =
    criteria.departureCity && criteria.departureCity !== "all"
      ? criteria.departureCity
      : undefined;

  const filtered = tours.filter((tour) => {
    if (
      criteria.countrySlug &&
      (tour.countrySlug ?? "tunisia") !== criteria.countrySlug
    ) {
      return false;
    }

    if (cityFilter && !tour.departureCitySlugs.includes(cityFilter)) {
      return false;
    }

    if (
      criteria.category &&
      criteria.category !== "all" &&
      tour.category !== criteria.category &&
      !tour.secondaryCategories.includes(criteria.category)
    ) {
      return false;
    }

    if (
      criteria.season &&
      criteria.season !== "all" &&
      !isTourAvailableInSeason(tour, criteria.season, cityFilter)
    ) {
      return false;
    }

    if (criteria.date) {
      const check = isDateAvailableForTour(tour, criteria.date, cityFilter);
      if (!check.available) {
        return false;
      }
    }

    if (
      criteria.tourType &&
      criteria.tourType !== "all" &&
      !tour.tourTypes.includes(criteria.tourType)
    ) {
      return false;
    }

    if (!matchesDurationBucket(tour, criteria.durationBucket)) {
      return false;
    }

    if (criteria.familyFriendlyOnly && !tour.familyFriendly) {
      return false;
    }

    if (criteria.maxPriceEur !== undefined) {
      const startPrice = getStartingPriceForTour(tour, cityFilter);
      if (
        !startPrice.isOnRequest &&
        startPrice.amount !== null &&
        startPrice.amount > criteria.maxPriceEur
      ) {
        return false;
      }
    }

    if (normalizedQuery) {
      const haystack = [
        tour.title,
        tour.subtitle,
        tour.destinationRegion,
        tour.summary,
        ...tour.highlights,
        ...tour.departureCitySlugs,
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  const sortBy = criteria.sortBy ?? "featured";
  return [...filtered].sort((a, b) => {
    if (sortBy === "duration-asc") {
      return (
        a.durationDays * 24 +
        a.durationHours -
        (b.durationDays * 24 + b.durationHours)
      );
    }
    if (sortBy === "duration-desc") {
      return (
        b.durationDays * 24 +
        b.durationHours -
        (a.durationDays * 24 + a.durationHours)
      );
    }
    if (sortBy === "price-asc" || sortBy === "price-desc") {
      const priceA = getStartingPriceForTour(a, cityFilter).amount ?? 999999;
      const priceB = getStartingPriceForTour(b, cityFilter).amount ?? 999999;
      return sortBy === "price-asc" ? priceA - priceB : priceB - priceA;
    }

    // Default: featured priority first, then Monastir primary hub priority
    const featA = a.featured ? (a.featuredPriority ?? 50) : 999;
    const featB = b.featured ? (b.featuredPriority ?? 50) : 999;
    if (featA !== featB) return featA - featB;
    return a.title.localeCompare(b.title);
  });
}

export function createCatalogService(dataset: CatalogDataset): CatalogService {
  return {
    getActiveCountries: () =>
      (dataset.countries ?? getAllCountries()).filter(
        (c) => c.status === "active",
      ),

    getCountryBySlug: (slug) =>
      (dataset.countries ?? getAllCountries()).find(
        (c) => c.slug === slug.trim().toLowerCase(),
      ),

    getRegionsForCountry: (countrySlug) => getRegionsForCountry(countrySlug),

    getAllTours: () => dataset.tours,

    getFeaturedTours: (limit = 6) =>
      filterAndSortTours(
        dataset.tours.filter((t) => t.featured),
        { sortBy: "featured" },
      ).slice(0, limit),

    getTourBySlug: (slug) => dataset.tours.find((t) => t.slug === slug),

    filterTours: (criteria) => filterAndSortTours(dataset.tours, criteria),

    getToursByDepartureCity: (citySlug) =>
      filterAndSortTours(dataset.tours, {
        departureCity: citySlug,
        sortBy: "featured",
      }),

    getToursByCategory: (categorySlug) =>
      filterAndSortTours(dataset.tours, {
        category: categorySlug,
        sortBy: "featured",
      }),

    getRelatedTours: (tourSlug, limit = 3) => {
      const target = dataset.tours.find((t) => t.slug === tourSlug);
      if (!target) return dataset.tours.slice(0, limit);
      return dataset.tours
        .filter((t) => t.slug !== tourSlug)
        .sort((a, b) => {
          const aScore =
            (a.category === target.category ? 2 : 0) +
            (a.departureCitySlugs.some((c) =>
              target.departureCitySlugs.includes(c),
            )
              ? 1
              : 0);
          const bScore =
            (b.category === target.category ? 2 : 0) +
            (b.departureCitySlugs.some((c) =>
              target.departureCitySlugs.includes(c),
            )
              ? 1
              : 0);
          return bScore - aScore;
        })
        .slice(0, limit);
    },

    getAllCollections: () => dataset.collections,

    getCollectionBySlug: (slug) =>
      dataset.collections.find((c) => c.slug === slug),

    getAllDepartureCities: () => dataset.departureCities,

    getDepartureCityBySlug: (slug) =>
      dataset.departureCities.find((city) => city.slug === slug),

    getPickupLocationsForCity: (citySlug) =>
      dataset.pickupLocations.filter((loc) => loc.citySlug === citySlug),
  };
}

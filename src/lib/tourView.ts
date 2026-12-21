import type { ActiveLocale } from "@/config/locales";
import { getStartingPriceForTour } from "@/lib/pricing";
import type {
  DepartureHubSlug,
  ExperienceCategorySlug,
  Season,
  Tour,
  TourType,
} from "@/types/domain";

export interface TourViewDeparture {
  /** Missing when the guide confirms the times. */
  out?: string;
  back?: string;
  /** Lowest adult price per option; null means price on request. */
  standard: number | null;
  vip: number | null;
  hasStandard: boolean;
  hasVip: boolean;
}

/** The slice of a tour that teasers need, small enough to send to the client. */
export interface TourView {
  slug: string;
  title: string;
  subtitle: string;
  category: ExperienceCategorySlug;
  secondaryCategories: ExperienceCategorySlug[];
  durationHours: number;
  durationDays: number;
  primaryCity: DepartureHubSlug;
  cities: DepartureHubSlug[];
  seasons: Season[];
  image: { src: string; alt: string };
  departures: Partial<Record<DepartureHubSlug, TourViewDeparture>>;
}

function lowestPrice(
  tour: Tour,
  city: DepartureHubSlug,
  tourType: TourType,
): { offered: boolean; amount: number | null } {
  const option = tour.departureOptions.find((o) => o.citySlug === city);
  const variants =
    option?.variants.filter((v) => v.tourType === tourType) ?? [];
  const amounts = variants
    .filter((v) => v.priceRule.basis === "per-person")
    .map((v) => v.priceRule.adultPrice)
    .filter((a): a is number => a !== null && a > 0);
  return {
    offered: variants.length > 0,
    amount: amounts.length > 0 ? Math.min(...amounts) : null,
  };
}

export function toTourView(tour: Tour): TourView {
  const cover = tour.images.find((i) => i.isPrimary) ?? tour.images[0];
  const departures: TourView["departures"] = {};
  for (const option of tour.departureOptions) {
    if (!option.isAvailable) continue;
    const standard = lowestPrice(tour, option.citySlug, "group");
    const vip = lowestPrice(tour, option.citySlug, "private");
    departures[option.citySlug] = {
      out: option.schedule.departureTime,
      back: option.schedule.returnTime,
      standard: standard.amount,
      vip: vip.amount,
      hasStandard: standard.offered,
      hasVip: vip.offered,
    };
  }
  return {
    slug: tour.slug,
    title: tour.title,
    subtitle: tour.subtitle,
    category: tour.category,
    secondaryCategories: tour.secondaryCategories,
    durationHours: tour.durationHours,
    durationDays: tour.durationDays,
    primaryCity: tour.primaryDepartureCity,
    cities: tour.departureCitySlugs,
    seasons: tour.availableSeasons,
    image: { src: cover.src, alt: cover.alt },
    departures,
  };
}

/** Starting price shown on a teaser: the cheapest option from this city. */
export function getViewPrice(
  view: TourView,
  city: DepartureHubSlug,
): number | null {
  const departure = view.departures[city];
  if (!departure) return null;
  const amounts = [departure.standard, departure.vip].filter(
    (a): a is number => a !== null,
  );
  return amounts.length > 0 ? Math.min(...amounts) : null;
}

/** Departure city to show: the traveller's own if served, else the tour's. */
export function resolveViewCity(
  view: TourView,
  preferred: DepartureHubSlug,
): DepartureHubSlug {
  return view.departures[preferred] ? preferred : view.primaryCity;
}

export function getTourStartAmount(
  tour: Tour,
  city: DepartureHubSlug,
  locale: ActiveLocale,
): number | null {
  const price = getStartingPriceForTour(tour, city, locale);
  return price.isOnRequest ? null : price.amount;
}

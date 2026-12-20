/**
 * The regional price list: one compact row per product, with the prices,
 * options, times and usual departure days from each town. Built on the server
 * from the catalogue (the same price rules as the booking flow) and filtered in
 * the browser by town, dates and tier.
 */
import { validateAvailabilityForDate } from "@/lib/availability";
import { pickupRangeFor } from "@/lib/djerbaPickup";
import { isCircuit } from "@/lib/publicCatalogue";
import { addDaysToIsoDate, parseIsoDate } from "@/lib/utils";
import type {
  DepartureHubSlug,
  Season,
  Tour,
  TourAvailability,
  TourVariant,
  VariantOption,
} from "@/types/domain";

export type PriceTier = "standard" | "vip";
export type PriceStatus = "client-confirmed" | "proposed" | "on-request";

export interface TierPrices {
  /** Lowest adult price per person; null when this tier is on request here. */
  from: number | null;
  /** The options with their own price (with or without a meal, hotel or camp night). */
  options: { option: VariantOption; title: string; price: number }[];
  status: PriceStatus | null;
  /** Guide languages listed for this tier (English names; shown per locale). */
  languages: string[];
}

export interface CityEntry {
  departure: string;
  back: string;
  /**
   * Djerba excursions with an operator timetable: the earliest and latest hotel
   * pickup, per session. Their departure and back times are not shown.
   */
  hotelPickup?: { from: string; to: string; session: "morning" | "afternoon" | null }[];
  availability: TourAvailability;
  standard: TierPrices | null;
  vip: TierPrices | null;
}

export interface PriceListRow {
  slug: string;
  title: string;
  /** Localized path without the locale prefix: /tours/... or /circuits/... */
  path: string;
  circuit: boolean;
  durationHours: number;
  durationDays: number;
  seasons?: Season[];
  months?: number[];
  unconfirmed: boolean;
  cities: Partial<Record<DepartureHubSlug, CityEntry>>;
}

/** A competitive price proposal (preview only; never used for booking totals). */
export interface ProposedPrice {
  slug: string;
  city: DepartureHubSlug;
  tier: PriceTier;
  option: VariantOption | null;
  current: number;
  proposed: number;
}

const TOUR_TYPE: Record<PriceTier, TourVariant["tourType"]> = { standard: "group", vip: "private" };

function tierPrices(variants: TourVariant[], tier: PriceTier): TierPrices | null {
  const inTier = variants.filter((v) => v.tourType === TOUR_TYPE[tier]);
  if (inTier.length === 0) return null;
  const priced = inTier.filter(
    (v) => v.priceRule.basis === "per-person" && (v.priceRule.adultPrice ?? 0) > 0,
  );
  const languages = [...new Set(inTier.flatMap((v) => v.languages))];
  if (priced.length === 0) {
    return { from: null, options: [], status: "on-request", languages };
  }
  const prices = priced.map((v) => v.priceRule.adultPrice!);
  const cheapest = priced[prices.indexOf(Math.min(...prices))];
  return {
    from: Math.min(...prices),
    options: priced
      .filter((v) => v.option)
      .map((v) => ({ option: v.option!, title: v.title, price: v.priceRule.adultPrice! }))
      .sort((a, b) => a.price - b.price),
    status: cheapest.priceRule.priceStatus ?? null,
    languages,
  };
}

/** Only the fields the availability check reads. */
function trimAvailability(a: TourAvailability): TourAvailability {
  return {
    availableDaysOfWeek: a.availableDaysOfWeek,
    blackoutDates: a.blackoutDates,
    dateExceptions: a.dateExceptions,
    seasonStart: a.seasonStart,
    seasonEnd: a.seasonEnd,
    availableSeasons: a.availableSeasons,
    operatingMonths: a.operatingMonths,
    minAdvanceHours: a.minAdvanceHours,
    maxAdvanceDays: a.maxAdvanceDays,
    instantConfirmation: a.instantConfirmation,
    availabilityStatusOverride: a.availabilityStatusOverride,
  };
}

export function buildPriceListRows(tours: Tour[]): PriceListRow[] {
  return tours.map((tour) => {
    const circuit = isCircuit(tour);
    const cities: PriceListRow["cities"] = {};
    for (const option of tour.departureOptions) {
      if (!option.isAvailable) continue;
      const standard = tierPrices(option.variants, "standard");
      const vip = tierPrices(option.variants, "vip");
      if (!standard && !vip) continue;
      const hotelPickup = !circuit ? pickupRangeFor(tour.slug) : [];
      cities[option.citySlug] = {
        // Circuits have no fixed clock times: the guide arranges them.
        departure: circuit ? "" : option.schedule.departureTime,
        back: circuit ? "" : option.schedule.returnTime,
        ...(hotelPickup.length > 0 && option.citySlug === "djerba" ? { hotelPickup } : {}),
        availability: trimAvailability(option.availability),
        standard,
        vip,
      };
    }
    return {
      slug: tour.slug,
      title: tour.title,
      path: circuit ? `/circuits/${tour.slug}` : `/tours/${tour.slug}`,
      circuit,
      durationHours: tour.durationHours,
      durationDays: tour.durationDays,
      seasons: tour.availableSeasons,
      months: tour.operatingMonths,
      unconfirmed: tour.confirmationStatus === "sample-unconfirmed",
      cities,
    };
  });
}

/** The ISO dates from `from` to `to` inclusive, at most `max` of them. */
export function datesBetween(from: string, to: string, max = 62): string[] {
  const dates: string[] = [];
  let current: string | null = from;
  while (current && current <= to && dates.length < max) {
    dates.push(current);
    current = addDaysToIsoDate(current, 1);
  }
  return dates;
}

/** Day of the week of an ISO date, 0 = Sunday (as in the catalogue data). */
export const weekdayOf = (isoDate: string): number => parseIsoDate(isoDate)?.getDay() ?? -1;

/** Monday first, as the weekly schedule is printed. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/**
 * The dates in the list on which this product leaves from this town, by the
 * same rules as the booking calendar (season, weekdays, notice, closures).
 */
export function departureDates(
  row: PriceListRow,
  entry: CityEntry,
  dates: string[],
  referenceDate: Date,
): string[] {
  const onRequest = [entry.standard, entry.vip].every((tier) => !tier || tier.from === null);
  return dates.filter(
    (date) =>
      validateAvailabilityForDate({
        availability: entry.availability,
        date,
        referenceDate,
        availableSeasons: row.seasons,
        operatingMonths: row.months,
        isOnRequest: onRequest,
        isUnconfirmed: row.unconfirmed,
        durationDays: row.durationDays,
      }).available,
  );
}

export const proposalKey = (slug: string, city: string, tier: PriceTier, option: VariantOption | null) =>
  `${slug}|${city}|${tier}|${option ?? ""}`;

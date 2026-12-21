import { getPublicDuration } from "@/lib/publicCatalogue";
import {
  getNextAvailableDates,
  getSeasonSuitability,
  isDateAvailableForTour,
  isTourAvailableInSeason,
  SEASON_SUITABILITY_RANK,
  type AvailabilityResult,
  type SeasonSuitability,
} from "@/lib/availability";
import {
  getHolidayDays,
  type CatalogueSeasonFilter,
  type DurationFilter,
  type InitialCatalogueFilters,
  type SortOption,
} from "@/components/tours/catalogueFilters";
import type { ActiveLocale } from "@/config/locales";
import { isBackBy } from "@/lib/dayline";
import { localizeAvailabilityResult } from "@/lib/i18n/formatting";
import { getStartingPriceForTour } from "@/lib/pricing";
import { matchesPick } from "@/lib/themes";
import { addDaysToIsoDate, parseIsoDate } from "@/lib/utils";
import { SEASONS, type DepartureHubSlug, type Tour } from "@/types/domain";

/** Everything that narrows the catalogue; sort and view only arrange it. */
export type CatalogueFilters = Omit<InitialCatalogueFilters, "sort" | "view">;

/**
 * How well a trip fits the chosen date or season. Null when neither is set, so
 * cards stay quiet until the traveller has said when they are coming.
 */
export function getFilterSuitability(
  tour: Tour,
  filters: Pick<CatalogueFilters, "date" | "season" | "city">,
): SeasonSuitability | null {
  const city = filters.city !== "all" ? filters.city : undefined;
  if (filters.date) {
    return getSeasonSuitability(tour, Number(filters.date.slice(5, 7)), city);
  }
  if (
    filters.season === "all" ||
    filters.season === "year-round" ||
    filters.season === "off-season"
  ) {
    return null;
  }
  return getSeasonSuitability(tour, filters.season, city);
}

export function matchesDuration(tour: Tour, duration: DurationFilter): boolean {
  // Circuits have no length of their own here: only "any length" finds one.
  return duration === "all" || getPublicDuration(tour) === duration;
}

function matchesCatalogueSeason(
  tour: Tour,
  season: CatalogueSeasonFilter,
  activeCityFilter: DepartureHubSlug | undefined,
): boolean {
  if (season === "all") return true;
  if (season === "year-round") {
    return SEASONS.every((s) =>
      isTourAvailableInSeason(tour, s, activeCityFilter),
    );
  }
  if (season === "off-season") {
    return (["autumn", "winter", "spring"] as const).some((s) =>
      isTourAvailableInSeason(tour, s, activeCityFilter),
    );
  }
  return isTourAvailableInSeason(tour, season, activeCityFilter);
}

export function evaluateTourDateAvailability(
  tour: Tour,
  isoDate: string,
  city: DepartureHubSlug | "all",
  locale: ActiveLocale,
): AvailabilityResult {
  let rawResult: AvailabilityResult;
  if (city !== "all") {
    rawResult = isDateAvailableForTour(tour, isoDate, city);
  } else {
    const activeOptions = tour.departureOptions.filter((opt) => opt.isAvailable);
    if (activeOptions.length === 0) {
      rawResult = isDateAvailableForTour(tour, isoDate);
    } else {
      let bestUnavailable: AvailabilityResult | null = null;
      let foundAvailable: AvailabilityResult | null = null;
      for (const opt of activeOptions) {
        const res = isDateAvailableForTour(tour, isoDate, opt.citySlug);
        if (res.available) {
          foundAvailable = res;
          break;
        }
        if (
          !bestUnavailable ||
          res.status === "out-of-season" ||
          res.status === "sold-out"
        ) {
          bestUnavailable = res;
        }
      }
      rawResult =
        foundAvailable ??
        bestUnavailable ??
        isDateAvailableForTour(tour, isoDate);
    }
  }
  return localizeAvailabilityResult(rawResult, locale, isoDate);
}

export interface CatalogueEvaluation {
  availableTours: {
    tour: Tour;
    dateAvailability?: AvailabilityResult;
    /** With an "until" date: the days of the stay the trip runs on, in order. */
    matchingDates?: string[];
  }[];
  unavailableOnDate: {
    tour: Tour;
    dateAvailability: AvailabilityResult;
    nextAvailableDate: string | null;
  }[];
  hiddenOnRequestCount: number;
}

function sortToursList<T extends { tour: Tour }>(
  entries: T[],
  sortBy: SortOption,
  filters: CatalogueFilters,
  activeCityFilter: DepartureHubSlug | undefined,
  locale: ActiveLocale,
): T[] {
  const fit = (tour: Tour) => {
    const suitability = getFilterSuitability(tour, filters);
    return suitability ? SEASON_SUITABILITY_RANK[suitability] : 0;
  };
  return [...entries].sort((aEntry, bEntry) => {
    const a = aEntry.tour;
    const b = bEntry.tour;

    if (sortBy === "duration") {
      return (
        a.durationDays * 24 +
        a.durationHours -
        (b.durationDays * 24 + b.durationHours)
      );
    }
    if (sortBy === "price-asc" || sortBy === "price-desc") {
      const pa =
        getStartingPriceForTour(a, activeCityFilter, locale).amount ?? 999999;
      const pb =
        getStartingPriceForTour(b, activeCityFilter, locale).amount ?? 999999;
      return sortBy === "price-asc" ? pa - pb : pb - pa;
    }

    const seasonal = fit(a) - fit(b);
    if (seasonal !== 0) return seasonal;
    const fa = a.featured ? (a.featuredPriority ?? 50) : 999;
    const fb = b.featured ? (b.featuredPriority ?? 50) : 999;
    if (fa !== fb) return fa - fb;
    return a.title.localeCompare(b.title);
  });
}

export function evaluateCatalogue(
  tours: Tour[],
  filters: CatalogueFilters,
  sortBy: SortOption,
  locale: ActiveLocale,
): CatalogueEvaluation {
  const qLower = filters.q.trim().toLowerCase();
  const maxPriceNum = filters.maxPrice ? Number(filters.maxPrice) : null;
  const minTravellersNum = filters.travellers
    ? Number(filters.travellers)
    : null;
  const activeCityFilter = filters.city !== "all" ? filters.city : undefined;

  let hiddenOnRequestCount = 0;
  const holidayDays = getHolidayDays(filters.date, filters.until);
  const isStay = holidayDays.length > 1;
  const dayAfterStay = isStay
    ? parseIsoDate(addDaysToIsoDate(holidayDays[holidayDays.length - 1], 1) ?? "")
    : null;
  const availableEntries: {
    tour: Tour;
    dateAvailability?: AvailabilityResult;
    matchingDates?: string[];
  }[] = [];
  const unavailableEntries: {
    tour: Tour;
    dateAvailability: AvailabilityResult;
    nextAvailableDate: string | null;
  }[] = [];

  for (const sourceTour of tours) {
    let tour = sourceTour;
    if (filters.tourType !== "all" || filters.returnBy !== "any") {
      const departureOptions = sourceTour.departureOptions.flatMap((option) => {
        if (!option.isAvailable || !isBackBy(option.schedule, filters.returnBy)) {
          return [];
        }
        const variants = option.variants.filter(
          (variant) =>
            filters.tourType === "all" || variant.tourType === filters.tourType,
        );
        return variants.length ? [{ ...option, variants }] : [];
      });
      if (departureOptions.length === 0) continue;

      // Price, availability, return time and party size all use the same bookable options.
      tour = {
        ...sourceTour,
        departureOptions,
        departureCitySlugs: departureOptions.map((option) => option.citySlug),
      };
    }
    if (
      filters.country &&
      tour.countrySlug &&
      tour.countrySlug !== filters.country
    ) {
      continue;
    }

    if (
      activeCityFilter &&
      !tour.departureCitySlugs.includes(activeCityFilter)
    ) {
      continue;
    }

    if (
      filters.category !== "all" &&
      tour.category !== filters.category &&
      !tour.secondaryCategories.includes(filters.category)
    ) {
      continue;
    }

    if (!matchesCatalogueSeason(tour, filters.season, activeCityFilter)) {
      continue;
    }

    if (!matchesDuration(tour, filters.duration)) {
      continue;
    }

    if (filters.pick !== "all" && !matchesPick(tour, filters.pick)) {
      continue;
    }

    if (filters.family && !tour.familyFriendly) {
      continue;
    }

    if (
      filters.difficulty !== "all" &&
      tour.difficulty !== filters.difficulty
    ) {
      continue;
    }

    if (
      filters.language !== "all" &&
      !tour.languages.includes(filters.language)
    ) {
      continue;
    }

    if (minTravellersNum !== null && !Number.isNaN(minTravellersNum)) {
      const candidateOpts = activeCityFilter
        ? tour.departureOptions.filter((o) => o.citySlug === activeCityFilter)
        : tour.departureOptions;
      const supportsPartySize = candidateOpts.some((opt) =>
        opt.variants.some(
          (v) => v.priceRule.maxParticipants >= minTravellersNum,
        ),
      );
      if (!supportsPartySize) {
        continue;
      }
    }

    if (qLower) {
      const haystack = [
        tour.title,
        tour.subtitle,
        tour.summary,
        tour.destinationRegion,
        tour.category,
        ...tour.secondaryCategories,
        ...tour.highlights,
        ...tour.departureCitySlugs,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(qLower)) {
        continue;
      }
    }

    if (maxPriceNum !== null && !Number.isNaN(maxPriceNum)) {
      const sp = getStartingPriceForTour(tour, activeCityFilter, locale);
      if (sp.isOnRequest || sp.amount === null) {
        if (!filters.includeOnRequest) {
          hiddenOnRequestCount += 1;
          continue;
        }
      } else if (sp.amount > maxPriceNum) {
        continue;
      }
    }

    if (isStay) {
      // A hotel holiday: keep the trip if it runs on any day of the stay.
      const checks = holidayDays.map((day) => ({
        day,
        check: evaluateTourDateAvailability(tour, day, filters.city, locale),
      }));
      const matches = checks.filter(({ check }) => check.available);
      if (matches.length > 0) {
        availableEntries.push({
          tour,
          dateAvailability: matches[0].check,
          matchingDates: matches.map(({ day }) => day),
        });
      } else {
        const nextDates = getNextAvailableDates(
          tour,
          activeCityFilter,
          1,
          dayAfterStay ?? undefined,
        );
        unavailableEntries.push({
          tour,
          dateAvailability: checks[0].check,
          nextAvailableDate: nextDates[0] ?? null,
        });
      }
    } else if (filters.date) {
      const check = evaluateTourDateAvailability(
        tour,
        filters.date,
        filters.city,
        locale,
      );
      if (check.available) {
        availableEntries.push({ tour, dateAvailability: check });
      } else {
        const nextDates = getNextAvailableDates(tour, activeCityFilter, 1);
        unavailableEntries.push({
          tour,
          dateAvailability: check,
          nextAvailableDate: nextDates[0] ?? null,
        });
      }
    } else {
      availableEntries.push({ tour });
    }
  }

  return {
    availableTours: sortToursList(
      availableEntries,
      sortBy,
      filters,
      activeCityFilter,
      locale,
    ),
    unavailableOnDate: sortToursList(
      unavailableEntries,
      sortBy,
      filters,
      activeCityFilter,
      locale,
    ),
    hiddenOnRequestCount,
  };
}

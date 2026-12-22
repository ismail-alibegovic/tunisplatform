import type { ActiveLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import {
  calculateTripSummaryTotal,
  type TripPricedItemInput,
  type TripTotalSummary,
} from "@/lib/pricing";
import {
  addDaysToIsoDate,
  parseIsoDate,
  toIsoDateString,
} from "@/lib/utils";
import type {
  ConfirmationStatus,
  DayOfWeek,
  DepartureHubSlug,
  Season,
  SeasonFilter,
  Tour,
  TourAvailability,
  TourDepartureOption,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";
import { circuitSeasonViolation, isCircuitDuration, type CircuitSeasonViolation } from "@/lib/circuitSeason";
import { CAMP_SEASON_MESSAGES, campSeasonViolation } from "@/lib/campSeason";
import { hubRegion, isSameRegion } from "@/lib/hubRegion";

export {
  calculateTripSummaryTotal,
  type TripPricedItemInput,
  type TripTotalSummary,
};

export const SEASON_MONTHS: Record<Season, readonly number[]> = {
  spring: [3, 4, 5],
  summer: [6, 7, 8],
  "peak-summer": [7, 8],
  autumn: [9, 10, 11],
  winter: [12, 1, 2],
} as const;

export const SEASON_LABELS: Record<SeasonFilter, string> = /* i18n-source */ {
  all: "All seasons",
  spring: "Spring (Mar–May)",
  summer: "Summer (Jun–Aug)",
  "peak-summer": "Peak Summer (Jul–Aug)",
  autumn: "Autumn (Sep–Nov)",
  winter: "Winter (Dec–Feb)",
};

export const SEASON_SHORT_LABELS: Record<SeasonFilter, string> = /* i18n-source */ {
  all: "All seasons",
  spring: "Spring",
  summer: "Summer",
  "peak-summer": "Peak Summer",
  autumn: "Autumn",
  winter: "Winter",
};

export function isPeakSummerMonth(month: number): boolean {
  return month === 7 || month === 8;
}

export function isPeakSummerDate(isoDate: string): boolean {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return false;
  return isPeakSummerMonth(parsed.getMonth() + 1);
}

export function getSeasonForMonth(month: number): Season | null {
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  if (month === 12 || month === 1 || month === 2) return "winter";
  return "spring";
}

/**
 * Returns the logical seasons matching a calendar month (1–12),ordered from most
 * specific to broad (e.g. July & August return `["peak-summer", "summer"]`,
 * June returns `["summer"]`).
 */
export function getRecommendedSeasonsForMonth(month: number): Season[] {
  if (!Number.isInteger(month) || month < 1 || month > 12) return [];
  if (isPeakSummerMonth(month)) return ["peak-summer", "summer"];
  if (month === 6) return ["summer"];
  if (month >= 3 && month <= 5) return ["spring"];
  if (month >= 9 && month <= 11) return ["autumn"];
  return ["winter"];
}

export function getSeasonForDate(isoDate: string): Season | null {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return null;
  return getSeasonForMonth(parsed.getMonth() + 1);
}

const PL_SEASON_LABELS: Record<SeasonFilter, string> = {
  all: "Wszystkie sezony",
  spring: "Wiosna (mar–maj)",
  summer: "Lato (cze–sie)",
  "peak-summer": "Szczyt lata (lip–sie)",
  autumn: "Jesień (wrz–lis)",
  winter: "Zima (gru–lut)",
};

const PL_SEASON_SHORT_LABELS: Record<SeasonFilter, string> = {
  all: "Wszystkie sezony",
  spring: "Wiosna",
  summer: "Lato",
  "peak-summer": "Szczyt lata",
  autumn: "Jesień",
  winter: "Zima",
};

export function getSeasonLabel(
  season: Season | SeasonFilter,
  locale: ActiveLocale = "en",
): string {
  return tx(locale, SEASON_LABELS[season], PL_SEASON_LABELS[season]);
}

export function getSeasonShortLabel(
  season: Season | SeasonFilter,
  locale: ActiveLocale = "en",
): string {
  return tx(locale, SEASON_SHORT_LABELS[season], PL_SEASON_SHORT_LABELS[season]);
}

export interface DateSeasonContradictionResult {
  hasContradiction: boolean;
  dateSeason: Season | null;
  selectedSeason: Season | null;
  message: string | null;
}

/**
 * Checks whether an explicitly selected travel date falls outside the chosen
 * season filter. Never overrides the guest's date — returns a clear explanation
 * so the UI can surface the contradiction transparently.
 */
export function checkDateSeasonContradiction(
  date?: string,
  seasonFilter?: SeasonFilter,
  locale: ActiveLocale = "en",
): DateSeasonContradictionResult {
  const selectedSeason: Season | null =
    seasonFilter && seasonFilter !== "all" ? seasonFilter : null;
  const parsed = date ? parseIsoDate(date) : null;
  const month = parsed ? parsed.getMonth() + 1 : null;
  const dateSeason = month ? getSeasonForMonth(month) : null;

  if (
    !month ||
    !dateSeason ||
    !selectedSeason ||
    SEASON_MONTHS[selectedSeason].includes(month)
  ) {
    return {
      hasContradiction: false,
      dateSeason,
      selectedSeason,
      message: null,
    };
  }

  const resolvedDateSeasonLabel =
    month === 6 && selectedSeason === "peak-summer"
      ? tx(locale, "June (early summer)", "Czerwiec (wczesne lato)")
      : getSeasonShortLabel(dateSeason, locale);

  const message = tx(
    locale,
    "Your selected date ({0}) is in {1}, while your season filter is set to {2}. Availability is checked for your exact date without changing it.",
    "Wybrana data ({0}) przypada na porę roku: {1}, natomiast filtr sezonu ustawiono na: {2}. Dostępność sprawdzana jest dokładnie dla wybranej daty bez jej zmiany.",
    date,
    resolvedDateSeasonLabel,
    getSeasonShortLabel(selectedSeason, locale),
  );

  return {
    hasContradiction: true,
    dateSeason,
    selectedSeason,
    message,
  };
}

export type AvailabilityStatus =
  | "available"
  | "out-of-season"
  | "no-scheduled-departure"
  | "on-request"
  | "to-be-confirmed"
  | "sold-out";

/** Why a circuit date is refused (English; the booking UI shows its own translated copy). */
export const CIRCUIT_SEASON_MESSAGES = {
  outside: "Circuits run from November to April only.",
  endsAfterApril: "Circuits run from November to April only, and this date would end the circuit after 30 April.",
} as const;

export const AVAILABILITY_STATUS_MESSAGES: Record<AvailabilityStatus, string> =
  {
    available: "Available",
    "out-of-season": "Not operating in this season",
    "no-scheduled-departure": "No scheduled departure on this date",
    "on-request": "On request",
    "to-be-confirmed": "Availability to be confirmed",
    "sold-out": "Sold out",
  };

export type AvailabilityErrorCode =
  | "INVALID_DATE"
  | "PAST_DATE"
  | "OUT_OF_SEASON"
  | "DAY_OF_WEEK_UNAVAILABLE"
  | "BLACKOUT_DATE"
  | "MIN_ADVANCE_NOT_MET"
  | "MAX_ADVANCE_EXCEEDED"
  | "CITY_NOT_SUPPORTED"
  | "SOLD_OUT";

export interface DateValidationResult {
  available: boolean;
  status: AvailabilityStatus;
  statusLabel: string;
  code?: AvailabilityErrorCode;
  reason?: string;
  remainingSeats?: number | null;
  dateSeason?: Season | null;
  /** Set when a circuit date breaks the November–April circuit season. */
  circuitSeason?: CircuitSeasonViolation;
  /** Set when a trip with a camp night breaks the December–March camp season. */
  campSeason?: CircuitSeasonViolation;
}

export type AvailabilityResult = DateValidationResult;

export interface ValidateAvailabilityOptions {
  availability: TourAvailability;
  date: string;
  referenceDate?: Date;
  availableSeasons?: Season[];
  operatingMonths?: number[];
  isOnRequest?: boolean;
  isUnconfirmed?: boolean;
  /**
   * Optional real capacity count from an operator/inventory source.
   * Only when a numeric value of 0 is supplied (or present in capacityByDate)
   * will status resolve to "sold-out".
   */
  remainingSeats?: number | null;
  /**
   * Length of the trip in days. With three days or more the trip is a circuit
   * and every day of it must fall in the circuit season (November–April).
   */
  durationDays?: number;
  /** The trip includes a night in a desert camp (December–March only). */
  campNight?: boolean;
}

function makeStatusResult(
  available: boolean,
  status: AvailabilityStatus,
  extras?: {
    code?: AvailabilityErrorCode;
    reason?: string;
    remainingSeats?: number | null;
    dateSeason?: Season | null;
    circuitSeason?: CircuitSeasonViolation;
    campSeason?: CircuitSeasonViolation;
  },
): AvailabilityResult {
  return {
    available,
    status,
    statusLabel: AVAILABILITY_STATUS_MESSAGES[status],
    ...extras,
  };
}

function formatCityLabel(citySlug: string): string {
  return getDepartureHubMeta(citySlug)?.name ?? citySlug;
}

export function validateAvailabilityForDate({
  availability,
  date,
  referenceDate = new Date(),
  availableSeasons,
  operatingMonths,
  isOnRequest = false,
  isUnconfirmed = false,
  remainingSeats,
  durationDays = 1,
  campNight = false,
}: ValidateAvailabilityOptions): AvailabilityResult {
  const targetDate = parseIsoDate(date);
  if (!targetDate) {
    return makeStatusResult(false, "no-scheduled-departure", {
      code: "INVALID_DATE",
      reason: "Please provide a valid date in YYYY-MM-DD format.",
      dateSeason: null,
    });
  }

  const month = targetDate.getMonth() + 1;
  const dateSeason = getSeasonForMonth(month);
  const todayIso = toIsoDateString(referenceDate);

  if (date < todayIso) {
    return makeStatusResult(false, "no-scheduled-departure", {
      code: "PAST_DATE",
      reason: "Selected date is in the past.",
      dateSeason,
    });
  }

  // (a1) Desert camps are open from December to March only.
  if (campNight) {
    const violation = campSeasonViolation(date, durationDays);
    if (violation) {
      return makeStatusResult(false, "out-of-season", {
        code: "OUT_OF_SEASON",
        reason: CAMP_SEASON_MESSAGES[violation],
        dateSeason,
        campSeason: violation,
      });
    }
  }

  // (a2) The operator's circuit season, for the whole length of the trip.
  if (isCircuitDuration(durationDays)) {
    const violation = circuitSeasonViolation(date, durationDays);
    if (violation) {
      return makeStatusResult(false, "out-of-season", {
        code: "OUT_OF_SEASON",
        reason:
          violation === "ends-out-of-season"
            ? CIRCUIT_SEASON_MESSAGES.endsAfterApril
            : CIRCUIT_SEASON_MESSAGES.outside,
        dateSeason,
        circuitSeason: violation,
      });
    }
  }

  // (b) Check operating season & months (annual MM-DD window so recurring seasonal tours work across calendar years)
  if (availability.seasonStart || availability.seasonEnd) {
    const dateMd = date.slice(5);
    const startMd = availability.seasonStart?.slice(5);
    const endMd = availability.seasonEnd?.slice(5);

    if (startMd && endMd) {
      const inAnnualWindow =
        startMd <= endMd
          ? dateMd >= startMd && dateMd <= endMd
          : dateMd >= startMd || dateMd <= endMd;
      if (!inAnnualWindow) {
        return makeStatusResult(false, "out-of-season", {
          code: "OUT_OF_SEASON",
          reason: `${AVAILABILITY_STATUS_MESSAGES["out-of-season"]}. Typical operating season runs ${startMd} to ${endMd}.`,
          dateSeason,
        });
      }
    } else if (startMd && dateMd < startMd) {
      return makeStatusResult(false, "out-of-season", {
        code: "OUT_OF_SEASON",
        reason: `${AVAILABILITY_STATUS_MESSAGES["out-of-season"]}.`,
        dateSeason,
      });
    } else if (endMd && dateMd > endMd) {
      return makeStatusResult(false, "out-of-season", {
        code: "OUT_OF_SEASON",
        reason: `${AVAILABILITY_STATUS_MESSAGES["out-of-season"]}.`,
        dateSeason,
      });
    }
  }

  const effectiveOperatingMonths =
    availability.operatingMonths ?? operatingMonths;
  if (
    effectiveOperatingMonths &&
    effectiveOperatingMonths.length > 0 &&
    !effectiveOperatingMonths.includes(month)
  ) {
    return makeStatusResult(false, "out-of-season", {
      code: "OUT_OF_SEASON",
      reason: `${AVAILABILITY_STATUS_MESSAGES["out-of-season"]}.`,
      dateSeason,
    });
  }

  const effectiveSeasons = availability.availableSeasons ?? availableSeasons;
  if (dateSeason && effectiveSeasons && effectiveSeasons.length > 0) {
    const matchesSeason =
      effectiveSeasons.includes(dateSeason) ||
      (isPeakSummerMonth(month) && effectiveSeasons.includes("peak-summer"));
    if (!matchesSeason) {
      return makeStatusResult(false, "out-of-season", {
        code: "OUT_OF_SEASON",
        reason: `${AVAILABILITY_STATUS_MESSAGES["out-of-season"]} (${getSeasonShortLabel(dateSeason)}).`,
        dateSeason,
      });
    }
  }

  // (d) Check blackoutDates and dateExceptions
  const allExceptions = new Set([
    ...(availability.blackoutDates ?? []),
    ...(availability.dateExceptions ?? []),
  ]);
  if (allExceptions.has(date)) {
    return makeStatusResult(false, "no-scheduled-departure", {
      code: "BLACKOUT_DATE",
      reason: `${AVAILABILITY_STATUS_MESSAGES["no-scheduled-departure"]} (date exception).`,
      dateSeason,
    });
  }

  // (c) Check operating weekday
  const dayOfWeek = targetDate.getDay() as DayOfWeek;
  if (!availability.availableDaysOfWeek.includes(dayOfWeek)) {
    return makeStatusResult(false, "no-scheduled-departure", {
      code: "DAY_OF_WEEK_UNAVAILABLE",
      reason: `${AVAILABILITY_STATUS_MESSAGES["no-scheduled-departure"]}.`,
      dateSeason,
    });
  }

  // Advance booking window checks
  const todayMidnight = parseIsoDate(todayIso);
  if (todayMidnight) {
    const diffDays = Math.round(
      (targetDate.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diffDays > availability.maxAdvanceDays) {
      return makeStatusResult(false, "no-scheduled-departure", {
        code: "MAX_ADVANCE_EXCEEDED",
        reason: `Schedule preview opens up to ${availability.maxAdvanceDays} days in advance.`,
        dateSeason,
      });
    }

    if (availability.minAdvanceHours > 0) {
      const targetStartMs = targetDate.getTime() + 8 * 60 * 60 * 1000;
      const hoursAhead =
        (targetStartMs - referenceDate.getTime()) / (1000 * 60 * 60);
      if (hoursAhead < availability.minAdvanceHours) {
        return makeStatusResult(false, "no-scheduled-departure", {
          code: "MIN_ADVANCE_NOT_MET",
          reason: `Requires at least ${availability.minAdvanceHours} hours advance notice.`,
          dateSeason,
        });
      }
    }
  }

  // (e) Capacity check ONLY when real capacity data exists
  const mappedSeats =
    availability.capacityByDate && date in availability.capacityByDate
      ? availability.capacityByDate[date]
      : undefined;
  const effectiveRemainingSeats =
    typeof remainingSeats === "number"
      ? remainingSeats
      : typeof mappedSeats === "number"
        ? mappedSeats
        : null;

  if (effectiveRemainingSeats !== null && effectiveRemainingSeats <= 0) {
    return makeStatusResult(false, "sold-out", {
      code: "SOLD_OUT",
      reason: AVAILABILITY_STATUS_MESSAGES["sold-out"],
      remainingSeats: 0,
      dateSeason,
    });
  }

  // (f) Reflect on-request / to-be-confirmed / available accurately
  if (
    isOnRequest ||
    availability.availabilityStatusOverride === "on-request"
  ) {
    return makeStatusResult(true, "on-request", {
      reason: AVAILABILITY_STATUS_MESSAGES["on-request"],
      remainingSeats: effectiveRemainingSeats,
      dateSeason,
    });
  }

  if (
    isUnconfirmed ||
    availability.availabilityStatusOverride === "to-be-confirmed" ||
    !availability.instantConfirmation
  ) {
    return makeStatusResult(true, "to-be-confirmed", {
      reason: AVAILABILITY_STATUS_MESSAGES["to-be-confirmed"],
      remainingSeats: effectiveRemainingSeats,
      dateSeason,
    });
  }

  return makeStatusResult(true, "available", {
    remainingSeats: effectiveRemainingSeats,
    dateSeason,
  });
}

export type AvailabilityCheckTour = Pick<Tour, "departureOptions"> &
  Partial<
    Pick<
      Tour,
      "availableSeasons" | "operatingMonths" | "confirmationStatus" | "durationDays" | "campNight"
    >
  >;

export type SeasonSuitability =
  | "ideal"
  | "available"
  | "heat-caution"
  | "out-of-season";

export const SEASON_SUITABILITY_RANK: Record<SeasonSuitability, number> = {
  ideal: 0,
  available: 1,
  "heat-caution": 2,
  "out-of-season": 3,
} as const;

export function isTourAvailableInSeason(
  tour: Pick<Tour, "availableSeasons" | "operatingMonths" | "departureOptions">,
  season: SeasonFilter,
  citySlug?: DepartureHubSlug,
): boolean {
  if (season === "all") return true;

  const option = citySlug
    ? tour.departureOptions.find(
        (opt) => opt.citySlug === citySlug && opt.isAvailable,
      )
    : undefined;

  const months = option?.availability.operatingMonths ?? tour.operatingMonths;
  if (months && months.length > 0) {
    const seasonMonths = SEASON_MONTHS[season];
    if (!seasonMonths.some((m) => months.includes(m))) {
      return false;
    }
  }

  const seasons = option?.availability.availableSeasons ?? tour.availableSeasons;
  if (seasons && seasons.length > 0) {
    if (season === "peak-summer") {
      return seasons.includes("peak-summer") || seasons.includes("summer");
    }
    if (season === "summer") {
      return seasons.includes("summer") || seasons.includes("peak-summer");
    }
    return seasons.includes(season);
  }

  return true;
}

export function isTourRecommendedForSeason(
  tour: Pick<Tour, "recommendedSeasons">,
  season: SeasonFilter,
): boolean {
  if (season === "all") return true;
  if (season === "peak-summer") {
    if (tour.recommendedSeasons.includes("peak-summer")) return true;
    return (
      tour.recommendedSeasons.includes("summer") &&
      !tour.recommendedSeasons.includes("winter")
    );
  }
  if (season === "summer") {
    return (
      tour.recommendedSeasons.includes("summer") ||
      tour.recommendedSeasons.includes("peak-summer")
    );
  }
  return tour.recommendedSeasons.includes(season);
}

export type SeasonSuitabilityTour = Pick<
  Tour,
  "availableSeasons" | "operatingMonths" | "recommendedSeasons" | "departureOptions"
> &
  Partial<
    Pick<Tour, "category" | "durationDays" | "durationHours" | "difficulty">
  >;

/**
 * Classifies how well an excursion fits a given season (`spring`, `summer`,
 * `peak-summer`, `autumn`, `winter`, `all`) or calendar month (`1..12`):
 * - `"ideal"`: recommended for this season/month
 * - `"available"`: operates comfortably in this season/month
 * - `"heat-caution"`: operates, but Jul–Aug / high-summer inland or Sahara midday heat applies
 * - `"out-of-season"`: closed / not operating in this season or month
 */
export function getSeasonSuitability(
  tour: SeasonSuitabilityTour,
  seasonOrMonth: Season | SeasonFilter | number,
  citySlug?: DepartureHubSlug,
): SeasonSuitability {
  if (seasonOrMonth === "all") return "ideal";

  let isPeak = false;
  let targetSeason: Season;

  if (typeof seasonOrMonth === "number") {
    const baseSeason = getSeasonForMonth(seasonOrMonth);
    if (!baseSeason) return "out-of-season";

    const option = citySlug
      ? tour.departureOptions.find(
          (opt) => opt.citySlug === citySlug && opt.isAvailable,
        )
      : undefined;
    const months = option?.availability.operatingMonths ?? tour.operatingMonths;
    if (months && months.length > 0 && !months.includes(seasonOrMonth)) {
      return "out-of-season";
    }

    isPeak = isPeakSummerMonth(seasonOrMonth);
    targetSeason = isPeak ? "peak-summer" : baseSeason;
    if (!isTourAvailableInSeason(tour, targetSeason, citySlug)) {
      return "out-of-season";
    }
  } else {
    targetSeason = seasonOrMonth;
    isPeak = seasonOrMonth === "peak-summer";
    if (!isTourAvailableInSeason(tour, targetSeason, citySlug)) {
      return "out-of-season";
    }
  }

  if (isPeak) {
    if (tour.recommendedSeasons.includes("peak-summer")) {
      return "ideal";
    }
    const isCoastalOrMarine = tour.category === "mediterranean-coastal";
    const isDesertOrMultiDay =
      tour.category === "sahara-desert" || (tour.durationDays ?? 1) >= 2;
    const isLongOrActiveInland =
      !isCoastalOrMarine &&
      ((tour.durationHours ?? 0) >= 7 || tour.difficulty === "active");

    if (isDesertOrMultiDay || isLongOrActiveInland) {
      return "heat-caution";
    }
    if (tour.recommendedSeasons.includes("summer") || isCoastalOrMarine) {
      return "ideal";
    }
    return "available";
  }

  if (isTourRecommendedForSeason(tour, targetSeason)) {
    return "ideal";
  }

  if (
    targetSeason === "summer" &&
    (tour.category === "sahara-desert" || (tour.durationDays ?? 1) >= 2)
  ) {
    return "heat-caution";
  }

  return "available";
}

export function isDateAvailableForTour(
  tour: AvailabilityCheckTour,
  date: string,
  citySlug?: DepartureHubSlug,
  referenceDate: Date = new Date(),
  remainingSeats?: number | null,
): AvailabilityResult {
  // (a) Match departure city
  const option: TourDepartureOption | undefined = citySlug
    ? tour.departureOptions.find((opt) => opt.citySlug === citySlug)
    : tour.departureOptions.find((opt) => opt.isAvailable) ??
      tour.departureOptions[0];

  if (!option || !option.isAvailable) {
    return makeStatusResult(false, "no-scheduled-departure", {
      code: "CITY_NOT_SUPPORTED",
      reason: citySlug
        ? `This excursion does not depart from ${formatCityLabel(citySlug)}.`
        : "No active departure option available for this excursion.",
      dateSeason: getSeasonForDate(date),
    });
  }

  const allVariantsOnRequest =
    option.variants.length > 0 &&
    option.variants.every((v) => v.priceRule.basis === "on-request");
  const isUnconfirmed: boolean =
    (tour.confirmationStatus as ConfirmationStatus | undefined) ===
    "sample-unconfirmed";

  return validateAvailabilityForDate({
    availability: option.availability,
    date,
    referenceDate,
    availableSeasons: tour.availableSeasons,
    operatingMonths: tour.operatingMonths,
    isOnRequest: allVariantsOnRequest,
    isUnconfirmed,
    remainingSeats,
    durationDays: tour.durationDays ?? option.schedule.durationDays ?? 1,
    campNight: tour.campNight,
  });
}

export function getNextAvailableDates(
  tour: AvailabilityCheckTour,
  citySlug?: DepartureHubSlug,
  count = 5,
  referenceDate: Date = new Date(),
  maxLookaheadDays = 365,
): string[] {
  const results: string[] = [];
  const startIso = toIsoDateString(referenceDate);

  for (
    let offset = 0;
    offset < maxLookaheadDays && results.length < count;
    offset += 1
  ) {
    const candidate = addDaysToIsoDate(startIso, offset);
    if (!candidate) break;
    const validation = isDateAvailableForTour(
      tour,
      candidate,
      citySlug,
      referenceDate,
    );
    if (validation.available) {
      results.push(candidate);
    }
  }

  return results;
}

export interface PlannedTripItem {
  id: string;
  tourSlug: string;
  tourTitle: string;
  date: string;
  durationDays: number;
  durationHours: number;
  departureCitySlug: DepartureHubSlug;
  departureTime?: string;
  returnTime?: string;
}

export type TripConflictCode =
  | "DUPLICATE_TOUR_SAME_DAY"
  | "MULTI_DAY_OVERLAP"
  | "SAME_DAY_OVERLAP"
  | "INCOMPATIBLE_DEPARTURE_CITY"
  | "OUT_OF_SEASON"
  | "DAY_OF_WEEK_UNAVAILABLE"
  | "BLACKOUT_DATE"
  | "CITY_NOT_SUPPORTED"
  | "TIGHT_TRANSFER_WINDOW"
  /** A Djerba pickup and a mainland pickup in one plan: no transfer links them. */
  | "ISLAND_MAINLAND_MIX";

export interface TripConflictSuggestion {
  type: "reschedule-date" | "switch-departure-city" | "alternative-tour";
  itemId: string;
  label: string;
  date?: string;
  citySlug?: DepartureHubSlug;
  tourSlug?: string;
}

export interface TripConflict {
  id: string;
  code: TripConflictCode;
  severity: "error" | "warning";
  message: string;
  itemIds: string[];
  affectedDates: string[];
  suggestions?: TripConflictSuggestion[];
}

export interface DetectTripConflictsOptions {
  tours?: Tour[];
  referenceDate?: Date;
  /** The guest's holiday. A new day is looked for inside it first. */
  range?: { start: string; end: string };
  /** Where the guest stays. A trip from the other side of the Djerba–mainland divide is refused. */
  stayCity?: DepartureHubSlug;
}

/** A multi-day trip back at or after this time (minutes)... */
export const LATE_RETURN_MIN = 19 * 60;
/** ...is a tight turnaround before a departure the next morning at or before this time. */
export const EARLY_DEPARTURE_MIN = 7 * 60 + 30;

function parseMinutesFromClock(timeStr?: string): number | null {
  if (!timeStr) return null;
  const match = timeStr.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function getCoveredDates(startIso: string, durationDays: number): string[] {
  const days = Math.max(1, durationDays);
  const dates: string[] = [];
  for (let i = 0; i < days; i += 1) {
    const d = addDaysToIsoDate(startIso, i);
    if (d) dates.push(d);
  }
  return dates;
}

function checkSameDayTimeOverlap(
  a: PlannedTripItem,
  b: PlannedTripItem,
): { overlaps: boolean; tightGapOnly: boolean } {
  const aStart = parseMinutesFromClock(a.departureTime);
  const aEnd = parseMinutesFromClock(a.returnTime);
  const bStart = parseMinutesFromClock(b.departureTime);
  const bEnd = parseMinutesFromClock(b.returnTime);

  if (aStart !== null && aEnd !== null && bStart !== null && bEnd !== null) {
    const strictOverlap = aStart < bEnd && bStart < aEnd;
    if (strictOverlap) {
      return { overlaps: true, tightGapOnly: false };
    }
    const buffer = 45;
    const withinBuffer = aStart < bEnd + buffer && bStart < aEnd + buffer;
    if (withinBuffer) {
      return { overlaps: true, tightGapOnly: true };
    }
    return { overlaps: false, tightGapOnly: false };
  }

  const fallbackOverlap =
    a.durationHours + b.durationHours > 8 ||
    a.durationHours >= 5 ||
    b.durationHours >= 5;
  return { overlaps: fallbackOverlap, tightGapOnly: false };
}

function findNextFreeDateSuggestion(
  item: PlannedTripItem,
  occupiedDates: Set<string>,
  tour?: Tour,
  referenceDate: Date = new Date(),
  range?: { start: string; end: string },
): TripConflictSuggestion | undefined {
  // The item's own days are not in its way.
  const own = new Set(getCoveredDates(item.date, item.durationDays));
  const isFree = (candidate: string) =>
    getCoveredDates(candidate, item.durationDays).every(
      (d) => own.has(d) || !occupiedDates.has(d),
    );
  const move = (date: string): TripConflictSuggestion => ({
    type: "reschedule-date",
    itemId: item.id,
    date,
    label: `Move "${item.tourTitle}" to ${date}`,
  });

  if (tour) {
    // First a day inside the holiday on which the excursion runs and the
    // whole of it fits before the last day.
    if (range) {
      const today = toIsoDateString(referenceDate);
      for (
        let candidate: string | null = range.start > today ? range.start : today;
        candidate && candidate <= range.end;
        candidate = addDaysToIsoDate(candidate, 1)
      ) {
        if (candidate === item.date) continue;
        const last = getCoveredDates(candidate, item.durationDays).at(-1)!;
        if (last > range.end) break;
        if (
          isFree(candidate) &&
          isDateAvailableForTour(tour, candidate, item.departureCitySlug, referenceDate).available
        ) {
          return move(candidate);
        }
      }
    }
    const candidates = getNextAvailableDates(
      tour,
      item.departureCitySlug,
      12,
      referenceDate,
      180,
    );
    for (const candidate of candidates) {
      if (candidate !== item.date && isFree(candidate)) return move(candidate);
    }
    return undefined;
  }

  for (let offset = 1; offset <= 14; offset += 1) {
    const candidate = addDaysToIsoDate(item.date, offset);
    if (candidate && isFree(candidate)) return move(candidate);
  }
  return undefined;
}

/**
 * Another excursion the guest might take instead: the same length, and the
 * same kind of day or the same places. Never an unrelated one.
 */
export function isRelatedAlternative(source: Tour, candidate: Tour): boolean {
  if (candidate.slug === source.slug) return false;
  if (candidate.durationDays !== source.durationDays) return false;
  if (source.durationDays === 1 && Math.abs(candidate.durationHours - source.durationHours) > 4) {
    return false;
  }
  const places = new Set((source.checkpoints ?? []).flatMap((c) => (c.attractionId ? [c.attractionId] : [])));
  const sharedPlaces = (candidate.checkpoints ?? []).some((c) => c.attractionId && places.has(c.attractionId));
  return candidate.category === source.category || sharedPlaces;
}

function findCompatibleAlternativeTours(
  item: PlannedTripItem,
  allTours: Tour[],
  existingSlugs: Set<string>,
  referenceDate: Date,
  limit = 2,
): TripConflictSuggestion[] {
  const suggestions: TripConflictSuggestion[] = [];
  const source = allTours.find((tour) => tour.slug === item.tourSlug);
  if (!source) return suggestions;
  for (const candidate of allTours) {
    if (
      candidate.slug === item.tourSlug ||
      existingSlugs.has(candidate.slug) ||
      !isRelatedAlternative(source, candidate)
    ) {
      continue;
    }
    const check = isDateAvailableForTour(
      candidate,
      item.date,
      item.departureCitySlug,
      referenceDate,
    );
    if (check.available) {
      suggestions.push({
        type: "alternative-tour",
        itemId: item.id,
        tourSlug: candidate.slug,
        label: `Try "${candidate.title}" on ${item.date}`,
      });
      if (suggestions.length >= limit) break;
    }
  }
  return suggestions;
}

export function detectTripConflicts(
  items: PlannedTripItem[],
  options?: DetectTripConflictsOptions,
): TripConflict[] {
  const conflicts: TripConflict[] = [];
  const toursBySlug = new Map<string, Tour>(
    (options?.tours ?? []).map((t) => [t.slug, t]),
  );
  const allTours = options?.tours ?? [];
  const referenceDate = options?.referenceDate ?? new Date();
  const existingSlugs = new Set(items.map((i) => i.tourSlug));

  const occupiedDates = new Set<string>();
  for (const item of items) {
    for (const d of getCoveredDates(item.date, item.durationDays)) {
      occupiedDates.add(d);
    }
  }

  // 0. Djerba and the mainland are never combined, with each other or with the stay.
  const stayCity = options?.stayCity;
  if (stayCity) {
    for (const item of items) {
      if (isSameRegion(item.departureCitySlug, stayCity)) continue;
      conflicts.push({
        id: `island-mainland-stay-${item.id}`,
        code: "ISLAND_MAINLAND_MIX",
        severity: "error",
        message: `"${item.tourTitle}" leaves from ${formatCityLabel(item.departureCitySlug)}, but your stay is in ${formatCityLabel(stayCity)}. Djerba and the mainland cannot be combined: no transfer links them.`,
        itemIds: [item.id],
        affectedDates: [item.date],
      });
    }
  }

  // 1. Per-item availability checks when catalog tour data is provided
  if (toursBySlug.size > 0) {
    for (const item of items) {
      const tour = toursBySlug.get(item.tourSlug);
      if (!tour) continue;

      const check = isDateAvailableForTour(
        tour,
        item.date,
        item.departureCitySlug,
        referenceDate,
      );

      if (!check.available) {
        const suggestions: TripConflictSuggestion[] = [];

        if (check.code === "CITY_NOT_SUPPORTED") {
          for (const opt of tour.departureOptions.filter((o) => o.isAvailable)) {
            const altCheck = isDateAvailableForTour(
              tour,
              item.date,
              opt.citySlug,
              referenceDate,
            );
            if (altCheck.available) {
              suggestions.push({
                type: "switch-departure-city",
                itemId: item.id,
                citySlug: opt.citySlug,
                label: `Depart from ${formatCityLabel(opt.citySlug)} instead`,
              });
              if (suggestions.length >= 2) break;
            }
          }
          suggestions.push(
            ...findCompatibleAlternativeTours(
              item,
              allTours,
              existingSlugs,
              referenceDate,
              2,
            ),
          );
          conflicts.push({
            id: `city-unsupported-${item.id}`,
            code: "CITY_NOT_SUPPORTED",
            severity: "error",
            message: `"${item.tourTitle}" does not depart from ${formatCityLabel(item.departureCitySlug)}.`,
            itemIds: [item.id],
            affectedDates: [item.date],
            suggestions,
          });
        } else if (check.code === "OUT_OF_SEASON") {
          const dateMove = findNextFreeDateSuggestion(
            item,
            occupiedDates,
            tour,
            referenceDate, options?.range);
          if (dateMove) suggestions.push(dateMove);
          suggestions.push(
            ...findCompatibleAlternativeTours(
              item,
              allTours,
              existingSlugs,
              referenceDate,
              2,
            ),
          );
          conflicts.push({
            id: `season-${item.id}`,
            code: "OUT_OF_SEASON",
            severity: "error",
            message: `"${item.tourTitle}" is not operating in this season on ${item.date}.`,
            itemIds: [item.id],
            affectedDates: [item.date],
            suggestions,
          });
        } else if (check.code === "BLACKOUT_DATE") {
          const dateMove = findNextFreeDateSuggestion(
            item,
            occupiedDates,
            tour,
            referenceDate, options?.range);
          if (dateMove) suggestions.push(dateMove);
          conflicts.push({
            id: `blackout-${item.id}`,
            code: "BLACKOUT_DATE",
            severity: "error",
            message: `"${item.tourTitle}" has no scheduled departure on ${item.date} (date exception).`,
            itemIds: [item.id],
            affectedDates: [item.date],
            suggestions,
          });
        } else if (check.code === "DAY_OF_WEEK_UNAVAILABLE") {
          const dateMove = findNextFreeDateSuggestion(
            item,
            occupiedDates,
            tour,
            referenceDate, options?.range);
          if (dateMove) suggestions.push(dateMove);
          conflicts.push({
            id: `weekday-${item.id}`,
            code: "DAY_OF_WEEK_UNAVAILABLE",
            severity: "error",
            message: `"${item.tourTitle}" has no scheduled departure on ${item.date}.`,
            itemIds: [item.id],
            affectedDates: [item.date],
            suggestions,
          });
        }
      }
    }
  }

  // 2. Pairwise schedule, multi-day, city, and transfer-window checks
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i];
      const b = items[j];

      if (!isSameRegion(a.departureCitySlug, b.departureCitySlug)) {
        // With a stay town given, the item on the far side is already refused above.
        if (stayCity) continue;
        const island = hubRegion(a.departureCitySlug) === "island" ? a : b;
        const mainland = island === a ? b : a;
        conflicts.push({
          id: `island-mainland-${a.id}-${b.id}`,
          code: "ISLAND_MAINLAND_MIX",
          severity: "error",
          message: `"${island.tourTitle}" leaves from ${formatCityLabel(island.departureCitySlug)} and "${mainland.tourTitle}" from ${formatCityLabel(mainland.departureCitySlug)}. Djerba and the mainland cannot be combined in one plan: no transfer links them.`,
          itemIds: [a.id, b.id],
          affectedDates: [a.date, b.date].sort(),
        });
        continue;
      }

      const aDates = getCoveredDates(a.date, a.durationDays);
      const bDates = getCoveredDates(b.date, b.durationDays);
      const overlappingDates = aDates.filter((d) => bDates.includes(d));

      if (a.tourSlug === b.tourSlug && a.date === b.date) {
        const moveB = findNextFreeDateSuggestion(
          b,
          occupiedDates,
          toursBySlug.get(b.tourSlug),
          referenceDate, options?.range);
        conflicts.push({
          id: `dup-${a.id}-${b.id}`,
          code: "DUPLICATE_TOUR_SAME_DAY",
          severity: "error",
          message: `"${a.tourTitle}" is scheduled twice on ${a.date}.`,
          itemIds: [a.id, b.id],
          affectedDates: [a.date],
          suggestions: moveB ? [moveB] : undefined,
        });
        continue;
      }

      if (
        overlappingDates.length > 0 &&
        (a.durationDays > 1 || b.durationDays > 1)
      ) {
        const multiDayTour = a.durationDays > 1 ? a : b;
        const otherTour = a.durationDays > 1 ? b : a;
        const moveOther = findNextFreeDateSuggestion(
          otherTour,
          occupiedDates,
          toursBySlug.get(otherTour.tourSlug),
          referenceDate, options?.range);
        const daySpanLabel =
          multiDayTour.durationDays === 2
            ? "both Day 1 and Day 2"
            : `Days 1–${multiDayTour.durationDays}`;
        conflicts.push({
          id: `multiday-${a.id}-${b.id}`,
          code: "MULTI_DAY_OVERLAP",
          severity: "error",
          message: `"${multiDayTour.tourTitle}" (${multiDayTour.durationDays}-day itinerary) reserves ${daySpanLabel} and overlaps with "${otherTour.tourTitle}" on ${overlappingDates.join(", ")}.`,
          itemIds: [a.id, b.id],
          affectedDates: overlappingDates,
          suggestions: moveOther ? [moveOther] : undefined,
        });
      } else if (a.date === b.date) {
        if (a.departureCitySlug !== b.departureCitySlug) {
          conflicts.push({
            id: `city-sameday-${a.id}-${b.id}`,
            code: "INCOMPATIBLE_DEPARTURE_CITY",
            severity: "error",
            message: `Cannot depart from both ${formatCityLabel(a.departureCitySlug)} and ${formatCityLabel(b.departureCitySlug)} on ${a.date}.`,
            itemIds: [a.id, b.id],
            affectedDates: [a.date],
          });
        }

        const timeCheck = checkSameDayTimeOverlap(a, b);
        if (timeCheck.overlaps) {
          const moveB = findNextFreeDateSuggestion(
            b,
            occupiedDates,
            toursBySlug.get(b.tourSlug),
            referenceDate, options?.range);
          conflicts.push({
            id: `sameday-${a.id}-${b.id}`,
            code: "SAME_DAY_OVERLAP",
            severity: "error",
            message: timeCheck.tightGapOnly
              ? `"${a.tourTitle}" and "${b.tourTitle}" have less than 45 minutes between return and next pickup on ${a.date}.`
              : `"${a.tourTitle}" and "${b.tourTitle}" have overlapping schedules on ${a.date}.`,
            itemIds: [a.id, b.id],
            affectedDates: [a.date],
            suggestions: moveB ? [moveB] : undefined,
          });
        }
      } else {
        // Check late multi-day return before an early next-morning pickup
        const checkLateReturn = (
          first: PlannedTripItem,
          second: PlannedTripItem,
        ) => {
          if (first.durationDays < 2) return;
          const firstEndDate = addDaysToIsoDate(
            first.date,
            first.durationDays - 1,
          );
          const dayAfterFirst = firstEndDate
            ? addDaysToIsoDate(firstEndDate, 1)
            : null;
          if (dayAfterFirst !== second.date) return;
          const returnMin = parseMinutesFromClock(first.returnTime);
          const nextDepMin = parseMinutesFromClock(second.departureTime);
          if (
            returnMin !== null &&
            nextDepMin !== null &&
            returnMin >= LATE_RETURN_MIN &&
            nextDepMin <= EARLY_DEPARTURE_MIN
          ) {
            const moveSecond = findNextFreeDateSuggestion(
              second,
              occupiedDates,
              toursBySlug.get(second.tourSlug),
              referenceDate, options?.range);
            conflicts.push({
              id: `tight-turnaround-${first.id}-${second.id}`,
              code: "TIGHT_TRANSFER_WINDOW",
              severity: "warning",
              message: `"${first.tourTitle}" returns late on ${firstEndDate} (${first.returnTime}), leaving a tight turnaround before "${second.tourTitle}" departs at ${second.departureTime} on ${second.date}.`,
              itemIds: [first.id, second.id],
              affectedDates: [firstEndDate!, second.date],
              suggestions: moveSecond ? [moveSecond] : undefined,
            });
          }
        };
        checkLateReturn(a, b);
        checkLateReturn(b, a);

        if (a.departureCitySlug !== b.departureCitySlug) {
          // Different departure cities across northern vs Sahel regions: warn about hotel transfer base
          const northernCities = new Set(["tunis", "hammamet"]);
          const aIsNorth = northernCities.has(a.departureCitySlug);
          const bIsNorth = northernCities.has(b.departureCitySlug);
          if (aIsNorth !== bIsNorth) {
            conflicts.push({
              id: `city-region-${a.id}-${b.id}`,
              code: "INCOMPATIBLE_DEPARTURE_CITY",
              severity: "warning",
              message: `Departure cities span northern (${formatCityLabel(aIsNorth ? a.departureCitySlug : b.departureCitySlug)}) and Sahel (${formatCityLabel(aIsNorth ? b.departureCitySlug : a.departureCitySlug)}) regions; confirm your hotel base.`,
              itemIds: [a.id, b.id],
              affectedDates: [a.date, b.date].sort(),
            });
          }
        }
      }
    }
  }

  return conflicts;
}

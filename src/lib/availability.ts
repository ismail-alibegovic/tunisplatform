import {
  addDaysToIsoDate,
  parseIsoDate,
  toIsoDateString,
} from "@/lib/utils";
import type {
  DayOfWeek,
  DepartureHubSlug,
  Tour,
  TourAvailability,
  TourDepartureOption,
} from "@/types/domain";

export type AvailabilityErrorCode =
  | "INVALID_DATE"
  | "PAST_DATE"
  | "OUT_OF_SEASON"
  | "DAY_OF_WEEK_UNAVAILABLE"
  | "BLACKOUT_DATE"
  | "MIN_ADVANCE_NOT_MET"
  | "MAX_ADVANCE_EXCEEDED"
  | "CITY_NOT_SUPPORTED";

export interface DateValidationResult {
  available: boolean;
  code?: AvailabilityErrorCode;
  reason?: string;
}

export interface ValidateAvailabilityOptions {
  availability: TourAvailability;
  date: string;
  referenceDate?: Date;
}

export function validateAvailabilityForDate({
  availability,
  date,
  referenceDate = new Date(),
}: ValidateAvailabilityOptions): DateValidationResult {
  const targetDate = parseIsoDate(date);
  if (!targetDate) {
    return {
      available: false,
      code: "INVALID_DATE",
      reason: "Please provide a valid date in YYYY-MM-DD format.",
    };
  }

  const todayIso = toIsoDateString(referenceDate);
  if (date < todayIso) {
    return {
      available: false,
      code: "PAST_DATE",
      reason: "Selected date is in the past.",
    };
  }

  if (availability.seasonStart && date < availability.seasonStart) {
    return {
      available: false,
      code: "OUT_OF_SEASON",
      reason: `This excursion operates starting ${availability.seasonStart}.`,
    };
  }

  if (availability.seasonEnd && date > availability.seasonEnd) {
    return {
      available: false,
      code: "OUT_OF_SEASON",
      reason: `This excursion operates until ${availability.seasonEnd}.`,
    };
  }

  if (availability.blackoutDates.includes(date)) {
    return {
      available: false,
      code: "BLACKOUT_DATE",
      reason: "Selected date is unavailable due to an operational blackout.",
    };
  }

  const dayOfWeek = targetDate.getDay() as DayOfWeek;
  if (!availability.availableDaysOfWeek.includes(dayOfWeek)) {
    return {
      available: false,
      code: "DAY_OF_WEEK_UNAVAILABLE",
      reason: "This excursion does not depart on the selected day of the week.",
    };
  }

  const todayMidnight = parseIsoDate(todayIso);
  if (todayMidnight) {
    const diffDays = Math.round(
      (targetDate.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diffDays > availability.maxAdvanceDays) {
      return {
        available: false,
        code: "MAX_ADVANCE_EXCEEDED",
        reason: `Bookings open up to ${availability.maxAdvanceDays} days in advance.`,
      };
    }

    if (availability.minAdvanceHours > 0) {
      const targetStartMs = targetDate.getTime() + 8 * 60 * 60 * 1000;
      const hoursAhead =
        (targetStartMs - referenceDate.getTime()) / (1000 * 60 * 60);
      if (hoursAhead < availability.minAdvanceHours) {
        return {
          available: false,
          code: "MIN_ADVANCE_NOT_MET",
          reason: `Requires at least ${availability.minAdvanceHours} hours advance notice.`,
        };
      }
    }
  }

  return { available: true };
}

export function isDateAvailableForTour(
  tour: Pick<Tour, "departureOptions">,
  date: string,
  citySlug?: DepartureHubSlug,
  referenceDate: Date = new Date(),
): DateValidationResult {
  const option: TourDepartureOption | undefined = citySlug
    ? tour.departureOptions.find((opt) => opt.citySlug === citySlug)
    : tour.departureOptions.find((opt) => opt.isAvailable) ??
      tour.departureOptions[0];

  if (!option || !option.isAvailable) {
    return {
      available: false,
      code: "CITY_NOT_SUPPORTED",
      reason: citySlug
        ? `This excursion does not depart from ${citySlug}.`
        : "No active departure option available for this excursion.",
    };
  }

  return validateAvailabilityForDate({
    availability: option.availability,
    date,
    referenceDate,
  });
}

export function getNextAvailableDates(
  tour: Pick<Tour, "departureOptions">,
  citySlug?: DepartureHubSlug,
  count = 5,
  referenceDate: Date = new Date(),
): string[] {
  const results: string[] = [];
  const startIso = toIsoDateString(referenceDate);

  for (let offset = 0; offset < 120 && results.length < count; offset += 1) {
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
  | "INCOMPATIBLE_DEPARTURE_CITY";

export interface TripConflict {
  id: string;
  code: TripConflictCode;
  severity: "error" | "warning";
  message: string;
  itemIds: [string, string];
  affectedDates: string[];
}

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
): boolean {
  const aStart = parseMinutesFromClock(a.departureTime);
  const aEnd = parseMinutesFromClock(a.returnTime);
  const bStart = parseMinutesFromClock(b.departureTime);
  const bEnd = parseMinutesFromClock(b.returnTime);

  if (aStart !== null && aEnd !== null && bStart !== null && bEnd !== null) {
    // Require a 45-minute buffer between excursions on the same day
    const buffer = 45;
    return aStart < bEnd + buffer && bStart < aEnd + buffer;
  }

  // Fallback when explicit clock strings are omitted: two excursions >= 4h each on the same day collide
  return a.durationHours + b.durationHours > 8 || a.durationHours >= 5 || b.durationHours >= 5;
}

export function detectTripConflicts(items: PlannedTripItem[]): TripConflict[] {
  const conflicts: TripConflict[] = [];

  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i];
      const b = items[j];

      const aDates = getCoveredDates(a.date, a.durationDays);
      const bDates = getCoveredDates(b.date, b.durationDays);
      const overlappingDates = aDates.filter((d) => bDates.includes(d));

      if (a.tourSlug === b.tourSlug && a.date === b.date) {
        conflicts.push({
          id: `dup-${a.id}-${b.id}`,
          code: "DUPLICATE_TOUR_SAME_DAY",
          severity: "error",
          message: `"${a.tourTitle}" is scheduled twice on ${a.date}.`,
          itemIds: [a.id, b.id],
          affectedDates: [a.date],
        });
        continue;
      }

      if (overlappingDates.length > 0 && (a.durationDays > 1 || b.durationDays > 1)) {
        const multiDayTour = a.durationDays > 1 ? a : b;
        const otherTour = a.durationDays > 1 ? b : a;
        conflicts.push({
          id: `multiday-${a.id}-${b.id}`,
          code: "MULTI_DAY_OVERLAP",
          severity: "error",
          message: `"${multiDayTour.tourTitle}" (${multiDayTour.durationDays}-day itinerary) overlaps with "${otherTour.tourTitle}" on ${overlappingDates.join(", ")}.`,
          itemIds: [a.id, b.id],
          affectedDates: overlappingDates,
        });
      } else if (a.date === b.date) {
        if (a.departureCitySlug !== b.departureCitySlug) {
          conflicts.push({
            id: `city-sameday-${a.id}-${b.id}`,
            code: "INCOMPATIBLE_DEPARTURE_CITY",
            severity: "error",
            message: `Cannot depart from both ${a.departureCitySlug} and ${b.departureCitySlug} on ${a.date}.`,
            itemIds: [a.id, b.id],
            affectedDates: [a.date],
          });
        }

        if (checkSameDayTimeOverlap(a, b)) {
          conflicts.push({
            id: `sameday-${a.id}-${b.id}`,
            code: "SAME_DAY_OVERLAP",
            severity: "error",
            message: `"${a.tourTitle}" and "${b.tourTitle}" have overlapping schedules on ${a.date}.`,
            itemIds: [a.id, b.id],
            affectedDates: [a.date],
          });
        }
      } else if (a.departureCitySlug !== b.departureCitySlug) {
        // Different hubs across different days in one trip plan: warn about hotel base mismatch
        const northernHubs = new Set(["tunis", "hammamet"]);
        const aIsNorth = northernHubs.has(a.departureCitySlug);
        const bIsNorth = northernHubs.has(b.departureCitySlug);
        if (aIsNorth !== bIsNorth) {
          conflicts.push({
            id: `city-region-${a.id}-${b.id}`,
            code: "INCOMPATIBLE_DEPARTURE_CITY",
            severity: "warning",
            message: `Departure hubs span northern (${aIsNorth ? a.departureCitySlug : b.departureCitySlug}) and Sahel (${aIsNorth ? b.departureCitySlug : a.departureCitySlug}) regions; confirm your hotel transfer base.`,
            itemIds: [a.id, b.id],
            affectedDates: [a.date, b.date].sort(),
          });
        }
      }
    }
  }

  return conflicts;
}

import { isDateAvailableForTour } from "@/lib/availability";
import { parseClock } from "@/lib/dayline";
import { daysBetween, type TripPlan } from "@/lib/tripPlan";
import { addDaysToIsoDate } from "@/lib/utils";
import type { DepartureHubSlug, Tour } from "@/types/domain";

/** Every day a trip takes, the first one included. */
export const spanOf = (date: string, days: number) =>
  Array.from({ length: days }, (_, i) => addDaysToIsoDate(date, i) ?? date);

/** How far ahead the planner looks for a departure. */
const LOOKAHEAD_DAYS = 365;

/**
 * The first day an excursion runs, from a date on and around the free days.
 * Booking notice counts from now, so `from` itself is a candidate too.
 */
export function nextOpenDate(
  tour: Tour,
  city: DepartureHubSlug,
  from: string,
  keepFree: readonly string[],
  now: Date = new Date(),
): string {
  for (const date of spanOf(from, LOOKAHEAD_DAYS)) {
    if (spanOf(date, tour.durationDays).some((day) => keepFree.includes(day))) {
      continue;
    }
    if (isDateAvailableForTour(tour, date, city, now).available) return date;
  }
  return from;
}

export type Placement =
  /** The first day inside the holiday when it runs, with nothing else planned. */
  | { kind: "in-range"; date: string; city: DepartureHubSlug }
  /** No such day inside the holiday; it runs next after the last day. */
  | { kind: "after-range"; date: string; city: DepartureHubSlug }
  /** It does not run on any free day we can find; placed for the guest to choose. */
  | { kind: "no-departure"; date: string; city: DepartureHubSlug };

/**
 * Where a new excursion goes. It leaves from the guest's town when it can,
 * otherwise from the first town that runs it. Inside the holiday first, on
 * a day it runs whose whole length is free. Nothing already planned moves,
 * and the holiday's dates do not change: a day after the last one is
 * reported, never applied silently.
 */
export function placeNewTrip(
  tour: Tour,
  guestCity: DepartureHubSlug,
  range: { start: string; end: string },
  busy: readonly string[],
  now: Date = new Date(),
): Placement {
  const city = tour.departureCitySlugs.includes(guestCity)
    ? guestCity
    : (tour.departureOptions.find((option) => option.isAvailable)?.citySlug ?? guestCity);
  const busySet = new Set(busy);
  const free = (date: string) => spanOf(date, tour.durationDays).every((day) => !busySet.has(day));
  const holiday = spanOf(range.start, Math.max(1, daysBetween(range.start, range.end) + 1));

  for (const date of holiday) {
    if (spanOf(date, tour.durationDays).at(-1)! > range.end) break;
    if (free(date) && isDateAvailableForTour(tour, date, city, now).available) {
      return { kind: "in-range", date, city };
    }
  }
  const later = nextOpenDate(tour, city, range.start, busy, now);
  if (isDateAvailableForTour(tour, later, city, now).available && free(later)) {
    return { kind: "after-range", date: later, city };
  }
  // Nothing found: the first free day of the holiday, for the guest to change.
  const firstFree = holiday.find(free) ?? range.start;
  return { kind: "no-departure", date: firstFree, city };
}

/**
 * Adds excursions and places to a plan already in progress. What is there
 * keeps its days, and nothing is added twice.
 */
export function addToPlan(
  plan: TripPlan,
  incoming: { trips: Omit<TripPlan["trips"][number], "date">[]; placeIds: string[] },
  tourBySlug: ReadonlyMap<string, Tour>,
): TripPlan {
  const trips = [...plan.trips];
  const daysOf = (slug: string) => tourBySlug.get(slug)?.durationDays ?? 1;
  let after = plan.start;
  for (const trip of trips) {
    const next = addDaysToIsoDate(trip.date, daysOf(trip.slug)) ?? after;
    if (next > after) after = next;
  }
  for (const { slug, city } of incoming.trips) {
    const tour = tourBySlug.get(slug);
    if (!tour || trips.some((trip) => trip.slug === slug)) continue;
    const date = nextOpenDate(tour, city, after, plan.freeDates);
    trips.push({ slug, city, date });
    after = addDaysToIsoDate(date, tour.durationDays) ?? date;
  }
  const end = trips.reduce((last, trip) => {
    const day = addDaysToIsoDate(trip.date, daysOf(trip.slug) - 1) ?? trip.date;
    return day > last ? day : last;
  }, plan.end);

  const places = [...plan.places];
  const busy = new Set([
    ...plan.freeDates,
    ...places.map((place) => place.date),
    ...trips.flatMap((trip) => spanOf(trip.date, daysOf(trip.slug))),
  ]);
  for (const id of incoming.placeIds) {
    if (places.some((place) => place.id === id)) continue;
    const date =
      spanOf(plan.start, daysBetween(plan.start, end) + 1).find(
        (day) => !busy.has(day),
      ) ?? plan.start;
    places.push({ id, date });
    busy.add(date);
  }
  return { ...plan, end, trips, places };
}

/** Minutes after midnight a trip leaves and is back on one day. */
export interface TimeWindow {
  start: number;
  end: number;
}

const WHOLE_DAY: TimeWindow = { start: 0, end: 24 * 60 };

/**
 * The part of each day a trip takes, from its timetable for that town.
 * Days of a multi-day trip are taken whole; a one-day trip without times
 * is taken whole too, so nothing is ever squeezed in next to it.
 */
export function windowsOf(tour: Tour, city: DepartureHubSlug): TimeWindow[] {
  if (tour.durationDays > 1) return Array.from({ length: tour.durationDays }, () => WHOLE_DAY);
  const option =
    tour.departureOptions.find((o) => o.citySlug === city) ?? tour.departureOptions[0];
  const start = option ? parseClock(option.schedule.departureTime) : null;
  const end = option ? parseClock(option.schedule.returnTime) : null;
  return [start !== null && end !== null && end > start ? { start, end } : WHOLE_DAY];
}

/** Two trips on one day clash when their times overlap, with half an hour to spare. */
export function windowsOverlap(a: TimeWindow, b: TimeWindow, margin = 30): boolean {
  return a.start < b.end + margin && b.start < a.end + margin;
}

export interface PlannedTrip {
  id: string;
  tour: Tour;
  date: string;
  city: DepartureHubSlug;
}

/** What each day already holds, as time windows, leaving one trip out. */
export function occupiedDays(
  trips: readonly PlannedTrip[],
  exceptId?: string,
): Map<string, TimeWindow[]> {
  const days = new Map<string, TimeWindow[]>();
  for (const trip of trips) {
    if (trip.id === exceptId) continue;
    windowsOf(trip.tour, trip.city).forEach((window, i) => {
      const day = addDaysToIsoDate(trip.date, i) ?? trip.date;
      days.set(day, [...(days.get(day) ?? []), window]);
    });
  }
  return days;
}

export type DayChoiceReason = "busy" | "not-running" | "past-stay";

export interface DayChoice {
  date: string;
  /** Null when the trip fits; otherwise why it cannot go there. */
  blocked: DayChoiceReason | null;
}

/**
 * The days of the stay a trip could go on: free at its hours, running that
 * day from that town, and back before the stay ends.
 */
export function dayChoicesFor(
  trip: PlannedTrip,
  stayDays: readonly string[],
  occupied: Map<string, TimeWindow[]>,
  now: Date = new Date(),
): DayChoice[] {
  const last = stayDays.at(-1);
  const windows = windowsOf(trip.tour, trip.city);
  return stayDays.map((date) => {
    const span = spanOf(date, trip.tour.durationDays);
    if (last && span.at(-1)! > last) return { date, blocked: "past-stay" };
    const clash = span.some((day, i) =>
      (occupied.get(day) ?? []).some((other) => windowsOverlap(windows[i], other)),
    );
    if (clash) return { date, blocked: "busy" };
    if (!isDateAvailableForTour(trip.tour, date, trip.city, now).available) {
      return { date, blocked: "not-running" };
    }
    return { date, blocked: null };
  });
}

/** Whether a trip runs on at least one day of the stay, ignoring what is planned. */
export function runsDuringStay(
  tour: Tour,
  city: DepartureHubSlug,
  stayDays: readonly string[],
  now: Date = new Date(),
): boolean {
  const last = stayDays.at(-1);
  return stayDays.some(
    (date) =>
      (!last || spanOf(date, tour.durationDays).at(-1)! <= last) &&
      isDateAvailableForTour(tour, date, city, now).available,
  );
}

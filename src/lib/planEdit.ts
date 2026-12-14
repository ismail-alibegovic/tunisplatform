import { getNextAvailableDates } from "@/lib/availability";
import { daysBetween, type TripPlan } from "@/lib/tripPlan";
import { addDaysToIsoDate, parseIsoDate } from "@/lib/utils";
import type { DepartureHubSlug, Tour } from "@/types/domain";

const spanOf = (date: string, days: number) =>
  Array.from({ length: days }, (_, i) => addDaysToIsoDate(date, i) ?? date);

/** The first day an excursion runs, from a date on and around the free days. */
export function nextOpenDate(
  tour: Tour,
  city: DepartureHubSlug,
  from: string,
  keepFree: readonly string[],
): string {
  const dates = getNextAvailableDates(
    tour,
    city,
    8,
    parseIsoDate(from) ?? new Date(),
  );
  return (
    dates.find(
      (date) =>
        !spanOf(date, tour.durationDays).some((day) => keepFree.includes(day)),
    ) ?? from
  );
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

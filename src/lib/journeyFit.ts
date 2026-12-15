import type { TripPlan } from "@/lib/tripPlan";
import { addDaysToIsoDate } from "@/lib/utils";
import type { JourneyPace, JourneyRegion } from "@/types/domain";

/** The south is a long drive from the coast; these need their own days. */
const SOUTH: JourneyRegion[] = ["oases", "dunes", "ksour"];
/** Areas a day covers, by pace: a calm journey gives each area more time. */
const AREAS_PER_DAY: Record<JourneyPace, number> = {
  calm: 0.75,
  balanced: 1,
  full: 1.5,
};

export type FitNotice =
  /** Fewer days than the ready route it started from. */
  | { kind: "shorter"; days: number; routeDays: number }
  /** More areas than the days comfortably hold. */
  | { kind: "crowded"; days: number; need: number }
  /** The journey falls on days already in the hotel day plan. */
  | { kind: "plan"; dates: string[] };

/** First and last day of the journey; arrival is day one. */
export function getJourneyDates(arrival: string, days: number) {
  return { start: arrival, end: addDaysToIsoDate(arrival, days - 1) ?? arrival };
}

/** The fewest days that suit these areas at this pace, never below three. */
export function getDaysNeeded(regions: JourneyRegion[], pace: JourneyPace) {
  if (regions.length === 0) return 0;
  const south = regions.some((region) => SOUTH.includes(region));
  const coast = regions.some((region) => !SOUTH.includes(region));
  // Getting down to the Sahara and back costs about a day of driving.
  const drive = south && coast ? 1 : 0;
  return Math.max(3, Math.ceil(regions.length / AREAS_PER_DAY[pace]) + drive);
}

/**
 * Plain checks on what the traveller asked for. They advise; the request can
 * still be sent, because the team settles the real route.
 */
export function checkJourneyFit({
  days,
  regions,
  pace,
  routeDays,
  arrival,
  plan,
}: {
  days: number;
  regions: JourneyRegion[];
  pace: JourneyPace;
  /** Length of the ready circuit the journey started from. */
  routeDays?: number;
  /** Arrival as an ISO date, when known. */
  arrival?: string;
  /** The hotel day plan kept in this browser, if any. */
  plan?: TripPlan | null;
}): FitNotice[] {
  const notices: FitNotice[] = [];
  if (routeDays && days < routeDays) {
    notices.push({ kind: "shorter", days, routeDays });
  }
  const need = getDaysNeeded(regions, pace);
  if (days < need) notices.push({ kind: "crowded", days, need });

  if (arrival && plan) {
    const { start, end } = getJourneyDates(arrival, days);
    const booked = [
      ...plan.trips.map(({ date }) => date),
      ...plan.places.map(({ date }) => date),
    ];
    const dates = [...new Set(booked)]
      .filter((date) => date >= start && date <= end)
      .sort();
    if (dates.length > 0) notices.push({ kind: "plan", dates });
  }
  return notices;
}

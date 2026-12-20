/**
 * The operator's circuit season: every multi-day circuit (three days or more)
 * runs only from November to April inclusive. May to October is closed. This is
 * an operating restriction, not advice, so it is checked for the whole trip:
 * a circuit may not start in April and end in May.
 *
 * Two-day Sahara excursions are not circuits and keep their own months.
 *
 * Every date check on the site goes through `validateAvailabilityForDate`,
 * which calls `circuitSeasonViolation` here, so the catalogue, product pages,
 * planner, saved, compare, packages, price list and booking all agree.
 */
import { CIRCUIT_MIN_DAYS } from "@/lib/publicCatalogue";

/** November to April, in calendar order of the season. */
export const CIRCUIT_SEASON_MONTHS = [11, 12, 1, 2, 3, 4] as const;

/** Months as data writes them (ascending), for operatingMonths. */
export const CIRCUIT_OPERATING_MONTHS = [1, 2, 3, 4, 11, 12] as const;

export function isCircuitDuration(durationDays: number | undefined): boolean {
  return (durationDays ?? 1) >= CIRCUIT_MIN_DAYS;
}

export function isCircuitSeasonMonth(month: number): boolean {
  return (CIRCUIT_SEASON_MONTHS as readonly number[]).includes(month);
}

function parseIso(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 ? date : null;
}

/** The last calendar day of a trip that starts on `startIso` and lasts `durationDays`. */
export function tripEndDate(startIso: string, durationDays: number): string | null {
  const start = parseIso(startIso);
  if (!start) return null;
  start.setUTCDate(start.getUTCDate() + Math.max(1, durationDays) - 1);
  return start.toISOString().slice(0, 10);
}

export type CircuitSeasonViolation = "starts-out-of-season" | "ends-out-of-season";

/**
 * Null when a circuit starting on `startIso` stays inside November–April for
 * every day; otherwise why not. The season is continuous from 1 November to
 * 30 April, so checking the first and last day covers every day between.
 */
export function circuitSeasonViolation(
  startIso: string,
  durationDays: number,
): CircuitSeasonViolation | null {
  const start = parseIso(startIso);
  const endIso = tripEndDate(startIso, durationDays);
  if (!start || !endIso) return "starts-out-of-season";
  if (!isCircuitSeasonMonth(start.getUTCMonth() + 1)) return "starts-out-of-season";
  if (!isCircuitSeasonMonth(Number(endIso.slice(5, 7)))) return "ends-out-of-season";
  return null;
}

/** The latest start date in the season for a circuit of this length (in the year of `startIso`'s season). */
export function lastCircuitStartBeforeMay(year: number, durationDays: number): string {
  const endOfApril = new Date(Date.UTC(year, 3, 30));
  endOfApril.setUTCDate(endOfApril.getUTCDate() - (Math.max(1, durationDays) - 1));
  return endOfApril.toISOString().slice(0, 10);
}

/**
 * Pure helpers for the circuit departure calendar. Dates are ISO strings
 * (YYYY-MM-DD) read as calendar days, never as instants, so the grid is the
 * same in every browser time zone. Weeks start on Monday.
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM" of an ISO date. */
export const monthOf = (iso: string) => iso.slice(0, 7);

/** Days in a month; `month` is 1–12. */
function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * The weeks of a month, Monday first. Each week has seven cells: an ISO date
 * inside the month, or null for padding before the 1st and after the last day.
 */
export function monthGrid(monthKey: string): (string | null)[][] {
  const [year, month] = monthKey.split("-").map(Number);
  // getUTCDay: 0 = Sunday. Shift so Monday = 0.
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let day = 1; day <= daysInMonth(year, month); day += 1) {
    cells.push(`${year}-${pad(month)}-${pad(day)}`);
  }
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** The months that hold at least one of `dates`, in order. */
export function calendarMonths(dates: readonly string[]): string[] {
  return [...new Set(dates.map(monthOf))].sort();
}

/** `iso` moved by `days` calendar days. */
export function shiftIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/**
 * The nearest date in `available` from `from`, stepping `step` days at a time
 * (±1 for a day, ±7 for a week). Null when none is found within `limitDays`.
 */
export function nearestAvailable(
  from: string,
  step: number,
  available: ReadonlySet<string>,
  limitDays = 200,
): string | null {
  let iso = from;
  for (let travelled = 0; travelled < limitDays; travelled += Math.abs(step)) {
    iso = shiftIso(iso, step);
    if (available.has(iso)) return iso;
  }
  return null;
}

/** Monday-first weekday names for a locale, from a known Monday (2024-01-01). */
export function weekdayNames(intlLocale: string): { short: string; long: string }[] {
  const short = new Intl.DateTimeFormat(intlLocale, { weekday: "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(intlLocale, { weekday: "long", timeZone: "UTC" });
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.UTC(2024, 0, 1 + i));
    return { short: short.format(date), long: long.format(date) };
  });
}

/** "March 2027" in the locale; the standalone month form where the language has one. */
export function monthTitle(monthKey: string, intlLocale: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat(intlLocale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
}

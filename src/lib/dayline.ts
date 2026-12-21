/** Longest excursion still called half a day. */
export const HALF_DAY_MAX_HOURS = 6;

/** The day line runs from 6:00 to 22:00, the waking part of a hotel day. */
export const DAY_START_MINUTES = 6 * 60;
export const DAY_END_MINUTES = 22 * 60;

/** Reads the leading HH:MM of a schedule string ("19:30 (+1 day)" → 1170). */
export function parseClock(value: string | undefined): number | null {
  if (!value) return null;
  const match = /(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** "07:45" → "7:45". Drops any "(+1 day)" suffix. */
export function formatClock(value: string | undefined): string {
  if (!value) return "";
  const minutes = parseClock(value);
  if (minutes === null) return value;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Position on the day line in percent, clamped to the visible day. */
export function dayPercent(minutes: number): number {
  const span = DAY_END_MINUTES - DAY_START_MINUTES;
  const raw = ((minutes - DAY_START_MINUTES) / span) * 100;
  return Math.round(Math.min(100, Math.max(0, raw)) * 100) / 100;
}

export interface DaySpan {
  left: number;
  width: number;
  out: string;
  back: string;
}

/** On longer trips `width` can be negative: the last day may end before the first began. */
export function getDaySpan(
  departure: string | undefined,
  back: string | undefined,
  days = 1,
): DaySpan | null {
  const from = parseClock(departure);
  const to = parseClock(back);
  if (from === null || to === null) return null;
  const left = dayPercent(from);
  return {
    left,
    width: days > 1 ? dayPercent(to) - left : Math.max(2, dayPercent(to) - left),
    out: formatClock(departure),
    back: formatClock(back),
  };
}

/**
 * Latest return to the hotel a visitor can ask for, in minutes after midnight.
 * "Before lunch" means back by 13:00.
 */
export const RETURN_LIMITS = {
  lunch: 13 * 60,
  "14": 14 * 60,
  "17": 17 * 60,
  "19": 19 * 60,
} as const;
export type ReturnBy = "any" | keyof typeof RETURN_LIMITS;
export const RETURN_BY_VALUES: ReturnBy[] = ["any", "lunch", "14", "17", "19"];

/** A trip with a night away is never back the same day, whatever its clock says. */
export function isBackBy(
  schedule: { returnTime?: string; durationDays: number },
  returnBy: ReturnBy,
): boolean {
  if (returnBy === "any") return true;
  const back = parseClock(schedule.returnTime);
  return (
    schedule.durationDays === 1 &&
    !schedule.returnTime?.includes("+") &&
    back !== null &&
    back <= RETURN_LIMITS[returnBy]
  );
}

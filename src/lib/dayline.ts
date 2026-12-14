/** Longest excursion still called half a day. */
export const HALF_DAY_MAX_HOURS = 6;

/** The day line runs from 6:00 to 22:00, the waking part of a hotel day. */
export const DAY_START_MINUTES = 6 * 60;
export const DAY_END_MINUTES = 22 * 60;

/** Reads the leading HH:MM of a schedule string ("19:30 (+1 day)" → 1170). */
export function parseClock(value: string): number | null {
  const match = /(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** "07:45" → "7:45". Drops any "(+1 day)" suffix. */
export function formatClock(value: string): string {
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
  departure: string,
  back: string,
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

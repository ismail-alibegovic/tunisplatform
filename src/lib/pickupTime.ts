import { tx } from "@/lib/i18n/catalog";
/**
 * Pickup zones carry one generic window per town ("06:15 – 09:15 (tour
 * dependent)"), written for morning departures. Shown next to an afternoon
 * excursion it contradicts the departure time, so it is left out there and the
 * page says the time is confirmed with the booking instead. No time is made up.
 */

const CLOCK = /(\d{1,2}):(\d{2})/g;

function minutes(clock: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(clock.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Earliest a pickup can sensibly start before the departure, in minutes. */
const MAX_EARLY = 90;
/** Latest a window can open after the departure (meeting points), in minutes. */
const MAX_LATE = 60;

/**
 * The zone's window when it fits the excursion's departure, otherwise null.
 * A window that cannot be read is returned unchanged.
 */
export function pickupWindowFor(
  zoneWindow: string | undefined,
  departureTime: string,
): string | null {
  if (!zoneWindow) return null;
  const departure = minutes(departureTime);
  // No confirmed departure ("—"): a generic zone window would be a made-up time.
  if (departure === null && /\d:\d{2}/.test(zoneWindow)) return null;
  const times = [...zoneWindow.matchAll(CLOCK)].map(
    (m) => Number(m[1]) * 60 + Number(m[2]),
  );
  if (departure === null || times.length < 2) return zoneWindow;
  const [start, end] = times;
  const fits = departure >= start && departure <= end + MAX_EARLY;
  const meetsLate = departure < start && start - departure <= MAX_LATE;
  return fits || meetsLate ? zoneWindow : null;
}

export function pickupConfirmedLabel(locale: string): string {
  return tx(locale, "Time confirmed with your booking", "Godzina potwierdzana przy rezerwacji");
}

/** The window to show, or the "confirmed with your booking" line. */
export function pickupWindowText(
  zoneWindow: string | undefined,
  departureTime: string,
  locale: string,
): string {
  return (
    pickupWindowFor(zoneWindow, departureTime) ??
    (minutes(departureTime) === null ? guideConfirmsLabel(locale) : pickupConfirmedLabel(locale))
  );
}

/** Said instead of a clock time when the operator has not confirmed one. */
export function guideConfirmsLabel(locale: string): string {
  return tx(locale, "Your guide confirms the pickup time", "Godzinę odbioru potwierdza przewodnik");
}

/** "07:45" as given, or the guide line when there is no confirmed time ("—"). */
export function scheduleTimeText(time: string | undefined, locale: string): string {
  return time && minutes(time) !== null ? time : guideConfirmsLabel(locale);
}

/** "07:45 – 17:15", or the guide line when the departure is not confirmed. */
export function scheduleSpanText(departure: string, back: string, locale: string): string {
  return minutes(departure) === null ? guideConfirmsLabel(locale) : `${departure} – ${back}`;
}

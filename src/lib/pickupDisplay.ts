import type { ActiveLocale } from "@/config/locales";
import { tx } from "@/lib/i18n/catalog";
import { getPackagesCopy } from "@/lib/i18n/packages";

export interface PickupTimeFields {
  pickupTime?: string;
  pickupTimeStatus?: "scheduled" | "guide-confirmed";
  pickupSession?: "morning" | "afternoon";
}

/**
 * One line for summaries, vouchers and e-mails: the planned pickup time, or
 * that the guide confirms it. Returns null for bookings without a hotel
 * pickup schedule, so nothing is shown for them.
 */
export function pickupTimeLine(
  locale: string | undefined,
  fields: PickupTimeFields | undefined,
): string | null {
  if (!fields?.pickupTimeStatus) return null;
  if (fields.pickupTimeStatus === "scheduled" && fields.pickupTime) {
    const session =
      fields.pickupSession === "morning"
        ? tx(locale, "morning departure", "wyjazd rano")
        : fields.pickupSession === "afternoon"
          ? tx(locale, "afternoon departure", "wyjazd po południu")
          : "";
    const base = tx(locale, "Planned pickup {0}", "Planowany odbiór {0}", fields.pickupTime);
    return session ? `${base} (${session})` : base;
  }
  return tx(
    locale,
    "Pickup time confirmed by your guide",
    "Godzinę odbioru potwierdzi przewodnik",
  );
}

export const PICKUP_RECONFIRM_NOTE = (locale: string | undefined) =>
  tx(
    locale,
    "Times follow the operator's timetable and are reconfirmed before your trip.",
    "Godziny wynikają z rozkładu operatora i są potwierdzane przed wyjazdem.",
  );

/** "Morning 07:00–07:50 · Afternoon 13:15–14:15", or a single range. */
export function formatPickupRanges(
  locale: string | undefined,
  ranges: { from: string; to: string; session: "morning" | "afternoon" | null }[],
  options: { labels?: boolean } = {},
): string {
  const labels = options.labels ?? true;
  return ranges
    .map((r) => {
      const span = r.from === r.to ? r.from : `${r.from}–${r.to}`;
      if (!labels) return span;
      return r.session === "morning"
        ? `${tx(locale, "Morning", "Rano")} ${span}`
        : r.session === "afternoon"
          ? `${tx(locale, "Afternoon", "Po południu")} ${span}`
          : span;
    })
    .join(" · ");
}

/** The guest's hotel, or that it is still to come. */
export function shownHotel(booking: { hotelName?: string; pickupHotel: string }, locale: ActiveLocale): string {
  return booking.hotelName?.trim() || booking.pickupHotel.trim() || getPackagesCopy(locale).booking.toConfirm;
}

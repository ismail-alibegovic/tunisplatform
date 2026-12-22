import type { ActiveLocale } from "@/config/locales";
import { tx } from "@/lib/i18n/catalog";
import type { Tier } from "@/lib/packages";

/**
 * Shared one and two-day trips run once this many people, children included,
 * have booked the departure. It is counted over the whole departure, not per
 * booking. VIP trips and circuits are arranged for the party itself.
 */
export const DEPARTURE_MINIMUM = 4;

export function needsDepartureMinimum({ tier, durationDays }: { tier: Tier; durationDays: number }): boolean {
  return tier === "standard" && durationDays <= 2;
}

export function getDepartureRuleCopy(locale: ActiveLocale): { line: string; short: string; below: string } {
  return {
    line: tx(
      locale,
      "Departures need at least {0} people. Other travellers may join you in the vehicle.",
      "Wyjazd odbywa się, gdy zbiorą się co najmniej {0} osoby. W pojeździe mogą być też inni podróżni.",
      DEPARTURE_MINIMUM,
    ),
    /** One line on a package card. */
    short: tx(locale, "Runs with at least {0} people", "Wyjazd od {0} osób", DEPARTURE_MINIMUM),
    below: tx(
      locale,
      "If fewer than {0} people book, the trip can go for a supplement or is cancelled.",
      "Gdy zapisze się mniej niż {0} osoby, wycieczka może odbyć się za dopłatą albo zostaje odwołana.",
      DEPARTURE_MINIMUM,
    ),
  };
}

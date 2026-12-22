/**
 * Nights in a desert camp are available only from December to March. The rule
 * covers the whole trip, so a trip with a camp night is over by 31 March.
 *
 * A tour whose programme always includes such a night carries `campNight`. Where
 * the guest chooses between a hotel and a camp, only the camp choice is bound:
 * read the tour through `campNightOf` before asking about its dates.
 */
import { tripEndDate, type CircuitSeasonViolation } from "@/lib/circuitSeason";
import type { Booking, Tour } from "@/types/domain";

/** December to March, in calendar order of the season. */
export const CAMP_MONTHS = [12, 1, 2, 3] as const;

const isCampMonth = (month: number) => (CAMP_MONTHS as readonly number[]).includes(month);

/** Why a trip with a camp night is refused (English; the UI shows its own translated copy). */
export const CAMP_SEASON_MESSAGES: Record<CircuitSeasonViolation, string> = {
  "starts-out-of-season": "Nights in a desert camp are available from December to March only.",
  "ends-out-of-season":
    "Nights in a desert camp are available from December to March only, and this trip would end after 31 March.",
};

export function campSeasonViolation(startIso: string, durationDays: number): CircuitSeasonViolation | null {
  const endIso = tripEndDate(startIso, durationDays);
  if (!endIso || !isCampMonth(Number(startIso.slice(5, 7)))) return "starts-out-of-season";
  return isCampMonth(Number(endIso.slice(5, 7))) ? null : "ends-out-of-season";
}

/** The tour as the chosen option runs it: the camp option keeps the camp season. */
export function campNightOf<T extends { campNight?: boolean }>(tour: T, option: string | undefined): T {
  return option === "camp" && !tour.campNight ? { ...tour, campNight: true } : tour;
}

/** The option (camp or hotel) a booking was made with, where the tour has one. */
export function bookedOption(
  tour: Pick<Tour, "departureOptions">,
  booking: Pick<Booking, "departureCitySlug" | "variantId">,
): string | undefined {
  return tour.departureOptions
    .find((option) => option.citySlug === booking.departureCitySlug)
    ?.variants.find((variant) => variant.id === booking.variantId)?.option;
}

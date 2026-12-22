import type { ActiveLocale } from "@/config/locales";
import { DEPARTURE_MINIMUM, getDepartureRuleCopy, needsDepartureMinimum } from "@/lib/departureRule";
import type { Tier } from "@/lib/packages";

/**
 * How many people a shared trip needs to run. With the party given, a smaller
 * one also reads what happens when the departure stays below that.
 */
export function DepartureRuleNote({
  trips,
  people,
  locale,
  className,
}: {
  trips: readonly { tier: Tier; durationDays: number }[];
  people?: number;
  locale: ActiveLocale;
  className?: string;
}) {
  if (!trips.some(needsDepartureMinimum)) return null;
  const copy = getDepartureRuleCopy(locale);
  return (
    <p data-testid="departure-rule" className={className}>
      {copy.line}
      {people !== undefined && people < DEPARTURE_MINIMUM && ` ${copy.below}`}
    </p>
  );
}

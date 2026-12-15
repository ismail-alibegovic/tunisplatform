"use client";

import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { cn } from "@/lib/utils";

/** Excursions and circuits are never mixed in one table; this moves between them. */
export function CompareKinds({ active }: { active: "tours" | "circuits" }) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale).compare;
  const { compareTourSlugs, compareCircuitSlugs, isHydrated } =
    useTravelPreferences();
  const kinds = [
    ["tours", "/compare", compareTourSlugs.length],
    ["circuits", "/compare?kind=circuits", compareCircuitSlugs.length],
  ] as const;

  return (
    <nav aria-label={copy.kindsLabel} className="mb-6 sm:mb-8">
      <ul className="inline-flex rounded-full bg-linen p-1">
        {kinds.map(([kind, href, count]) => (
          <li key={kind}>
            <LocaleLink
              href={href}
              data-testid={`compare-kind-${kind}`}
              aria-current={kind === active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-bold transition-colors sm:px-5",
                kind === active
                  ? "bg-petrol text-ivory"
                  : "text-ink hover:bg-paper",
              )}
            >
              {copy.kinds[kind]}
              {isHydrated && count > 0 && (
                <span
                  className={cn(
                    "grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[13px] tabular-nums",
                    kind === active ? "bg-ivory text-petrol" : "bg-paper",
                  )}
                >
                  {count}
                </span>
              )}
            </LocaleLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

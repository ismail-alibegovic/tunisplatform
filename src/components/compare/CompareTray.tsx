"use client";

import { usePathname } from "next/navigation";
import { Columns3, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill } from "@/lib/i18n/pages";

/** Pages with their own bar at the foot, or where comparing is not the task. */
const HIDDEN_ON =
  /^\/[a-z]{2}\/(compare|checkout|booking|build-your-trip|map|tours\/|collections\/|circuits\/|tailor-made)/;
/** Where the circuit list is the one in play. */
const CIRCUIT_PAGES = /^\/[a-z]{2}\/circuits/;

export function CompareTray() {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).compare;
  const pathname = usePathname();
  const {
    compareTourSlugs,
    setCompareTours,
    compareCircuitSlugs,
    setCompareCircuits,
    isHydrated,
  } = useTravelPreferences();

  // Circuits on their own pages; elsewhere excursions, unless only circuits
  // have been picked.
  const circuits =
    CIRCUIT_PAGES.test(pathname) ||
    (compareTourSlugs.length === 0 && compareCircuitSlugs.length > 0);
  const slugs = circuits ? compareCircuitSlugs : compareTourSlugs;

  if (!isHydrated || slugs.length === 0 || HIDDEN_ON.test(pathname)) {
    return null;
  }

  return (
    <div
      data-action-bar
      data-testid="compare-tray"
      className="no-print fixed inset-x-3 bottom-[calc(var(--bar-bottom)+0.5rem)] z-30 mx-auto flex max-w-md items-center gap-2 rounded-[1.25rem] bg-paper py-2 pl-4 pr-2 text-ink ring-1 ring-sand shadow-[0_12px_34px_-12px_rgba(4,42,48,0.6)] lg:bottom-6"
    >
      <Columns3 className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
      <p aria-live="polite" className="min-w-0 flex-1 text-sm font-bold leading-tight">
        {fill(circuits ? getJourneysCopy(locale).compare.tray : copy.tray, {
          count: slugs.length,
        })}
      </p>
      <LocaleLink
        href={
          circuits
            ? `/compare?kind=circuits&circuits=${slugs.join(",")}`
            : `/compare?tours=${slugs.join(",")}`
        }
        data-testid="compare-open"
        className={buttonVariants({ variant: "petrol", size: "sm", className: "shrink-0" })}
      >
        {copy.open}
      </LocaleLink>
      <button
        type="button"
        data-testid="compare-clear"
        aria-label={copy.clear}
        onClick={() => (circuits ? setCompareCircuits : setCompareTours)([])}
        className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-linen"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Check, Columns3 } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";

export function CompareButton({
  slug,
  title,
  icon = false,
  kind = "tours",
  className,
}: {
  slug: string;
  /** Excursions and circuits are compared in separate lists. */
  kind?: "tours" | "circuits";
  title: string;
  /** Round button for the corner of a photo. */
  icon?: boolean;
  className?: string;
}) {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).compare;
  const prefs = useTravelPreferences();
  const circuits = kind === "circuits";
  const slugs = circuits ? prefs.compareCircuitSlugs : prefs.compareTourSlugs;
  const toggle = circuits ? prefs.toggleCompareCircuit : prefs.toggleCompareTour;
  const fullText = circuits ? getJourneysCopy(locale).compare.full : copy.full;
  const [full, setFull] = useState(false);
  const listed = prefs.isHydrated && slugs.includes(slug);

  return (
    <div className={cn("min-w-0", icon && "relative", className)}>
      <button
        type="button"
        data-testid={`compare-toggle-${slug}`}
        aria-pressed={listed}
        aria-label={fill(listed ? copy.removeLabel : copy.addLabel, { title })}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setFull(!toggle(slug));
        }}
        className={cn(
          "cursor-pointer transition-colors",
          icon
            ? "grid h-11 w-11 place-items-center rounded-full shadow-[0_4px_14px_-6px_rgba(4,42,48,0.5)] lg:h-10 lg:w-10"
            : "inline-flex min-h-11 items-center gap-2 text-sm font-bold hover:text-accent",
          icon
            ? listed
              ? "bg-petrol text-ivory"
              : "bg-ivory text-ink hover:bg-white"
            : listed
              ? "text-petrol"
              : "text-slate",
        )}
      >
        {icon &&
          (listed ? (
            <Check className="h-[1.15rem] w-[1.15rem]" strokeWidth={3} aria-hidden="true" />
          ) : (
            <Columns3 className="h-[1.15rem] w-[1.15rem]" strokeWidth={2} aria-hidden="true" />
          ))}
        {!icon && (
          <>
        <span
          className={cn(
            "grid h-6 w-6 place-items-center rounded-md border transition-colors",
            listed ? "border-petrol bg-petrol text-ivory" : "border-ink/30",
          )}
        >
          {listed ? (
            <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
          ) : (
            <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>
        {listed ? copy.added : copy.add}
          </>
        )}
      </button>
      <p
        role="status"
        className={cn(
          "text-[13px] font-semibold text-accent",
          icon && "absolute right-0 top-full mt-2 w-52 rounded-2xl bg-ivory p-3 leading-snug",
          !(full && !listed) && "sr-only",
        )}
      >
        {full && !listed ? fullText : ""}
      </p>
    </div>
  );
}

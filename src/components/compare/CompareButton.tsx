"use client";

import { useState } from "react";
import { Check, Columns3 } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";

export function CompareButton({
  slug,
  title,
  className,
}: {
  slug: string;
  title: string;
  className?: string;
}) {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).compare;
  const { compareTourSlugs, toggleCompareTour, isHydrated } =
    useTravelPreferences();
  const [full, setFull] = useState(false);
  const listed = isHydrated && compareTourSlugs.includes(slug);

  return (
    <div className={cn("min-w-0", className)}>
      <button
        type="button"
        data-testid={`compare-toggle-${slug}`}
        aria-pressed={listed}
        aria-label={fill(listed ? copy.removeLabel : copy.addLabel, { title })}
        onClick={() => setFull(!toggleCompareTour(slug))}
        className={cn(
          "inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold transition-colors hover:text-accent",
          listed ? "text-petrol" : "text-slate",
        )}
      >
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
      </button>
      <p
        role="status"
        className={cn(
          "text-[13px] font-semibold text-accent",
          !(full && !listed) && "sr-only",
        )}
      >
        {full && !listed ? copy.full : ""}
      </p>
    </div>
  );
}

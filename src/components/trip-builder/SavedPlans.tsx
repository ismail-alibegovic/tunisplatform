"use client";

import { Trash2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { formatDateLocalized } from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { getTripBuilderCopy } from "@/lib/i18n/tripBuilderCopy";
import type { SavedPlan } from "@/lib/tripPlan";

/** Plans kept on this device, to open again or delete. */
export function SavedPlans({
  onOpen,
  onRequest,
}: {
  onOpen: (plan: SavedPlan) => void;
  /** Goes straight to the booking request for one plan. */
  onRequest?: (plan: SavedPlan) => void;
}) {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).plan;
  const { savedPlans, removePlan, isHydrated } = useTravelPreferences();
  if (!isHydrated || savedPlans.length === 0) return null;

  return (
    <ul
      data-testid="saved-plans"
      className="divide-y divide-ink/10 border-y border-sand"
    >
      {savedPlans.map((plan) => (
        <li key={plan.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
          <span className="min-w-0 flex-1 basis-40">
            <span className="block truncate font-bold">{plan.name}</span>
            <span className="block text-sm text-slate">
              {formatDateLocalized(plan.start, locale)} ·{" "}
              {fill(copy.trips, {
                count: plan.trips.length + plan.places.length,
              })}
            </span>
          </span>
          <button
            type="button"
            data-testid={`plan-open-${plan.id}`}
            aria-label={fill(copy.openLabel, { name: plan.name })}
            onClick={() => onOpen(plan)}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-petrol/30 px-4 text-sm font-bold hover:bg-linen"
          >
            {copy.openPlan}
          </button>
          {onRequest && (
            <button
              type="button"
              data-testid={`plan-request-${plan.id}`}
              onClick={() => onRequest(plan)}
              className={buttonVariants({ className: "min-h-11 px-4 text-sm" })}
            >
              {getTripBuilderCopy(locale).request.quote}
            </button>
          )}
          <button
            type="button"
            data-testid={`plan-delete-${plan.id}`}
            aria-label={fill(copy.deleteLabel, { name: plan.name })}
            onClick={() => removePlan(plan.id)}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center hover:text-accent"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

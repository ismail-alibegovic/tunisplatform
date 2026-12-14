"use client";

import { useRouter } from "next/navigation";
import { SavedPlans } from "@/components/trip-builder/SavedPlans";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { formatDateLocalized } from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { toIsoDateString } from "@/lib/utils";

/** Saved trip plans. Opening one keeps the plan in progress as well. */
export function SavedPlansSection() {
  const { locale } = useLocale();
  const router = useRouter();
  const copy = getDiscoverCopy(locale);
  const { savedPlans, isHydrated, keepDraft, setTripDraft } =
    useTravelPreferences();
  if (!isHydrated || savedPlans.length === 0) return null;

  return (
    <section className="page-shell pb-14 sm:pb-20">
      <h2 className="type-display-section mb-5">{copy.saved.planTitle}</h2>
      <div className="max-w-2xl">
        <SavedPlans
          onOpen={(plan) => {
            keepDraft(
              fill(copy.plan.kept, {
                date: formatDateLocalized(toIsoDateString(new Date()), locale),
              }),
            );
            setTripDraft(plan);
            router.push(`/${locale}/build-your-trip`);
          }}
        />
      </div>
    </section>
  );
}

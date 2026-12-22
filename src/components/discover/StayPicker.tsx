"use client";

import { BedDouble } from "lucide-react";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug } from "@/types/domain";

/** A pickup area listed for one of the six towns. */
export interface StayZone {
  id: string;
  city: DepartureHubSlug;
  name: string;
  window?: string;
}

const FIELD = "field field-bare";

/**
 * Holiday area and hotel. The area picks the departure town; the hotel is only
 * remembered, so that a plan or an enquiry can start with it filled in.
 */
export function StayPicker({
  zones,
  className,
}: {
  zones: StayZone[];
  className?: string;
}) {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale).stay;
  const {
    stay,
    setStay,
    preferredDepartureCity: city,
    setPreferredDepartureCity,
  } = useTravelPreferences();
  // The town can be changed elsewhere; an area in another town no longer applies.
  const zone = zones.find((z) => z.id === stay.pickupId && z.city === city);

  return (
    <div data-testid="stay-picker" className={cn("min-w-0", className)}>
      <div className="rounded-[1.5rem] bg-paper p-2 sm:grid sm:grid-cols-[auto_1fr_1fr] sm:items-center sm:divide-x sm:divide-sand/70">
        <p className="flex items-center gap-2.5 px-4 pb-1 pt-3 text-lg font-bold leading-tight sm:py-3 sm:pr-7">
          <BedDouble className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          {copy.title}
        </p>
        <label className="block min-w-0 px-4 pt-2 text-[13px] font-medium leading-tight text-slate">
          {copy.area}
          <select
            data-testid="stay-area"
            value={zone?.id ?? ""}
            onChange={(e) => {
              const next = zones.find((z) => z.id === e.target.value);
              setStay({ ...stay, pickupId: next?.id ?? "" });
              if (next) setPreferredDepartureCity(next.city);
            }}
            className={cn(FIELD, "cursor-pointer")}
          >
            <option value="">{copy.anyArea}</option>
            {getLocalizedDepartureHubs(locale).map((hub) => (
              <optgroup key={hub.slug} label={hub.name}>
                {zones
                  .filter((z) => z.city === hub.slug)
                  .map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>        </label>
        <label className="block min-w-0 border-sand/70 px-4 pt-2 text-[13px] font-medium leading-tight text-slate max-sm:border-t">
          {copy.hotel}
          <input
            data-testid="stay-hotel"
            type="text"
            autoComplete="off"
            maxLength={120}
            placeholder={copy.hotelPlaceholder}
            value={stay.hotel}
            onChange={(e) => setStay({ ...stay, hotel: e.target.value })}
            className={cn(FIELD, "placeholder:font-medium placeholder:text-slate/80")}
          />        </label>
      </div>
      <p className="mt-2 max-w-3xl px-1 text-[13px] max-sm:hidden leading-snug text-slate">
        {zone?.window && (
          <span data-testid="stay-window" className="font-semibold text-ink">
            {fill(copy.window, { window: zone.window })}.{" "}
          </span>
        )}
        {copy.note} {copy.remembered}
      </p>
    </div>
  );
}

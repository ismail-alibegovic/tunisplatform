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

const FIELD =
  "mt-1 h-12 w-full min-w-0 rounded-xl border border-sand bg-[#fffcf7] px-3 text-base font-semibold text-ink transition-colors hover:border-petrol";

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
    <div
      data-testid="stay-picker"
      className={cn("min-w-0 rounded-[1.4rem] bg-linen/70 p-4 sm:p-5", className)}
    >
      <p className="flex items-center gap-2 text-lg font-bold">
        <BedDouble className="h-5 w-5 text-accent" aria-hidden="true" />
        {copy.title}
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="min-w-0 text-sm font-medium text-slate">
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
          </select>
        </label>
        <label className="min-w-0 text-sm font-medium text-slate">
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
          />
        </label>
      </div>
      <p className="mt-3 text-[13px] leading-snug text-slate">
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

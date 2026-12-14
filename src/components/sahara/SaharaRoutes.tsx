"use client";

import { useState } from "react";
import { InteractiveRouteMap } from "@/components/tour-detail/InteractiveRouteMap";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatClock } from "@/lib/dayline";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { getPlacesCopy } from "@/lib/i18n/places";
import {
  getCityItinerary,
  getItineraryDays,
  getMatchingRoad,
} from "@/lib/itinerary";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type {
  DepartureCity,
  DepartureHubSlug,
  RoadRoute,
  Tour,
} from "@/types/domain";

export interface SaharaRoute {
  tour: Tour;
  roads: Partial<Record<DepartureHubSlug, RoadRoute>>;
}

/** Pick one of the overnight routes and see its stops and road. */
export function SaharaRoutes({
  routes,
  cities,
}: {
  routes: SaharaRoute[];
  cities: DepartureCity[];
}) {
  const { locale, messages } = useLocale();
  const copy = getPlacesCopy(locale).sahara;
  const { preferredDepartureCity } = useTravelPreferences();
  const [slug, setSlug] = useState(routes[0].tour.slug);
  const [stopId, setStopId] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);

  const { tour, roads } = routes.find((r) => r.tour.slug === slug) ?? routes[0];
  const option =
    tour.departureOptions.find(
      (o) => o.isAvailable && o.citySlug === preferredDepartureCity,
    ) ??
    tour.departureOptions.find((o) => o.isAvailable) ??
    tour.departureOptions[0];
  const city = cities.find((c) => c.slug === option.citySlug) ?? cities[0];
  const stops = getCityItinerary(tour, option, city);
  const price = getStartingPriceForTour(tour, option.citySlug, locale);

  return (
    <div className="mt-9">
      <div
        role="group"
        aria-label={copy.routesTitle.join(" ")}
        className="grid border-t border-ink/15 sm:grid-cols-2 lg:grid-cols-4"
      >
        {routes.map(({ tour: item }) => (
          <button
            key={item.slug}
            type="button"
            data-testid={`sahara-route-${item.slug}`}
            aria-pressed={item.slug === tour.slug}
            onClick={() => {
              setSlug(item.slug);
              setStopId(null);
            }}
            className={cn(
              "cursor-pointer border-b border-ink/10 py-4 pr-6 text-left text-lg leading-snug tracking-[-0.02em]",
              item.slug === tour.slug
                ? "font-extrabold underline decoration-terracotta decoration-[3px] underline-offset-[6px]"
                : "font-semibold text-slate hover:text-ink",
            )}
          >
            {item.title}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-[1.25fr_1fr]">
        <InteractiveRouteMap
          key={tour.slug}
          tourTitle={tour.title}
          departureCity={city}
          checkpoints={stops}
          road={getMatchingRoad(roads[option.citySlug], stops)}
          activeCheckpointId={stopId}
          focusRequestTick={focusTick}
          onSelectCheckpoint={setStopId}
          heightClassName="h-[22rem] sm:h-[34rem]"
        />
        <div>
          {option.citySlug !== preferredDepartureCity && (
            <p className="mb-4 text-[15px] text-slate">
              {fill(copy.notFrom, {
                preferred:
                  getDepartureHubMeta(preferredDepartureCity, locale)?.name ??
                  preferredDepartureCity,
                city: city.name,
              })}
            </p>
          )}
          {getItineraryDays(tour.durationDays).map((day) => (
            <div key={day} className="mb-6">
              <h3 className="border-b border-ink/15 pb-2 text-xl">
                {copy.day} {day}
              </h3>
              <ol>
                {stops
                  .filter((stop) => stop.day === day)
                  .map((stop) => (
                    <li key={stop.id} className="border-b border-ink/10">
                      <button
                        type="button"
                        onClick={() => {
                          setStopId(stop.id);
                          setFocusTick((tick) => tick + 1);
                        }}
                        aria-pressed={stop.id === stopId}
                        className={cn(
                          "grid min-h-12 w-full cursor-pointer grid-cols-[4rem_1fr] items-baseline py-2.5 text-left hover:text-accent",
                          stop.id === stopId && "font-bold text-accent",
                        )}
                      >
                        <span className="font-extrabold tabular-nums">
                          {formatClock(stop.illustrativeTime)}
                        </span>
                        <span>{stop.title}</span>
                      </button>
                    </li>
                  ))}
              </ol>
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-3xl font-extrabold tracking-[-0.05em]">
              {price.isOnRequest || price.amount === null
                ? messages.terminology.priceOnRequest
                : formatPriceEur(price.amount, locale)}
              {!price.isOnRequest && price.amount !== null && (
                <span className="ml-2 text-[15px] font-medium tracking-normal text-slate">
                  {messages.terminology.perPerson}
                </span>
              )}
            </p>
            <LocaleLink
              href={`/tours/${tour.slug}`}
              className={buttonVariants({ size: "lg" })}
            >
              {copy.open}
            </LocaleLink>
          </div>
        </div>
      </div>
    </div>
  );
}

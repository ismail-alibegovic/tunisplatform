"use client";

import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { TourCard } from "@/components/tours/TourCard";
import { buttonVariants } from "@/components/ui/Button";
import { DEPARTURE_HUBS, getDepartureHubMeta } from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { Tour } from "@/types/domain";

export interface HomePopularExcursionsProps {
  tours: Tour[];
}

export function HomePopularExcursions({ tours }: HomePopularExcursionsProps) {
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const activeCitySlug = isHydrated ? preferredDepartureCity : "monastir";
  const activeCityMeta =
    getDepartureHubMeta(activeCitySlug) ?? DEPARTURE_HUBS[0];

  const matchingTours = tours
    .filter((t) => t.departureCitySlugs.includes(activeCitySlug))
    .sort((a, b) => {
      const aFeat = a.featured ? (a.featuredPriority ?? 40) : 99;
      const bFeat = b.featured ? (b.featuredPriority ?? 40) : 99;
      return aFeat - bFeat;
    })
    .slice(0, 4);

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
            Local Departures
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
            Tours from {activeCityMeta.name}
          </h2>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
            Starting prices, pickup windows, and schedules below reflect your
            chosen departure city. Switch cities anytime to compare local routes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-sm sm:text-xs">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-mediterranean" strokeWidth={1.75} />
            <label htmlFor="popular-city-switch" className="text-slate">
              Departure city:
            </label>
            <select
              id="popular-city-switch"
              value={activeCitySlug}
              onChange={(e) =>
                setPreferredDepartureCity(
                  e.target.value as typeof activeCitySlug,
                )
              }
              className="bg-transparent text-base sm:text-xs font-semibold text-charcoal focus:outline-none cursor-pointer"
            >
              {DEPARTURE_HUBS.map((city) => (
                <option key={city.slug} value={city.slug}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          <Link
            href={`/tours?city=${activeCitySlug}`}
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "min-h-[44px] sm:min-h-0",
            })}
          >
            <span>Tours from {activeCityMeta.name}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </div>

      <div className="mt-6 sm:mt-8 -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0">
        {matchingTours.map((tour) => (
          <div
            key={tour.id}
            className="w-[80vw] max-w-[310px] shrink-0 snap-start sm:w-auto sm:max-w-none"
          >
            <TourCard tour={tour} preferredCitySlug={activeCitySlug} />
          </div>
        ))}
      </div>
    </div>
  );
}

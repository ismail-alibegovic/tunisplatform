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

  const activeHubSlug = isHydrated ? preferredDepartureCity : "monastir";
  const activeHubMeta =
    getDepartureHubMeta(activeHubSlug) ?? DEPARTURE_HUBS[0];

  const matchingTours = tours
    .filter((t) => t.departureCitySlugs.includes(activeHubSlug))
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
            Hub-Aware Departures
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
            Popular excursions from {activeHubMeta.name}
          </h2>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
            Starting prices, pickup windows, and schedules below adapt to your
            selected departure hub. Switch hubs anytime to compare local routes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-xs">
            <MapPin className="h-3.5 w-3.5 text-mediterranean" strokeWidth={1.75} />
            <label htmlFor="popular-hub-switch" className="text-slate">
              Hub:
            </label>
            <select
              id="popular-hub-switch"
              value={activeHubSlug}
              onChange={(e) =>
                setPreferredDepartureCity(e.target.value as typeof activeHubSlug)
              }
              className="bg-transparent font-semibold text-charcoal focus:outline-none cursor-pointer"
            >
              {DEPARTURE_HUBS.map((hub) => (
                <option key={hub.slug} value={hub.slug}>
                  {hub.name}
                </option>
              ))}
            </select>
          </div>

          <Link
            href={`/tours?city=${activeHubSlug}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <span>Explore {activeHubMeta.name}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {matchingTours.map((tour) => (
          <TourCard
            key={tour.id}
            tour={tour}
            preferredCitySlug={activeHubSlug}
          />
        ))}
      </div>
    </div>
  );
}

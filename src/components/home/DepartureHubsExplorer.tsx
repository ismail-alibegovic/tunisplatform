"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, MapPin } from "lucide-react";
import { TourCard } from "@/components/tours/TourCard";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { cn } from "@/lib/utils";
import type { DepartureCity, DepartureHubSlug, Tour } from "@/types/domain";

export interface DepartureHubsExplorerProps {
  cities: DepartureCity[];
  tours: Tour[];
}

export function DepartureHubsExplorer({
  cities,
  tours,
}: DepartureHubsExplorerProps) {
  const { preferredDepartureCity, setPreferredDepartureCity } =
    useTravelPreferences();

  // Order with Monastir primary hub first
  const orderedCities = [...cities].sort((a, b) => {
    if (a.isPrimaryHub && !b.isPrimaryHub) return -1;
    if (!a.isPrimaryHub && b.isPrimaryHub) return 1;
    return 0;
  });

  const [selectedSlug, setSelectedSlug] = useState<DepartureHubSlug>(
    orderedCities[0]?.slug ?? "monastir",
  );

  const activeCity =
    orderedCities.find((c) => c.slug === selectedSlug) ?? orderedCities[0];

  const cityTours = tours.filter((t) =>
    t.departureCitySlugs.includes(activeCity.slug),
  );

  const previewTours = [...cityTours]
    .sort((a, b) => {
      const aFeat = a.featured ? (a.featuredPriority ?? 50) : 99;
      const bFeat = b.featured ? (b.featuredPriority ?? 50) : 99;
      return aFeat - bFeat;
    })
    .slice(0, 3);

  const isGlobalPreference = preferredDepartureCity === activeCity.slug;

  return (
    <div>
      {/* Hub Switcher Tabs — horizontally scrollable segmented strip on mobile */}
      <div
        role="tablist"
        aria-label="Select Tunisia departure hub"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
      >
        {orderedCities.map((city) => {
          const count = tours.filter((t) =>
            t.departureCitySlugs.includes(city.slug),
          ).length;
          const isSelected = city.slug === activeCity.slug;

          return (
            <button
              key={city.slug}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedSlug(city.slug)}
              className={cn(
                "inline-flex min-h-[44px] shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-[3px] border px-3.5 py-2.5 text-sm transition-colors cursor-pointer",
                isSelected
                  ? "border-charcoal bg-charcoal text-ivory"
                  : "border-sand bg-ivory text-charcoal hover:border-charcoal/40 hover:bg-linen",
              )}
            >
              <span className="font-medium">{city.name}</span>
              {city.isPrimaryHub && (
                <span
                  className={cn(
                    "rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]",
                    isSelected
                      ? "bg-terracotta text-ivory"
                      : "bg-terracotta/15 text-terracotta-hover",
                  )}
                >
                  Primary
                </span>
              )}
              <span
                className={cn(
                  "font-mono text-xs",
                  isSelected ? "text-sand" : "text-slate",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Hub Editorial Panel */}
      <div className="mt-5 sm:mt-6 rounded-[4px] border border-sand bg-ivory p-4 sm:p-7">
        <div className="flex flex-col gap-4 sm:gap-5 border-b border-sand pb-5 sm:pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone={activeCity.isPrimaryHub ? "terracotta" : "mediterranean"}>
                {activeCity.region}
              </Badge>
              <span className="font-mono text-xs text-slate">
                {activeCity.coordinates[0].toFixed(4)}° N,{" "}
                {activeCity.coordinates[1].toFixed(4)}° E
              </span>
            </div>
            <h3 className="mt-3 font-serif text-2xl sm:text-3xl font-medium text-charcoal text-balance">
              Departing from {activeCity.name}
            </h3>
            <p className="mt-2 text-sm sm:text-base text-charcoal/80 leading-relaxed">
              {activeCity.description}
            </p>
            {activeCity.pickupNotes && (
              <p className="mt-2.5 flex items-start gap-2 text-xs sm:text-sm text-slate leading-relaxed">
                <MapPin
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mediterranean"
                  strokeWidth={1.75}
                />
                <span>{activeCity.pickupNotes}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant={isGlobalPreference ? "outline" : "mediterranean"}
              size="sm"
              onClick={() => setPreferredDepartureCity(activeCity.slug)}
              disabled={isGlobalPreference}
              className="min-h-[44px] sm:min-h-0"
            >
              {isGlobalPreference ? (
                <>
                  <Check className="h-3.5 w-3.5 text-olive" strokeWidth={2} />
                  <span>Active Hub</span>
                </>
              ) : (
                <span>Set {activeCity.name} as My Hub</span>
              )}
            </Button>

            <Link
              href={`/destinations/${activeCity.slug}`}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "min-h-[44px] sm:min-h-0",
              })}
            >
              <span>{activeCity.name} Hub Guide</span>
            </Link>

            <Link
              href={`/tours?city=${activeCity.slug}`}
              className={buttonVariants({
                variant: "primary",
                size: "sm",
                className: "min-h-[44px] sm:min-h-0",
              })}
            >
              <span>All {cityTours.length} Tours</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>

        {/* Representative Hub Excursions — scroll-snap carousel on mobile with visible peek */}
        <div className="mt-5 sm:mt-6 -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
          {previewTours.map((tour) => (
            <div
              key={tour.id}
              className="w-[80vw] max-w-[310px] shrink-0 snap-start md:w-auto md:max-w-none"
            >
              <TourCard
                tour={tour}
                preferredCitySlug={activeCity.slug}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { ArrowRight, MapPin } from "lucide-react";
import { TourCard } from "@/components/tours/TourCard";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import {
  getDepartureHubMeta,
  getLocalizedDepartureHubs,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { Tour } from "@/types/domain";

export interface HomePopularExcursionsProps {
  tours: Tour[];
}

export function HomePopularExcursions({ tours }: HomePopularExcursionsProps) {
  const { locale, messages } = useLocale();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const activeCitySlug = isHydrated ? preferredDepartureCity : "monastir";
  const localizedHubs = getLocalizedDepartureHubs(locale);
  const activeCityMeta =
    getDepartureHubMeta(activeCitySlug, locale) ?? localizedHubs[0];

  const matchingTours = tours
    .filter((t) => t.departureCitySlugs.includes(activeCitySlug))
    .sort((a, b) => {
      const aFeat = a.featured ? (a.featuredPriority ?? 40) : 99;
      const bFeat = b.featured ? (b.featuredPriority ?? 40) : 99;
      return aFeat - bFeat;
    })
    .slice(0, 4);

  const toursFromPrefix = locale === "pl" ? "Wycieczki z:" : "Tours from";

  return (
    <div>
      <div className="flex flex-col gap-4 border-b border-sand pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
            {locale === "pl" ? "Lokalne wyjazdy" : "Local Departures"}
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-ink">
            {toursFromPrefix}{" "}
            <span className="italic">{activeCityMeta.name}</span>
          </h2>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
            {locale === "pl"
              ? "Ceny początkowe, godziny odbioru z hoteli oraz harmonogramy poniżej odpowiadają wybranemu miastu wyjazdu. Możesz zmienić miasto w dowolnej chwili."
              : "Starting prices, pickup windows, and schedules below reflect your chosen departure city. Switch cities anytime to compare local routes."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-[2px] border border-sand bg-ivory px-3 py-2 text-sm sm:text-xs">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-petrol"
              strokeWidth={1.75}
            />
            <label htmlFor="popular-city-switch" className="text-slate">
              {messages.home.search.departureCityLabel}:
            </label>
            <select
              id="popular-city-switch"
              value={activeCitySlug}
              onChange={(e) =>
                setPreferredDepartureCity(
                  e.target.value as typeof activeCitySlug,
                )
              }
              className="bg-transparent text-base sm:text-xs font-semibold text-ink focus:outline-none cursor-pointer"
            >
              {localizedHubs.map((city) => (
                <option key={city.slug} value={city.slug}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          <LocaleLink
            href={`/tours?city=${activeCitySlug}`}
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "min-h-[44px] sm:min-h-0",
            })}
          >
            <span>
              {toursFromPrefix} {activeCityMeta.name}
            </span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </LocaleLink>
        </div>
      </div>

      <div className="mt-7 -mx-4 flex gap-5 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0">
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

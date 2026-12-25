"use client";

import { useMemo } from "react";
import { RecentlyViewed } from "@/components/discover/RecentlyViewed";
import { TourCard } from "@/components/tours/TourCard";
import { DemoNote } from "@/components/ui/DemoNote";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { Shelf } from "@/components/ui/Shelf";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getRecommendedSeasonsForMonth } from "@/lib/availability";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import { recommendTours, type RecommendReason } from "@/lib/recommend";
import { useToday } from "@/lib/useToday";
import type { DepartureHubSlug, Tour } from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export interface RelatedPool {
  tours: Tour[];
  /** Places each excursion stops at, by slug, including the open one. */
  places: Record<string, string[]>;
  placeNames: Record<string, string>;
}

/** Suggestions follow the town and date chosen on the page. */
export function RelatedTours({
  tour,
  pool,
  city,
  date,
  vip = false,
}: {
  tour: Tour;
  pool: RelatedPool;
  city: DepartureHubSlug;
  date?: string;
  /** The pool then holds VIP packages only, and stays in the VIP section. */
  vip?: boolean;
}) {
  const { locale, messages } = useLocale();
  const copy = getPageCopy(locale).detail;
  const reasonCopy = getDiscoverCopy(locale).related;
  const { savedTourSlugs, recentTourSlugs } = useTravelPreferences();
  const month = Number(useToday()?.slice(5, 7));

  const picks = useMemo(() => {
    const known = new Set([...savedTourSlugs, ...recentTourSlugs]);
    return recommendTours(
      tour,
      pool.tours,
      {
        city,
        date,
        season: month ? getRecommendedSeasonsForMonth(month)[0] : undefined,
        liked: pool.tours.filter((t) => known.has(t.slug)),
      },
      pool.places,
    );
  }, [tour, pool, city, date, month, savedTourSlugs, recentTourSlugs]);

  const describe = (reason: RecommendReason): string => {
    switch (reason.kind) {
      case "place":
        return fill(reasonCopy.place, {
          place: pool.placeNames[reason.placeId] ?? "",
        });
      case "date":
        return reasonCopy.date;
      case "length":
        return reasonCopy.length;
      case "price":
        return reasonCopy.price;
    }
  };

  return (
    <section
      aria-label={messages.tourDetail.relatedTitle}
      data-testid="related-tours"
      className="bg-linen py-8 md:py-9"
    >
      <div className="page-shell">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.relatedTitle} />
          </h2>
          <LocaleLink
            href={vip ? "/vip#vip-excursions" : "/tours"}
            className="inline-flex min-h-11 items-center font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
          >
            {vip
              ? tx(locale, "All VIP packages", "Wszystkie pakiety VIP")
              : tx(locale, "All excursions", "Wszystkie wycieczki")}
          </LocaleLink>
        </div>
        <Shelf as="div" count={picks.length} controlsClassName="sm:flex md:hidden" className="rail-bleed mt-6 flex snap-x gap-4 overflow-x-auto md:mt-6 md:grid md:grid-cols-3 md:gap-x-7 md:overflow-visible">
          {picks.map(({ tour: other, reasons }) => (
            <TourCard
              key={other.id}
              tour={other}
              vip={vip}
              preferredCitySlug={city}
              note={reasons.slice(0, 2).map(describe).join(" · ")}
              className="max-md:w-[82vw] max-md:max-w-[24rem] max-md:shrink-0 max-md:snap-start"
            />
          ))}
        </Shelf>
        <DemoNote locale={locale} className="mt-5" />
        {!vip && (
          <RecentlyViewed
            tours={pool.tours}
            exclude={tour.slug}
            className="mt-8"
          />
        )}
      </div>
    </section>
  );
}

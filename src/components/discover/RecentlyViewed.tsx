"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatDurationBadge, formatPriceEur } from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { Tour } from "@/types/domain";

/** The last excursions opened on this device. Nothing shows before the first. */
export function RecentlyViewed({
  tours,
  exclude,
  className,
}: {
  tours: Tour[];
  exclude?: string;
  className?: string;
}) {
  const { locale, messages } = useLocale();
  const copy = getDiscoverCopy(locale).recent;
  const {
    recentTourSlugs,
    removeRecentTour,
    clearRecentTours,
    preferredDepartureCity: city,
    isHydrated,
  } = useTravelPreferences();
  const items = recentTourSlugs.flatMap(
    (slug) =>
      tours.find((tour) => tour.slug === slug && slug !== exclude) ?? [],
  );
  if (!isHydrated || items.length === 0) return null;

  return (
    <section
      aria-labelledby="recently-viewed"
      data-testid="recently-viewed"
      className={className}
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="recently-viewed" className="text-xl sm:text-2xl">
          {copy.title}
        </h2>
        <button
          type="button"
          data-testid="recent-clear"
          onClick={clearRecentTours}
          className="min-h-11 cursor-pointer text-[15px] font-semibold text-slate underline underline-offset-4 hover:text-ink"
        >
          {copy.clear}
        </button>
      </div>
      <ul className="rail-bleed mt-2 flex snap-x gap-3 overflow-x-auto pb-1">
        {items.map((tour) => {
          const cover = tour.images.find((i) => i.isPrimary) ?? tour.images[0];
          const price = getStartingPriceForTour(tour, city, locale).amount;
          return (
            <li
              key={tour.slug}
              data-testid={`recent-${tour.slug}`}
              className="relative w-[min(78vw,19rem)] shrink-0 snap-start"
            >
              <LocaleLink
                href={`/tours/${tour.slug}`}
                className="group grid h-full grid-cols-[5.5rem_1fr] items-center gap-3 rounded-[1.3rem] border border-sand bg-[#fffcf7] p-2 pr-11"
              >
                <span className="relative block h-full min-h-20 overflow-hidden rounded-[0.95rem] bg-linen">
                  <Image
                    src={cover.src}
                    alt=""
                    fill
                    sizes="90px"
                    className="object-cover"
                  />
                </span>
                <span className="min-w-0 py-1">
                  <span className="line-clamp-2 text-[15px] font-bold leading-tight group-hover:text-accent">
                    {tour.title}
                  </span>
                  <span className="mt-1 block text-[13px] text-slate">
                    {formatDurationBadge(tour, locale)} ·{" "}
                    <span className={cn(price !== null && "font-bold text-ink")}>
                      {price === null
                        ? messages.terminology.priceOnRequest
                        : formatPriceEur(price, locale)}
                    </span>
                  </span>
                </span>
              </LocaleLink>
              <button
                type="button"
                aria-label={fill(copy.remove, { title: tour.title })}
                onClick={() => removeRecentTour(tour.slug)}
                className="absolute right-0 top-0 grid h-11 w-11 cursor-pointer place-items-center rounded-full text-slate hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

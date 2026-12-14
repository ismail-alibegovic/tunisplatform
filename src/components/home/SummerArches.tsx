"use client";

import Image from "next/image";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getSiteCopy } from "@/lib/i18n/site";
import { formatClock } from "@/lib/dayline";
import { getViewPrice, resolveViewCity, type TourView } from "@/lib/tourView";
import { cn } from "@/lib/utils";

/** The nine summer days as a street of doorways. */
export function SummerArches({ tours }: { tours: TourView[] }) {
  const { locale, messages } = useLocale();
  const { preferredDepartureCity } = useTravelPreferences();
  const copy = getSiteCopy(locale);

  return (
    <ul className="-mx-[clamp(1.25rem,3.4vw,3rem)] flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-[clamp(1.25rem,3.4vw,3rem)] px-[clamp(1.25rem,3.4vw,3rem)] pb-4 sm:gap-5">
      {tours.map((tour, i) => {
        const city = resolveViewCity(tour, preferredDepartureCity);
        const price = getViewPrice(tour, city);
        const dep = tour.departures[city];
        return (
          <li
            key={tour.slug}
            className={cn(
              "w-[min(62vw,15.5rem)] shrink-0 snap-start",
              i % 2 === 1 && "sm:pt-14",
            )}
          >
            <LocaleLink href={`/tours/${tour.slug}`} className="group block">
              <span className="arch relative block aspect-[5/8] bg-petrol">
                <Image
                  src={tour.image.src}
                  alt={tour.image.alt}
                  fill
                  sizes="260px"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </span>
              <span className="mt-4 block text-xl font-extrabold leading-[1.08] tracking-[-0.035em] transition-colors group-hover:text-accent">
                {tour.title}
              </span>
              <span className="mt-1.5 block text-[15px] tabular-nums text-ink/80">
                {dep && `${formatClock(dep.out)} – ${formatClock(dep.back)} (${copy.demo.times}), `}
                {price === null
                  ? messages.terminology.priceOnRequest
                  : `${copy.demo.rates} · ${copy.hero.from} ${formatPriceEur(price, locale)}`}
              </span>
            </LocaleLink>
          </li>
        );
      })}
    </ul>
  );
}

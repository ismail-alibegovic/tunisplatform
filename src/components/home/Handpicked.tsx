"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { DayLine } from "@/components/ui/DayLine";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { Shelf } from "@/components/ui/Shelf";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getSiteCopy } from "@/lib/i18n/site";
import { getViewPrice, resolveViewCity, type TourView } from "@/lib/tourView";
import { useTravelSeason } from "@/lib/useTravelSeason";
import type { Season } from "@/types/domain";

/** Four picks in one row, with the button to the whole catalogue beside the title. */
export function Handpicked({
  tours: summerTours,
  coolTours,
  initialSeason,
}: {
  tours: TourView[];
  /** Four days out for autumn and winter, when the sea is not the point. */
  coolTours: TourView[];
  initialSeason: Season;
}) {
  const { locale, messages } = useLocale();
  const site = getSiteCopy(locale);
  const { season } = useTravelSeason(initialSeason);
  const cool = season === "autumn" || season === "winter";
  const tours = cool ? coolTours : summerTours;
  const { preferredDepartureCity } = useTravelPreferences();

  const catalogue = (className: string) => (
    <LocaleLink href="/tours" className={buttonVariants({ variant: "petrol", size: "lg", className })}>
      {site.picks.cta} <ArrowRight className="h-5 w-5" aria-hidden="true" />
    </LocaleLink>
  );

  return (
    <section data-testid="home-picks" className="page-shell py-8 sm:py-12">
      <div className="flex items-center justify-between gap-6">
        <h2 className="type-display-section">
          <SplitTitle parts={cool ? site.picksCool.title : site.picks.title} />
        </h2>
        {catalogue("shrink-0 max-sm:hidden")}
      </div>
      <Shelf count={tours.length} className="rail-bleed rail-grid-sm mt-4 flex snap-x gap-3 overflow-x-auto sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible lg:grid-cols-4">
        {tours.map((tour) => {
          const city = resolveViewCity(tour, preferredDepartureCity);
          const dep = tour.departures[city];
          const price = getViewPrice(tour, city);
          return (
            <li
              key={tour.slug}
              className="group relative flex shrink-0 snap-start flex-col overflow-hidden rounded-[1.25rem] bg-paper max-sm:w-[64vw]"
            >
              <div className="relative aspect-[3/2] bg-linen">
                <Image
                  src={tour.image.src}
                  alt={tour.image.alt}
                  fill
                  sizes="(max-width: 639px) 64vw, (max-width: 1023px) 48vw, 24vw"
                  className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                <h3 className="text-[1.05rem] leading-[1.15]">
                  <LocaleLink
                    href={`/tours/${tour.slug}`}
                    className="line-clamp-2 transition-colors after:absolute after:inset-0 hover:text-accent"
                  >
                    {tour.title}
                  </LocaleLink>
                </h3>
                {dep && (
                  <div className="mt-auto flex items-end gap-4 pt-3">
                    <DayLine note={false} departure={dep.out} back={dep.back} days={tour.durationDays} locale={locale} />
                    <p className="shrink-0 text-right leading-none">
                      <span className="block text-xl font-extrabold tracking-[-0.04em]">
                        {price === null ? messages.terminology.priceOnRequest : formatPriceEur(price, locale)}
                      </span>
                      {price !== null && (
                        <span className="text-[12px] text-slate">{messages.terminology.perPerson}</span>
                      )}
                    </p>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </Shelf>
      {catalogue("mt-4 w-full sm:hidden")}
    </section>
  );
}

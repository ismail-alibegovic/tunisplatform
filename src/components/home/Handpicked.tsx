"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { DayLine } from "@/components/ui/DayLine";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SaveButton } from "@/components/ui/SaveButton";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getSiteCopy } from "@/lib/i18n/site";
import { getViewPrice, resolveViewCity, type TourView } from "@/lib/tourView";
import { useTravelSeason } from "@/lib/useTravelSeason";
import { cn } from "@/lib/utils";
import type { Season } from "@/types/domain";

/** Four picks, each framed differently: wide, portrait, square and arch. */
const FRAMES = [
  {
    item: "lg:col-span-7",
    photo: "aspect-[4/3] lg:aspect-[7/5] rounded-[1.75rem]",
    title: "text-[clamp(1.7rem,3.1vw,2.8rem)]",
    sizes: "(max-width: 639px) 80vw, (max-width: 1023px) 100vw, 58vw",
  },
  {
    item: "lg:col-span-4 lg:col-start-9 lg:mt-40",
    photo: "aspect-[3/4] arch",
    title: "text-[clamp(1.6rem,2.3vw,2.1rem)]",
    sizes: "(max-width: 639px) 80vw, (max-width: 1023px) 100vw, 33vw",
  },
  {
    item: "lg:col-span-4 lg:-mt-16",
    photo: "aspect-square rounded-[1.75rem]",
    title: "text-[clamp(1.6rem,2.3vw,2.1rem)]",
    sizes: "(max-width: 639px) 80vw, (max-width: 1023px) 100vw, 33vw",
  },
  {
    item: "lg:col-span-7 lg:col-start-6 lg:mt-10",
    photo: "aspect-[4/3] lg:aspect-[2/1] rounded-[1.75rem]",
    title: "text-[clamp(1.6rem,2.8vw,2.6rem)]",
    sizes: "(max-width: 639px) 80vw, (max-width: 1023px) 100vw, 58vw",
  },
];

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
  const picksCopy = cool ? site.picksCool : site.picks;
  const { preferredDepartureCity } = useTravelPreferences();

  return (
    <section className="page-shell py-16 sm:py-28">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <h2 className="type-display-section max-w-3xl">
          <SplitTitle parts={picksCopy.title} />
        </h2>
        <div className="max-w-sm">
          <p className="text-lg leading-relaxed text-slate">
            {picksCopy.body}
          </p>
          <p className="mt-2 text-[13px] text-slate">
            {site.demo.rates} · {site.demo.times}
          </p>
          <LocaleLink
            href="/tours"
            className="mt-1 inline-flex min-h-11 items-center gap-2 font-bold text-accent"
          >
            {site.picks.cta} <ArrowRight className="h-4 w-4" />
          </LocaleLink>
        </div>
      </div>

      <div className="rail-bleed rail-grid-sm mt-7 flex snap-x gap-4 overflow-x-auto sm:mt-12 sm:grid sm:gap-x-6 sm:gap-y-14 sm:overflow-visible lg:grid-cols-12">
        {tours.map((tour, i) => {
          const frame = FRAMES[i % FRAMES.length];
          const city = resolveViewCity(tour, preferredDepartureCity);
          const dep = tour.departures[city];
          const price = getViewPrice(tour, city);
          return (
            <article key={tour.slug} className={cn("group max-sm:relative max-sm:w-[80vw] max-sm:shrink-0 max-sm:snap-start max-sm:overflow-hidden max-sm:rounded-[1.75rem] max-sm:text-ivory", frame.item)}>
              <div
                className={cn(
                  "relative overflow-hidden bg-linen",
                  frame.photo,
                  "max-sm:aspect-[4/5] max-sm:rounded-none",
                )}
              >
                <LocaleLink
                  href={`/tours/${tour.slug}`}
                  aria-label={tour.title}
                  tabIndex={-1}
                  className="absolute inset-0"
                >
                  <Image
                    src={tour.image.src}
                    alt={tour.image.alt}
                    fill
                    sizes={frame.sizes}
                    className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.03]"
                  />
                </LocaleLink>
              </div>
              <div className="max-sm:pointer-events-none max-sm:absolute max-sm:inset-x-0 max-sm:bottom-0 max-sm:bg-[linear-gradient(0deg,rgba(4,42,48,0.95)_0%,rgba(4,42,48,0.75)_55%,rgba(4,42,48,0)_100%)] max-sm:px-5 max-sm:pb-5 max-sm:pt-24 sm:mt-5">
              <div className="flex items-start justify-between gap-4">
                <h3 className={cn(frame.title, "max-w-[16em] leading-[1.04]")}>
                  <LocaleLink
                    href={`/tours/${tour.slug}`}
                    className="transition-colors hover:text-accent"
                  >
                    {tour.title}
                  </LocaleLink>
                </h3>
                <SaveButton
                  slug={tour.slug}
                  itemTitle={tour.title}
                  variant="ghost"
                  className="max-sm:hidden"
                />
              </div>
              <p className="mt-2 max-w-xl text-slate max-sm:hidden">{tour.subtitle}</p>
              {dep && (
                <div className="mt-4 flex items-end gap-6 sm:mt-5">
                  <DayLine
                    className="sm:hidden"
                    tone="dark"
                    note={false}
                    departure={dep.out}
                    back={dep.back}
                    days={tour.durationDays}
                    locale={locale}
                  />
                  <DayLine
                    className="max-sm:hidden"
                    note={false}
                    departure={dep.out}
                    back={dep.back}
                    days={tour.durationDays}
                    locale={locale}
                  />
                  <p className="shrink-0 text-right">
                    <span className="block text-2xl font-extrabold leading-none tracking-[-0.04em]">
                      {price === null
                        ? messages.terminology.priceOnRequest
                        : formatPriceEur(price, locale)}
                    </span>
                    {price !== null && (
                      <span className="text-[13px] text-slate max-sm:text-ivory/80">
                        {messages.terminology.perPerson}
                      </span>
                    )}
                  </p>
                </div>
              )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

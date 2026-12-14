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
import { cn } from "@/lib/utils";

/** Four picks, each framed differently: wide, portrait, square and arch. */
const FRAMES = [
  {
    item: "lg:col-span-7",
    photo: "aspect-[4/3] lg:aspect-[7/5] rounded-[1.75rem]",
    title: "text-[clamp(1.7rem,3.1vw,2.8rem)]",
    sizes: "(max-width: 639px) 82vw, (max-width: 1023px) 100vw, 58vw",
  },
  {
    item: "lg:col-span-4 lg:col-start-9 lg:mt-40",
    photo: "aspect-[3/4] arch",
    title: "text-[clamp(1.6rem,2.3vw,2.1rem)]",
    sizes: "(max-width: 639px) 82vw, (max-width: 1023px) 100vw, 33vw",
  },
  {
    item: "lg:col-span-4 lg:-mt-16",
    photo: "aspect-square rounded-[1.75rem]",
    title: "text-[clamp(1.6rem,2.3vw,2.1rem)]",
    sizes: "(max-width: 639px) 82vw, (max-width: 1023px) 100vw, 33vw",
  },
  {
    item: "lg:col-span-7 lg:col-start-6 lg:mt-10",
    photo: "aspect-[4/3] lg:aspect-[2/1] rounded-[1.75rem]",
    title: "text-[clamp(1.6rem,2.8vw,2.6rem)]",
    sizes: "(max-width: 639px) 82vw, (max-width: 1023px) 100vw, 58vw",
  },
];

export function Handpicked({ tours }: { tours: TourView[] }) {
  const { locale, messages } = useLocale();
  const site = getSiteCopy(locale);
  const { preferredDepartureCity } = useTravelPreferences();

  return (
    <section className="page-shell pb-20 sm:pb-32">
      <div className="flex flex-col gap-5 border-t-2 border-ink pt-8 lg:flex-row lg:items-end lg:justify-between">
        <h2 className="type-display-section max-w-3xl">
          <SplitTitle parts={site.picks.title} />
        </h2>
        <div className="max-w-sm">
          <p className="text-lg leading-relaxed text-slate">
            {site.picks.body}
          </p>
          <LocaleLink
            href="/tours"
            className="mt-2 inline-flex min-h-11 items-center gap-2 font-bold text-accent"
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
            <article key={tour.slug} className={cn("group max-sm:w-[82vw] max-sm:shrink-0 max-sm:snap-start", frame.item)}>
              <div
                className={cn(
                  "relative overflow-hidden bg-linen max-sm:aspect-[4/3]",
                  frame.photo,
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
              <div className="mt-5 flex items-start justify-between gap-4">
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
                />
              </div>
              <p className="mt-2 max-w-xl text-slate">{tour.subtitle}</p>
              {dep && (
                <div className="mt-5 flex items-end gap-6">
                  <DayLine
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
                      <span className="text-[13px] text-slate">
                        {messages.terminology.perPerson} · {site.demo.rates}
                      </span>
                    )}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

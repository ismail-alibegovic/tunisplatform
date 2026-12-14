import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import type { ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getSiteCopy } from "@/lib/i18n/site";
import { dayColour, getItineraryDays } from "@/lib/itinerary";
import { getChildUnitPrice, getStartingPriceForTour } from "@/lib/pricing";
import type { Tour } from "@/types/domain";

/** Circuits of three days and more, each with one line of stops per day. */
export function MultiDayTrips({
  tours,
  locale,
}: {
  tours: Tour[];
  locale: ActiveLocale;
}) {
  const site = getSiteCopy(locale);
  const copy = site.multiDay;
  const messages = getMessages(locale);

  return (
    <section data-testid="multi-day-trips" className="page-shell py-20 sm:py-28">
      <div className="grid gap-x-12 gap-y-5 lg:grid-cols-[1.5fr_1fr] lg:items-end">
        <h2 className="type-display-section">
          <SplitTitle parts={copy.title} />
        </h2>
        <p className="max-w-md text-lg leading-relaxed text-slate">
          {copy.body}
        </p>
      </div>
      <ul className="mt-10 border-t-2 border-ink">
        {tours.map((tour) => {
          const price = getStartingPriceForTour(tour, undefined, locale).amount;
          const cover = tour.images.find((i) => i.isPrimary) ?? tour.images[0];
          return (
            <li key={tour.slug} className="border-b border-sand">
              <LocaleLink
                href={`/tours/${tour.slug}`}
                className="group grid grid-cols-[4rem_1fr] gap-x-4 gap-y-4 py-6 sm:grid-cols-[6rem_11rem_1fr] sm:gap-x-7 lg:grid-cols-[7rem_13rem_minmax(0,1fr)_10rem] lg:items-center"
              >
                <span className="leading-none">
                  <span className="block text-[clamp(3.4rem,6vw,5.5rem)] font-extrabold leading-[0.8] tracking-[-0.08em]">
                    {tour.durationDays}
                  </span>
                  <span className="mt-2 block text-[15px] text-slate">
                    {copy.days}
                  </span>
                </span>
                <span className="relative hidden aspect-[4/3] overflow-hidden rounded-2xl bg-linen sm:block">
                  <Image
                    src={cover.src}
                    alt=""
                    fill
                    sizes="208px"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </span>
                <span className="min-w-0">
                  <span className="block text-[clamp(1.25rem,2vw,1.7rem)] font-extrabold leading-[1.08] tracking-[-0.035em] transition-colors group-hover:text-accent">
                    {tour.title}
                  </span>
                  <span className="mt-3 flex gap-1" aria-hidden="true">
                    {getItineraryDays(tour.durationDays).map((day) => (
                      <span
                        key={day}
                        className="h-1.5 flex-1 rounded-full"
                        style={{ background: dayColour(day) }}
                      />
                    ))}
                  </span>
                  <span className="mt-2.5 block text-[15px] leading-relaxed text-slate">
                    {tour.subtitle}
                  </span>
                </span>
                <span className="col-start-2 block sm:col-start-3 lg:col-start-auto lg:text-right">
                  {price === null ? (
                    <span className="text-lg font-extrabold">
                      {messages.terminology.priceOnRequest}
                    </span>
                  ) : (
                    <>
                      <span className="block text-2xl font-extrabold leading-none tracking-[-0.04em]">
                        {site.hero.from} {formatPriceEur(price, locale)}
                      </span>
                      <span className="mt-1.5 block text-sm text-slate">
                        {messages.tourCard.childFrom}{" "}
                        {formatPriceEur(getChildUnitPrice(price), locale)}
                      </span>
                    </>
                  )}
                </span>
              </LocaleLink>
            </li>
          );
        })}
      </ul>
      <LocaleLink
        href="/tours?duration=multi-day"
        className="mt-6 inline-flex min-h-11 items-center gap-2 text-[17px] font-bold text-accent"
      >
        {copy.more} <ArrowRight className="h-5 w-5" />
      </LocaleLink>
    </section>
  );
}

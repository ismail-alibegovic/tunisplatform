"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { ReturnByPills } from "@/components/discover/ReturnByPills";
import { StayPicker, type StayZone } from "@/components/discover/StayPicker";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  getDaySpan,
  isBackBy,
  parseClock,
  type ReturnBy,
} from "@/lib/dayline";
import { departureReturnText } from "@/lib/pickupTime";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getSiteCopy } from "@/lib/i18n/site";
import { getViewPrice, type TourView } from "@/lib/tourView";
import { cn } from "@/lib/utils";

const HOURS = [6, 8, 10, 12, 14, 16, 18, 20, 22];
const ROWS = 6;

/**
 * One-day excursions from one town on the same 6:00–22:00 axis: the shortest
 * ones, or the fullest days that still end by the time you want to be back.
 */
export function ShortDayChart({
  tours,
  zones,
}: {
  tours: TourView[];
  zones: StayZone[];
}) {
  const { locale, messages } = useLocale();
  const { short: copy, demo } = getSiteCopy(locale);
  const { preferredDepartureCity: city, setPreferredDepartureCity } =
    useTravelPreferences();

  const [returnBy, setReturnBy] = useState<ReturnBy>("any");
  const endOf = (t: TourView) => parseClock(t.departures[city]?.back ?? "") ?? 0;

  const rows = tours
    .filter((t) => {
      const dep = t.departures[city];
      return (
        dep &&
        getViewPrice(t, city) !== null &&
        isBackBy({ returnTime: dep.back, durationDays: t.durationDays }, returnBy)
      );
    })
    .sort((a, b) =>
      returnBy === "any"
        ? a.durationHours - b.durationHours
        : endOf(b) - endOf(a),
    )
    .slice(0, ROWS)
    .sort(
      (a, b) =>
        (parseClock(a.departures[city]!.out) ?? 0) -
        (parseClock(b.departures[city]!.out) ?? 0),
    );

  const quick = messages.home.search.quickDurations;

  return (
    <section
      data-testid="short-experiences-section"
      className="page-shell py-16 sm:py-28"
    >
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[1.5fr_1fr] lg:items-end">
        <h2 className="type-display-section">
          <SplitTitle parts={copy.title} />
        </h2>
        <p className="max-w-md text-lg leading-relaxed text-slate">
          {copy.body} {demo.terms}
        </p>
      </div>

      <StayPicker zones={zones} className="mt-7 sm:mt-12" />

      <div
        role="group"
        aria-label={copy.departing}
        className="rail-bleed mt-6 flex items-center gap-1 overflow-x-auto sm:-ml-4 sm:flex-wrap sm:overflow-visible"
      >
        {getLocalizedDepartureHubs(locale).map((hub) => (
          <button
            key={hub.slug}
            type="button"
            aria-pressed={hub.slug === city}
            onClick={() => setPreferredDepartureCity(hub.slug)}
            className={cn(
              "min-h-11 shrink-0 cursor-pointer whitespace-nowrap px-3 text-lg max-sm:first:pl-0 sm:px-4 font-extrabold tracking-[-0.03em] underline decoration-[3px] underline-offset-[9px] transition-colors sm:text-[1.35rem]",
              hub.slug === city
                ? "text-ink decoration-terracotta"
                : "text-slate decoration-transparent hover:text-ink",
            )}
          >
            {hub.name}
          </button>
        ))}
      </div>

      <ReturnByPills
        value={returnBy}
        onChange={setReturnBy}
        testId="home-return-by"
        className="mt-4 sm:mt-6"
      />

      <div className="mt-6 sm:mt-10">
        {rows.some((tour) => tour.departures[city]?.out) && (
          <div
            aria-hidden="true"
            className="mr-16 hidden justify-between border-b border-ink/15 pb-2 text-sm font-bold tabular-nums md:flex"
          >
            {HOURS.map((h) => (
              <span key={h}>{h}:00</span>
            ))}
          </div>
        )}
        {rows.length === 0 ? (
          <p className="py-10 text-lg text-slate">{copy.none}</p>
        ) : (
          <ol>
            {rows.map((tour) => {
              const dep = tour.departures[city]!;
              const span = getDaySpan(dep.out, dep.back);
              // Without times the photo stands alone, as there is no day to draw.
              const bar = span ?? { left: 0, width: 14 };
              const labelLeft = bar.left > 55;
              const price = getViewPrice(tour, city);
              return (
                <li key={tour.slug} className="border-b border-ink/10">
                  <LocaleLink
                    href={`/tours/${tour.slug}`}
                    className="group relative grid grid-cols-[5.5rem_1fr_auto] items-center gap-4 py-3 md:block md:h-[7.25rem] md:py-0"
                  >
                    <span
                      aria-hidden="true"
                      className="relative h-[4.5rem] overflow-hidden rounded-2xl bg-petrol md:absolute md:inset-y-3 md:left-[calc((100%-4rem)*var(--l))] md:h-auto md:w-[calc((100%-4rem)*var(--w))] md:rounded-2xl"
                      style={
                        {
                          "--w": bar.width / 100,
                          "--l": bar.left / 100,
                        } as CSSProperties
                      }
                    >
                      <Image
                        src={tour.image.src}
                        alt=""
                        fill
                        sizes="(max-width: 767px) 88px, 480px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </span>
                    <span
                      className={cn(
                        "min-w-0 md:absolute md:top-1/2 md:w-72 md:-translate-y-1/2 lg:w-96",
                        labelLeft && "md:text-right",
                      )}
                      style={
                        labelLeft
                          ? {
                              right: `calc(100% - (100% - 4rem) * ${bar.left / 100} + 1.25rem)`,
                            }
                          : {
                              left: `calc((100% - 4rem) * ${(bar.left + bar.width) / 100} + 1.25rem)`,
                            }
                      }
                    >
                      <span className="block text-[17px] font-bold leading-tight tracking-[-0.02em] transition-colors group-hover:text-accent lg:text-[1.35rem] lg:tracking-[-0.035em]">
                        {tour.title}
                      </span>
                      <span className="mt-1 block text-sm font-medium tabular-nums text-slate lg:text-[15px]">
                        {span
                          ? `${span.out}, ${copy.back} ${span.back}`
                          : departureReturnText(undefined, undefined, locale)}
                      </span>
                    </span>
                    <span className="text-right md:absolute md:right-0 md:top-1/2 md:-translate-y-1/2">
                      <span className="block text-[13px] font-medium text-slate">
                        {messages.pricing.from}
                      </span>
                      <span className="block text-xl font-extrabold tracking-[-0.04em] tabular-nums">
                        {formatPriceEur(price, locale)}
                      </span>
                    </span>
                  </LocaleLink>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          data-testid="quick-duration-filters"
          className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px]"
        >
          <span className="text-slate">{copy.durationTitle}:</span>
          {[
            { label: quick.halfDay, href: "/tours?duration=half-day" },
            { label: quick.fullDay, href: "/tours?duration=full-day" },
            { label: quick.sahara, href: "/tours?duration=two-day" },
          ].map((link) => (
            <LocaleLink
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center font-bold underline decoration-sand decoration-2 underline-offset-[6px] transition-colors hover:decoration-terracotta"
            >
              {link.label}
            </LocaleLink>
          ))}
        </div>
        <LocaleLink
          href={`/tours?city=${city}&${returnBy === "any" ? "duration=half-day" : `backBy=${returnBy}`}`}
          className="inline-flex min-h-11 items-center gap-2 text-[17px] font-bold text-accent"
        >
          {copy.all} <ArrowRight className="h-5 w-5" />
        </LocaleLink>
      </div>
    </section>
  );
}

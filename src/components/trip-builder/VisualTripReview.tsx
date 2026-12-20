"use client";

import Image from "next/image";
import { ArrowDown, ArrowUp, Check, Clock, MapPin, Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DayLine } from "@/components/ui/DayLine";
import { SplitTitle } from "@/components/ui/SplitTitle";
import type { ActiveLocale, InlineLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import { formatDateLocalized } from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { dayColour } from "@/lib/itinerary";
import { getTripBuilderCopy } from "@/lib/i18n/tripBuilderCopy";
import { cn } from "@/lib/utils";
import type { Tour } from "@/types/domain";
import type {
  BuilderAttraction,
  BuilderAttractionItem,
  BuilderLineItem,
  DayOverloadWarning,
} from "./tripBuilderTypes";
import { pickLocalized } from "@/lib/i18n/catalog";

export interface VisualDayEntry {
  date: string;
  dayNumber: number;
  excursions: {
    item: BuilderLineItem;
    tour: Tour;
    departureTime?: string;
    returnTime?: string;
    /** 1 on the day it leaves, then 2, 3… while the tour goes on. */
    tourDay: number;
  }[];
  attractions: {
    item: BuilderAttractionItem;
    attraction: BuilderAttraction;
  }[];
  plannedHours: number;
  overload?: DayOverloadWarning;
}

export interface VisualTripReviewProps {
  locale: ActiveLocale;
  days: VisualDayEntry[];
  onSwapDays: (fromDate: string, toDate: string) => void;
  freeDates: readonly string[];
  onToggleFree: (date: string) => void;
  /** The holiday's first and last day, to name arrival and departure. */
  stay?: { start: string; end: string };
}

export type DayKind = "arrival" | "departure" | "multi-day" | "excursion" | "free" | "open" | "outside";

/** What a day is, read from the plan: never stored, so it cannot drift. */
export function getDayKind(
  day: Pick<VisualDayEntry, "date" | "excursions" | "attractions">,
  stay: { start: string; end: string } | undefined,
  freeDates: readonly string[],
): DayKind {
  if (stay && (day.date < stay.start || day.date > stay.end)) return "outside";
  if (day.excursions.some((e) => e.tour.durationDays > 1)) return "multi-day";
  if (day.excursions.length > 0 || day.attractions.length > 0) return "excursion";
  if (stay && day.date === stay.start) return "arrival";
  if (stay && day.date === stay.end) return "departure";
  return freeDates.includes(day.date) ? "free" : "open";
}

export const DAY_KIND_LABEL: Record<InlineLocale, Record<DayKind, string>> = {
  en: {
    arrival: "Arrival day",
    departure: "Departure day",
    "multi-day": "Multi-day trip",
    excursion: "Excursion day",
    free: "Kept free",
    open: "Open day",
    outside: "Outside your dates",
  },
  pl: {
    arrival: "Dzień przyjazdu",
    departure: "Dzień wyjazdu",
    "multi-day": "Wycieczka kilkudniowa",
    excursion: "Dzień wycieczki",
    free: "Dzień wolny",
    open: "Dzień otwarty",
    outside: "Poza Twoimi datami",
  },
};

export function VisualTripReview({
  locale,
  days,
  onSwapDays,
  freeDates,
  onToggleFree,
  stay,
}: VisualTripReviewProps) {
  const copy = getTripBuilderCopy(locale);
  const planCopy = getDiscoverCopy(locale).plan;

  return (
    <section
      id="trip-visual-review"
      data-testid="tb-print-sheet"
      className="bg-linen py-14 sm:py-20 print:bg-white print:py-4"
    >
      <div className="page-shell">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="type-display-section">
              <SplitTitle parts={copy.review.title} />
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate sm:text-lg">
              {copy.review.subtitle}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => window.print()}
            className="no-print"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>{copy.review.printBtn}</span>
          </Button>
        </div>

        <ol className="mt-8 sm:mt-10">
          {days.map((day, idx) => {
            const totalStops = day.excursions.length + day.attractions.length;
            const prevDay = idx > 0 ? days[idx - 1] : null;
            const nextDay = idx < days.length - 1 ? days[idx + 1] : null;
            const hasMovableItems =
              day.excursions.some((e) => e.tourDay === 1) ||
              day.attractions.length > 0;

            return (
              <li
                key={day.date}
                data-testid={`tb-review-day-${day.dayNumber}`}
                className={cn(
                  "relative grid pl-7 sm:pl-10 lg:grid-cols-[13rem_1fr]",
                  // The line joins one day to the next.
                  "before:absolute before:bottom-0 before:left-[0.4rem] before:top-2 before:w-0.5 before:bg-ink/15 last:before:bottom-auto last:before:h-4",
                  totalStops === 0 ? "gap-x-6 gap-y-1 pb-5 max-lg:grid-cols-[1fr_auto]" : "gap-x-6 gap-y-3 pb-9",
                )}
              >
                {/* The same colour as this day on the map below */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full ring-4 ring-linen",
                    totalStops === 0 && "border-2 border-ink/30 bg-linen",
                  )}
                  style={
                    totalStops === 0
                      ? undefined
                      : { background: dayColour(day.dayNumber) }
                  }
                />
                <div
                  className={cn(
                    "flex flex-col gap-2.5",
                    
                  )}
                >
                  <div>
                    <p className="text-xl font-extrabold leading-tight tracking-[-0.03em] sm:text-2xl">
                      {copy.plan.dayPrefix} {day.dayNumber}
                    </p>
                    <p className="text-[15px] tabular-nums text-slate">
                      {formatDateLocalized(day.date, locale)}
                    </p>
                    {(() => {
                      const kind = getDayKind(day, stay, freeDates);
                      const multi = day.excursions.find((e) => e.tour.durationDays > 1);
                      // Arrival and departure still show on a day with an excursion.
                      const edge =
                        stay && kind !== "outside" && day.date === stay.start && kind !== "arrival"
                          ? pickLocalized(DAY_KIND_LABEL, locale).arrival
                          : stay && kind !== "outside" && day.date === stay.end && kind !== "departure"
                            ? pickLocalized(DAY_KIND_LABEL, locale).departure
                            : null;
                      return (
                        <p
                          data-testid={`tb-print-day-kind-${day.dayNumber}`}
                          data-kind={kind}
                          className={cn(
                            "mt-1 text-[13px] font-bold uppercase tracking-[0.05em]",
                            kind === "outside" ? "text-accent" : kind === "open" || kind === "free" ? "text-slate" : "text-petrol",
                          )}
                        >
                          {pickLocalized(DAY_KIND_LABEL, locale)[kind]}
                          {multi && ` · ${multi.tourDay}/${multi.tour.durationDays}`}
                          {edge && ` · ${edge}`}
                        </p>
                      );
                    })()}

                    <div className={cn("flex flex-wrap items-center gap-1.5", totalStops > 0 && "mt-2")}>
                      {totalStops === 0 ? (
                        <span className="sr-only">
                          {freeDates.includes(day.date)
                            ? planCopy.freeOn
                            : copy.review.clearDayBadge}
                        </span>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-1 text-[13px] font-semibold tabular-nums text-ink">
                            <Clock className="h-3 w-3 text-petrol" aria-hidden="true" />
                            {copy.review.plannedHours(
                              String(Math.round(day.plannedHours * 10) / 10),
                            )}
                          </span>
                          <span className="inline-flex items-center rounded-full bg-paper px-2.5 py-1 text-[13px] font-semibold text-slate">
                            {copy.review.stopsCount(totalStops)}
                          </span>
                        </>
                      )}
                      {day.overload && (
                        <span className="inline-flex items-center rounded-full bg-terracotta/15 px-2.5 py-0.5 text-xs font-bold text-accent">
                          {copy.review.overloadedBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  {hasMovableItems && (prevDay || nextDay) && (
                    <div className="no-print flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        hidden={!prevDay}
                        onClick={() => prevDay && onSwapDays(day.date, prevDay.date)}
                        data-testid={`tb-print-swap-day-up-${day.dayNumber}`}
                        aria-label={copy.review.swapEarlier}
                        title={copy.review.swapEarlier}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border border-ink/15 px-3.5 text-sm font-bold transition-colors hover:bg-paper [&[hidden]]:hidden"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copy.plan.dayPrefix} {day.dayNumber - 1}</span>
                      </button>
                      <button
                        type="button"
                        hidden={!nextDay}
                        onClick={() => nextDay && onSwapDays(day.date, nextDay.date)}
                        data-testid={`tb-print-swap-day-down-${day.dayNumber}`}
                        aria-label={copy.review.swapLater}
                        title={copy.review.swapLater}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border border-ink/15 px-3.5 text-sm font-bold transition-colors hover:bg-paper [&[hidden]]:hidden"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copy.plan.dayPrefix} {day.dayNumber + 1}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Right rail: Excursions with DayLine + Attraction cards */}
                <div className="min-w-0">
                  {totalStops === 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-x-6 text-[15px] text-slate lg:border-b lg:border-ink/10 lg:pb-3">
                      <span className="max-sm:sr-only">{copy.review.restDay}</span>
                      <button
                        type="button"
                        data-testid={`tb-print-free-day-${day.dayNumber}`}
                        aria-pressed={freeDates.includes(day.date)}
                        onClick={() => onToggleFree(day.date)}
                        className="no-print inline-flex min-h-11 cursor-pointer items-center gap-2 text-left font-bold text-ink hover:text-accent"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-5 w-5 items-center justify-center rounded-md border-2 border-petrol",
                            freeDates.includes(day.date) &&
                              "bg-petrol text-ivory",
                          )}
                        >
                          {freeDates.includes(day.date) && (
                            <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          )}
                        </span>
                        {planCopy.free}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {day.excursions.map(
                        ({
                          item,
                          tour,
                          departureTime,
                          returnTime,
                          tourDay,
                        }) => {
                          const cover = tour.images[0];
                          const hubName =
                            getDepartureHubMeta(item.departureCitySlug, locale)
                              ?.name ?? item.departureCitySlug;
                          return (
                            <article
                              key={`${item.id}-d${tourDay}`}
                              className="grid overflow-hidden rounded-[1.5rem] bg-paper sm:grid-cols-[13rem_1fr]"
                            >
                              <div className="relative aspect-[16/9] bg-linen-deep sm:aspect-auto sm:min-h-40">
                                {cover && (
                                  <Image
                                    src={cover.src}
                                    alt={cover.alt}
                                    fill
                                    sizes="(max-width: 639px) 90vw, 13rem"
                                    className="object-cover"
                                  />
                                )}
                              </div>

                              <div className="min-w-0 space-y-2 p-4 sm:p-5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="sr-only">
                                      {copy.plan.excursionTag}
                                    </span>
                                    <span className="text-sm text-slate">
                                      {hubName} · {tour.durationLabel}
                                    </span>
                                  </div>
                                  {tourDay > 1 && (
                                    <span className="text-xs font-semibold text-petrol">
                                      {copy.review.tourDay(tourDay, tour.durationDays)}
                                    </span>
                                  )}
                                </div>

                                <h3 className="text-lg font-extrabold leading-tight tracking-[-0.03em] sm:text-2xl">
                                  {tour.title}
                                </h3>

                                {tourDay === 1 &&
                                  departureTime &&
                                  returnTime && (
                                    <DayLine
                                      departure={departureTime}
                                      back={returnTime}
                                      days={tour.durationDays}
                                      locale={locale}
                                      note={false}
                                      className="max-w-md pt-1"
                                    />
                                  )}
                              </div>
                            </article>
                          );
                        },
                      )}

                      {day.attractions.length > 0 && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {day.attractions.map(({ item, attraction }) => (
                            <article
                              key={item.id}
                              className="flex items-center gap-4 rounded-[1.5rem] bg-paper p-3"
                            >
                              <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-linen">
                                <Image
                                  src={attraction.photo.src}
                                  alt={attraction.photo.alt}
                                  fill
                                  sizes="96px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-slate">
                                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>{copy.plan.attractionTag}</span>
                                  <span>
                                    · {copy.picker.visitMinutes(attraction.visitMinutes)}
                                  </span>
                                </div>
                                <h3 className="mt-0.5 font-extrabold leading-tight tracking-[-0.02em]">
                                  {attraction.name}
                                </h3>
                                <p className="text-[13px] text-slate">
                                  {copy.regions[attraction.region] ?? attraction.region}
                                </p>
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

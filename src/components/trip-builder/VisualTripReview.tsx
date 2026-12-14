"use client";

import Image from "next/image";
import { ArrowDown, ArrowUp, Check, Clock, Compass, MapPin, Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DayLine } from "@/components/ui/DayLine";
import { SplitTitle } from "@/components/ui/SplitTitle";
import type { ActiveLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import { formatDateLocalized } from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getTripBuilderCopy } from "@/lib/i18n/tripBuilderCopy";
import { cn } from "@/lib/utils";
import type { Tour } from "@/types/domain";
import type {
  BuilderAttraction,
  BuilderAttractionItem,
  BuilderLineItem,
  DayOverloadWarning,
} from "./tripBuilderTypes";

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
}

export function VisualTripReview({
  locale,
  days,
  onSwapDays,
  freeDates,
  onToggleFree,
}: VisualTripReviewProps) {
  const copy = getTripBuilderCopy(locale);
  const planCopy = getDiscoverCopy(locale).plan;

  return (
    <section
      id="trip-visual-review"
      data-testid="tb-visual-review"
      className="border-t border-sand bg-linen/65 py-14 sm:py-20 print:bg-white print:py-4"
    >
      <div className="page-shell">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-accent">
              {copy.review.eyebrow}
            </p>
            <h2 className="type-display-section mt-2 text-ink">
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

        <ol className="mt-10 border-t-2 border-ink divide-y divide-ink/15">
          {days.map((day, idx) => {
            const totalStops = day.excursions.length + day.attractions.length;
            const prevDay = idx > 0 ? days[idx - 1] : null;
            const nextDay = idx < days.length - 1 ? days[idx + 1] : null;
            const hasMovableItems =
              day.excursions.some((e) => e.tourDay === 1) ||
              day.attractions.length > 0;
            const dayNumLabel = String(day.dayNumber).padStart(2, "0");

            return (
              <li
                key={day.date}
                data-testid={`tb-review-day-${day.dayNumber}`}
                className={cn(
                  "grid lg:grid-cols-[14rem_1fr]",
                  // A day with nothing on it needs less room on a phone.
                  totalStops === 0
                    ? "gap-3 py-4 sm:gap-6 sm:py-6"
                    : "gap-6 py-6 sm:py-8",
                )}
              >
                {/* Left rail: Day number, date, pacing status & swap-day controls */}
                <div className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-display text-3xl leading-none tracking-[-0.04em] text-ink">
                        {dayNumLabel}
                      </span>
                      <span className="text-sm font-bold text-slate">
                        {copy.plan.dayPrefix} {day.dayNumber}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-ink">
                      {formatDateLocalized(day.date, locale)}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {totalStops === 0 ? (
                        <span className="inline-flex items-center rounded-full bg-ivory px-2.5 py-0.5 text-xs font-semibold text-slate">
                          {freeDates.includes(day.date)
                            ? planCopy.freeOn
                            : copy.review.clearDayBadge}
                        </span>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full bg-ivory px-2.5 py-0.5 text-xs font-semibold tabular-nums text-ink">
                            <Clock className="h-3 w-3 text-petrol" aria-hidden="true" />
                            {copy.review.plannedHours(
                              String(Math.round(day.plannedHours * 10) / 10),
                            )}
                          </span>
                          <span className="inline-flex items-center rounded-full bg-ivory px-2.5 py-0.5 text-xs font-semibold text-slate">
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
                        disabled={!prevDay}
                        onClick={() => prevDay && onSwapDays(day.date, prevDay.date)}
                        data-testid={`tb-swap-day-up-${day.dayNumber}`}
                        aria-label={copy.review.swapEarlier}
                        title={copy.review.swapEarlier}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-sand bg-ivory px-3 text-xs font-semibold text-ink transition-colors hover:bg-linen disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copy.plan.dayPrefix} {day.dayNumber - 1}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!nextDay}
                        onClick={() => nextDay && onSwapDays(day.date, nextDay.date)}
                        data-testid={`tb-swap-day-down-${day.dayNumber}`}
                        aria-label={copy.review.swapLater}
                        title={copy.review.swapLater}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-sand bg-ivory px-3 text-xs font-semibold text-ink transition-colors hover:bg-linen disabled:opacity-35 cursor-pointer"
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
                    <div className="flex min-h-[4.5rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[1.25rem] border border-dashed border-sand bg-ivory/60 px-5 py-4 text-sm text-slate">
                      {copy.review.restDay}
                      <button
                        type="button"
                        data-testid={`tb-free-day-${day.dayNumber}`}
                        aria-pressed={freeDates.includes(day.date)}
                        onClick={() => onToggleFree(day.date)}
                        className="no-print inline-flex min-h-11 cursor-pointer items-center gap-2 font-bold text-ink hover:text-accent"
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
                              className={cn(
                                "grid gap-4 rounded-[1.25rem] border bg-ivory p-4 sm:grid-cols-[5.5rem_1fr] sm:items-center",
                                tourDay > 1
                                  ? "border-petrol/25 bg-ivory/75"
                                  : "border-sand",
                              )}
                            >
                              {cover ? (
                                <div className="relative hidden aspect-[4/3] w-full overflow-hidden rounded-xl bg-linen sm:block">
                                  <Image
                                    src={cover.src}
                                    alt={cover.alt}
                                    fill
                                    sizes="96px"
                                    className="object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="hidden aspect-[4/3] w-full items-center justify-center rounded-xl bg-linen text-petrol sm:flex">
                                  <Compass className="h-5 w-5" aria-hidden="true" />
                                </div>
                              )}

                              <div className="min-w-0 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center rounded-full bg-petrol px-2.5 py-0.5 text-[11px] font-bold text-ivory">
                                      {copy.plan.excursionTag}
                                    </span>
                                    <span className="text-xs font-semibold text-slate">
                                      {hubName} · {tour.durationLabel}
                                    </span>
                                  </div>
                                  {tourDay > 1 && (
                                    <span className="text-xs font-semibold text-petrol">
                                      {copy.review.tourDay(tourDay, tour.durationDays)}
                                    </span>
                                  )}
                                </div>

                                <h3 className="text-base font-extrabold tracking-[-0.02em] text-ink sm:text-lg">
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
                              className="flex items-center gap-3.5 rounded-[1.25rem] border border-sand bg-ivory p-3.5"
                            >
                              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-linen">
                                <Image
                                  src={attraction.photo.src}
                                  alt={attraction.photo.alt}
                                  fill
                                  sizes="56px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-accent">
                                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>{copy.plan.attractionTag}</span>
                                  <span className="text-slate font-semibold">
                                    · {copy.picker.visitMinutes(attraction.visitMinutes)}
                                  </span>
                                </div>
                                <h3 className="mt-0.5 truncate text-sm font-extrabold tracking-[-0.02em] text-ink">
                                  {attraction.name}
                                </h3>
                                <p className="text-xs text-slate">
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

"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, MoonStar } from "lucide-react";
import { InteractiveRouteMap } from "@/components/tour-detail/InteractiveRouteMap";
import { useLocale } from "@/context/LocaleContext";
import { formatClock } from "@/lib/dayline";
import { formatMinutesLocalized } from "@/lib/i18n/formatting";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill } from "@/lib/i18n/pages";
import { dayColour, getItineraryDays } from "@/lib/itinerary";
import { cn } from "@/lib/utils";
import type { CircuitPlanView } from "@/lib/circuitPlan";
import { getCircuitPlanCopy } from "@/lib/i18n/circuitPlan";
import type { Photo } from "@/lib/photos";
import { MEALS } from "@/types/domain";
import type { DepartureCity, RoadRoute, TourCheckpoint } from "@/types/domain";

/** The route map and the days under it. One day is open at a time. */
export function CircuitDays({
  title,
  days,
  stops,
  road,
  city,
  photos,
  plan,
}: {
  plan: CircuitPlanView;
  title: string;
  days: number;
  stops: TourCheckpoint[];
  road?: RoadRoute;
  city: DepartureCity;
  photos: Record<string, Photo>;
}) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale).detail;
  const planCopy = getCircuitPlanCopy(locale);
  const [openDay, setOpenDay] = useState<number | null>(1);
  const [onMap, setOnMap] = useState<number | "all">("all");
  const [stopId, setStopId] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);

  const toggle = (day: number) => {
    const next = openDay === day ? null : day;
    setOpenDay(next);
    setOnMap(next ?? "all");
    setStopId(null);
  };

  return (
    <div>
      <div className="relative">
        <InteractiveRouteMap
          tourTitle={title}
          departureCity={city}
          checkpoints={stops}
          road={road}
          activeDay={onMap}
          activeCheckpointId={stopId}
          focusRequestTick={focusTick}
          onSelectCheckpoint={(id) => {
            setStopId(id);
            const day = stops.find((stop) => stop.id === id)?.day;
            if (day) setOpenDay(day);
          }}
          heightClassName="h-[21rem] sm:h-[30rem]"
        />
        {onMap !== "all" && (
          <button
            type="button"
            onClick={() => {
              setOnMap("all");
              setStopId(null);
            }}
            className="absolute left-3 top-3 z-[450] min-h-11 cursor-pointer rounded-full bg-ivory px-4 text-sm font-bold hover:bg-linen"
          >
            {copy.wholeRoute}
          </button>
        )}
      </div>

      <ol data-testid="circuit-days" className="mt-6 border-t border-ink/15">
        {getItineraryDays(days).map((day) => {
          const all = stops.filter((stop) => stop.day === day);
          const visits = all.filter(
            ({ type }) => type !== "departure" && type !== "return",
          );
          const night = all.find(({ type }) => type === "overnight");
          const cover = visits.find(({ type }) => type !== "overnight") ?? all[0];
          const photo = cover ? photos[cover.imageId ?? ""] : undefined;
          const places = [
            ...new Set(
              visits.map((stop) =>
                stop.type === "overnight" ? stop.locationName : stop.title,
              ),
            ),
          ];
          // A leg belongs to the day of the stop it leads to.
          const legs =
            road?.legs.filter((_, i) => stops[i + 1]?.day === day) ?? [];
          const km = Math.round(legs.reduce((sum, leg) => sum + leg.km, 0));
          const minutes = Math.round(
            legs.reduce((sum, leg) => sum + leg.minutes, 0) / 10,
          ) * 10;
          const open = openDay === day;
          const planDay = plan.days.find((d) => d.day === day);
          const stay = plan.stays.find((s) => s.id === planDay?.stayId);
          const heading =
            plan.explicit && planDay ? planDay.title : places.join(" · ") || cover?.title;
          return (
            <li key={day} className="border-b border-ink/15">
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`circuit-day-${day}`}
                  data-testid={`circuit-day-toggle-${day}`}
                  onClick={() => toggle(day)}
                  className="grid w-full cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-4 py-4 text-left hover:text-accent sm:gap-x-5"
                >
                  <span
                    className="grid h-12 w-12 place-items-center rounded-full text-xl font-extrabold text-ivory"
                    style={{ background: dayColour(day) }}
                  >
                    <span className="sr-only">{copy.day} </span>
                    {day}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-bold leading-snug tracking-[-0.02em] sm:text-xl">
                      {heading}
                    </span>
                    {km > 0 && (
                      <span className="mt-0.5 block text-sm font-normal tracking-normal text-slate">
                        {fill(copy.driving, {
                          km,
                          time: formatMinutesLocalized(minutes, locale),
                        })}
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-5 w-5 text-slate transition-transform",
                      open && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>
              </h3>
              <div
                id={`circuit-day-${day}`}
                hidden={!open}
                className="pb-7 sm:pl-[4.25rem]"
              >
                <div className="grid gap-x-7 gap-y-5 xl:grid-cols-[1fr_1.15fr]">
                  {photo && (
                    <div className="relative aspect-[3/2] self-start overflow-hidden rounded-[1.25rem] bg-aqua">
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        fill
                        sizes="(max-width: 1279px) 100vw, 24rem"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div>
                    <ul className="space-y-1">
                      {all.map((stop) => (
                        <li key={stop.id}>
                          <button
                            type="button"
                            aria-pressed={stop.id === stopId}
                            onClick={() => {
                              setStopId(stop.id);
                              setOnMap(day);
                              setFocusTick((tick) => tick + 1);
                            }}
                            className={cn(
                              "grid min-h-11 w-full cursor-pointer items-baseline gap-x-2 py-1.5 text-left hover:text-accent",
                              stop.illustrativeTime ? "grid-cols-[3.4rem_1fr]" : "grid-cols-1",
                            )}
                          >
                            {stop.illustrativeTime && (
                              <span className="font-extrabold tabular-nums">
                                {formatClock(stop.illustrativeTime)}
                              </span>
                            )}
                            <span>
                              <span
                                className={cn(
                                  "font-bold leading-snug",
                                  stop.id === stopId && "text-accent",
                                )}
                              >
                                {stop.title}
                              </span>
                              <span className="block text-[15px] leading-snug text-slate">
                                {stop.summary}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    {plan.explicit && planDay?.summary && (
                      <p className="mt-3 leading-relaxed">{planDay.summary}</p>
                    )}
                    <p
                      data-testid={`circuit-day-meals-${day}`}
                      className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[14px]"
                    >
                      {planDay &&
                        MEALS.map((meal) => (
                          <span key={meal}>
                            <span className="text-slate">{planCopy.meals[meal]}: </span>
                            <span
                              className={cn(
                                "font-semibold",
                                planDay.meals[meal] === "included" && "text-olive",
                                planDay.meals[meal] === "to-confirm" && "text-accent",
                              )}
                            >
                              {planCopy.mealStatus[planDay.meals[meal]]}
                            </span>
                          </span>
                        ))}
                    </p>
                    {(stay || night) && (
                      <p className="mt-3 flex items-start gap-3 rounded-2xl bg-linen px-4 py-3">
                        <MoonStar
                          className="mt-0.5 h-5 w-5 shrink-0 text-petrol"
                          aria-hidden="true"
                        />
                        <span>
                          <span className="block font-bold">
                            {stay?.guestOwn
                              ? planCopy.dayStayOwn
                              : stay
                              ? fill(planCopy.dayStay, { place: stay.place, category: stay.category })
                              : fill(copy.night, { place: night?.locationName ?? "" })}
                          </span>
                          <span className="block text-sm text-slate">
                            {stay?.guestOwn
                              ? planCopy.ownNote
                              : stay
                                ? planCopy.status[stay.status]
                                : copy.nightNote}
                          </span>
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

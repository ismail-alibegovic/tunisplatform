"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { TripMapData } from "@/components/maps/tripMapData";
import type { VisualDayEntry } from "@/components/trip-builder/VisualTripReview";
import { useLocale } from "@/context/LocaleContext";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { getSiteCopy } from "@/lib/i18n/site";
import {
  dayColour,
  decodePolyline,
  getCityItinerary,
  getMatchingRoad,
  isSeaTrip,
  splitLineAtStops,
} from "@/lib/itinerary";

export interface PlanMapDay {
  day: number;
  colour: string;
  label: string;
  titles: string[];
  lines: { points: [number, number][]; dash?: string }[];
  stops: { name: string; coordinates: [number, number] }[];
}

const Canvas = dynamic(() => import("@/components/trip-builder/PlanMapCanvas"), {
  ssr: false,
});

export function PlanMap({
  days,
  home,
}: {
  days: VisualDayEntry[];
  home: { name: string; coordinates: [number, number] };
}) {
  const { locale } = useLocale();
  const copy = getDiscoverCopy(locale);
  const site = getSiteCopy(locale).map;
  const rootRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [data, setData] = useState<TripMapData | null>(null);
  const [failed, setFailed] = useState(false);
  const hasStops = days.some(
    (day) => day.excursions.length > 0 || day.attractions.length > 0,
  );

  useEffect(() => {
    const node = rootRef.current;
    if (near || !hasStops || !node) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "300px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near, hasStops]);

  useEffect(() => {
    if (!near) return;
    const controller = new AbortController();
    fetch(`/${locale}/map-data`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<TripMapData>;
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [near, locale]);

  const drawn = useMemo<PlanMapDay[]>(() => {
    if (!data) return [];
    return days.flatMap((day) => {
      const lines: PlanMapDay["lines"] = [];
      const stops: PlanMapDay["stops"] = [];
      for (const { item, tour, tourDay } of day.excursions) {
        const source = data.trips[tour.slug];
        const option = tour.departureOptions.find(
          (o) => o.citySlug === item.departureCitySlug,
        );
        const town = data.cities.find((c) => c.slug === item.departureCitySlug);
        if (!source || !option || !town) continue;
        const route = getCityItinerary(
          { checkpoints: source.checkpoints, durationDays: tour.durationDays },
          { schedule: option.schedule, ...source.times[town.slug] },
          town,
        );
        const road = getMatchingRoad(source.roads[town.slug], route);
        const points = route.map((stop) => stop.coordinates);
        const parts = road
          ? splitLineAtStops(
              decodePolyline(road.geometry),
              points,
              road.legs.map((leg) => leg.km),
            )
          : points.slice(1).map((point, i) => [points[i], point]);
        parts.forEach((part, i) => {
          if (route[i + 1].day !== tourDay) return;
          lines.push({
            points: part as [number, number][],
            dash: road ? undefined : isSeaTrip(tour) ? "1 8" : "2 9",
          });
        });
        for (const stop of route) {
          if (stop.day !== tourDay) continue;
          if (stop.type === "departure" || stop.type === "return") continue;
          stops.push({ name: stop.title, coordinates: stop.coordinates });
        }
      }
      for (const { attraction } of day.attractions) {
        stops.push({
          name: attraction.name,
          coordinates: attraction.coordinates,
        });
      }
      if (stops.length === 0) return [];
      return [
        {
          day: day.dayNumber,
          colour: dayColour(day.dayNumber),
          label: fill(copy.doc.day, { day: day.dayNumber }),
          titles: [
            ...day.excursions.map(({ tour }) => tour.title),
            ...day.attractions.map(({ attraction }) => attraction.name),
          ],
          lines,
          stops,
        },
      ];
    });
  }, [data, days, copy.doc.day]);

  return (
    <section
      ref={rootRef}
      data-testid="plan-map"
      aria-labelledby="plan-map-title"
      className="no-print page-shell py-12 sm:py-16"
    >
      <h2 id="plan-map-title" className="type-display-section">
        {copy.plan.mapTitle}
      </h2>
      <p className="mt-3 max-w-2xl text-slate sm:text-lg">
        {hasStops ? copy.plan.mapBody : copy.plan.mapEmpty}
      </p>
      {hasStops && (
        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_20rem]">
          <div className="h-[22rem] sm:h-[30rem]">
            {data ? (
              <Canvas days={drawn} home={home} label={copy.plan.mapTitle} />
            ) : (
              <p className="flex h-full items-center justify-center rounded-[1.5rem] bg-linen px-4 text-center">
                {failed ? site.failed : site.loading}
              </p>
            )}
          </div>
          <ol className="divide-y divide-ink/10 border-y border-ink/15 lg:self-start">
            {drawn.map((day) => (
              <li key={day.day} className="flex gap-3 py-3">
                <span
                  aria-hidden="true"
                  className="mt-1 h-4 w-4 shrink-0 rounded-full"
                  style={{ background: day.colour }}
                />
                <span>
                  <span className="block text-sm text-slate">{day.label}</span>
                  <span className="font-bold leading-snug">
                    {day.titles.join(", ")}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

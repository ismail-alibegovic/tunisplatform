"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { MapTrip, TripMapData } from "@/components/maps/tripMapData";
import { evaluateCatalogue } from "@/components/tours/catalogueEngine";
import {
  parseInitialCatalogueFilters,
  type DurationFilter,
} from "@/components/tours/catalogueFilters";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import {
  getDepartureHubMeta,
  getLocalizedDepartureHubs,
} from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getSeasonLabel } from "@/lib/availability";
import { formatClock } from "@/lib/dayline";
import {
  formatDurationBadge,
  formatMinutesLocalized,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { getSiteCopy } from "@/lib/i18n/site";
import {
  dayColour,
  getCityItinerary,
  getItineraryDays,
  getMatchingRoad,
  isSeaTrip,
} from "@/lib/itinerary";
import { getChildUnitPrice, getStartingPriceForTour } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import {
  SEASON_FILTERS,
  type DepartureHubSlug,
  type SeasonFilter,
  type Tour,
} from "@/types/domain";

const BASE = parseInitialCatalogueFilters({});
const DURATIONS = [
  "all",
  "short",
  "half-day",
  "full-day",
  "two-day",
  "multi-day",
] as const satisfies DurationFilter[];

const roundDrive = (minutes: number) =>
  Math.max(5, Math.round(minutes / 5) * 5);

const Canvas = dynamic(
  () => import("@/components/maps/TunisiaMasterMapCanvas"),
  { ssr: false, loading: () => <MapNotice /> },
);

function MapNotice({ children }: { children?: ReactNode }) {
  const { locale } = useLocale();
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-[1.5rem] bg-ivory/70 px-4 text-center font-medium">
      {children ?? getSiteCopy(locale).map.loading}
    </div>
  );
}

function Select<T extends string>({
  label,
  testId,
  value,
  options,
  onChange,
}: {
  label: string;
  testId: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <label className="block min-w-0 text-sm font-medium">
      {label}
      <select
        data-testid={testId}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="mt-1 h-12 w-full min-w-0 cursor-pointer rounded-xl border border-petrol-deep/30 bg-ivory px-3 text-base font-semibold text-ink hover:border-petrol-deep"
      >
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Every trip from one town on a real map, and the stops of any one of them. */
export function TunisiaMasterMap({ tours }: { tours: Tour[] }) {
  const { locale } = useLocale();
  const site = getSiteCopy(locale);
  const copy = site.map;
  const { preferredDepartureCity: city, setPreferredDepartureCity } =
    useTravelPreferences();
  const [season, setSeason] = useState<SeasonFilter>("all");
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]>("all");
  const [slug, setSlug] = useState<string | null>(null);
  const [stopId, setStopId] = useState<string | null>(null);
  const [near, setNear] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<TripMapData | null>(null);
  const [failed, setFailed] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  // The map and its roads load only when they are about to be seen.
  useEffect(() => {
    const node = rootRef.current;
    if (near || !node) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "500px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);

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
  }, [near, locale, attempt]);

  const listed = useMemo(
    () =>
      evaluateCatalogue(
        tours,
        { ...BASE, city, season, duration },
        "duration",
        locale,
      ).availableTours.map(({ tour }) => tour),
    [tours, city, season, duration, locale],
  );

  const trips = useMemo<MapTrip[]>(() => {
    const home = data?.cities.find((c) => c.slug === city);
    if (!data || !home) return [];
    return listed.flatMap((tour) => {
      const source = data.trips[tour.slug];
      const option = tour.departureOptions.find((o) => o.citySlug === city);
      if (!source || !option) return [];
      const stops = getCityItinerary(
        { checkpoints: source.checkpoints, durationDays: tour.durationDays },
        { schedule: option.schedule, ...source.times[city] },
        home,
      );
      return [
        {
          slug: tour.slug,
          title: tour.title,
          days: tour.durationDays,
          atSea: isSeaTrip(tour),
          stops,
          road: getMatchingRoad(source.roads[city], stops),
        },
      ];
    });
  }, [data, listed, city]);

  // A trip that the new filters leave out simply stops being selected.
  const selected = trips.find((trip) => trip.slug === slug) ?? null;
  const tour = selected
    ? listed.find((item) => item.slug === selected.slug)
    : undefined;
  const hubs = getLocalizedDepartureHubs(locale);
  const cityName = getDepartureHubMeta(city, locale)?.name ?? city;

  const choose = (next: string | null) => {
    setSlug(next);
    setStopId(null);
    // On a phone the map sits above the list, so bring it back into view.
    if (next && window.innerWidth < 1024) {
      mapRef.current?.scrollIntoView({ block: "start" });
    }
  };

  return (
    <section ref={rootRef} className="px-2 sm:px-4">
      <div className="rounded-[1.75rem] bg-aqua py-12 text-petrol-deep sm:rounded-[2.25rem] lg:py-16">
        <div className="page-shell">
          <div className="grid gap-x-12 gap-y-5 lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <h2 className="type-display-section">
              <SplitTitle parts={copy.title} />
            </h2>
            <p className="max-w-md text-lg font-medium leading-relaxed">
              {copy.body}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:max-w-3xl">
            <div className="max-sm:col-span-2">
              <Select<DepartureHubSlug>
                label={copy.town}
                testId="map-city"
                value={city}
                options={hubs.map((hub) => [hub.slug, hub.name])}
                onChange={setPreferredDepartureCity}
              />
            </div>
            <Select<SeasonFilter>
              label={copy.season}
              testId="map-season"
              value={season}
              options={SEASON_FILTERS.map((s) => [s, getSeasonLabel(s, locale)])}
              onChange={setSeason}
            />
            <Select
              label={copy.duration}
              testId="map-duration"
              value={duration}
              options={DURATIONS.map((d) => [d, site.hero.durations[d]])}
              onChange={setDuration}
            />
          </div>

          <div className="mt-5 grid gap-5 lg:h-[42rem] lg:grid-cols-[23rem_minmax(0,1fr)] xl:grid-cols-[26rem_minmax(0,1fr)]">
            <div
              ref={mapRef}
              data-testid="tunisia-discovery-map"
              className="h-[24rem] scroll-mt-20 sm:h-[30rem] lg:order-2 lg:h-full"
            >
              {failed ? (
                <MapNotice>
                  {copy.failed}
                  <Button
                    variant="petrol"
                    onClick={() => {
                      setFailed(false);
                      setAttempt((n) => n + 1);
                    }}
                  >
                    {copy.retry}
                  </Button>
                </MapNotice>
              ) : data ? (
                <Canvas
                  data={data}
                  city={city}
                  trips={trips}
                  selected={selected}
                  activeStopId={stopId}
                  onCity={setPreferredDepartureCity}
                  onTrip={choose}
                  onStop={setStopId}
                />
              ) : (
                <MapNotice />
              )}
            </div>

            <div
              data-testid="tunisia-map-detail-card"
              className="flex min-h-0 flex-col overflow-hidden rounded-[1.5rem] bg-ivory text-ink max-lg:max-h-[38rem]"
            >
              {selected && tour ? (
                <TripDetail
                  key={selected.slug}
                  trip={selected}
                  tour={tour}
                  city={city}
                  stopId={stopId}
                  onStop={setStopId}
                  onBack={() => choose(null)}
                />
              ) : (
                <>
                  <h3 className="px-5 pb-3 pt-5 text-xl leading-tight">
                    {fill(copy.trips, { city: cityName })}{" "}
                    <span
                      data-testid="map-trip-count"
                      className="font-medium text-slate tabular-nums"
                    >
                      {listed.length}
                    </span>
                  </h3>
                  {listed.length === 0 ? (
                    <p className="px-5 pb-6 text-slate">{copy.none}</p>
                  ) : (
                    <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-sand">
                      {listed.map((item) => {
                        const price = getStartingPriceForTour(
                          item,
                          city,
                          locale,
                        );
                        return (
                          <li key={item.slug} className="border-b border-sand">
                            <button
                              type="button"
                              data-testid={`map-trip-${item.slug}`}
                              disabled={!data}
                              onClick={() => choose(item.slug)}
                              className="grid min-h-16 w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-linen disabled:cursor-default"
                            >
                              <span>
                                <span className="block font-bold leading-tight tracking-[-0.015em]">
                                  {item.title}
                                </span>
                                <span className="mt-0.5 block text-sm text-slate">
                                  {formatDurationBadge(item, locale)}
                                </span>
                              </span>
                              <span className="text-right text-sm font-extrabold tabular-nums">
                                {price.amount === null
                                  ? copy.onRequest
                                  : formatPriceEur(price.amount, locale)}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <LocaleLink
                    href={`/destinations/${city}`}
                    className="flex min-h-14 items-center justify-between gap-3 border-t border-sand px-5 font-bold hover:text-accent"
                  >
                    {fill(copy.explore, { city: cityName })}
                    <ArrowRight className="h-5 w-5 shrink-0" />
                  </LocaleLink>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {[
              ["bg-terracotta", copy.legendTown],
              ["bg-petrol", copy.legendPickup],
              ["border-2 border-petrol bg-ivory", copy.legendPlace],
            ].map(([tone, label]) => (
              <span key={label} className="inline-flex items-center gap-2">
                <span className={cn("h-3 w-3 rounded-full", tone)} />
                {label}
              </span>
            ))}
            <span className="max-w-2xl">{copy.disclaimer}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function TripDetail({
  trip,
  tour,
  city,
  stopId,
  onStop,
  onBack,
}: {
  trip: MapTrip;
  tour: Tour;
  city: DepartureHubSlug;
  stopId: string | null;
  onStop: (id: string) => void;
  onBack: () => void;
}) {
  const { locale } = useLocale();
  const copy = getSiteCopy(locale).map;
  const price = getStartingPriceForTour(tour, city, locale).amount;
  const minutes = trip.road?.legs.reduce((sum, leg) => sum + leg.minutes, 0);
  const cover = tour.images[0];

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <button
          type="button"
          onClick={onBack}
          data-testid="map-back"
          className="flex min-h-12 cursor-pointer items-center gap-2 px-5 font-bold hover:text-accent"
        >
          <ArrowLeft className="h-5 w-5" /> {copy.back}
        </button>
        <div className="grid grid-cols-[6rem_1fr] gap-4 px-5 pb-4">
          <span className="relative block aspect-square overflow-hidden rounded-xl bg-linen">
            <Image
              src={cover.src}
              alt={cover.alt}
              fill
              sizes="96px"
              className="object-cover"
            />
          </span>
          <div>
            <h3 className="text-xl leading-[1.1]">{tour.title}</h3>
            <p className="mt-1.5 text-sm text-slate">
              {formatDurationBadge(tour, locale)}
            </p>
          </div>
        </div>
        <p className="border-y border-sand px-5 py-3 text-[15px] font-medium">
          {trip.road && minutes
            ? fill(copy.driving, {
                km: Math.round(trip.road.km),
                time: formatMinutesLocalized(roundDrive(minutes), locale),
              })
            : trip.atSea
              ? copy.sea
              : copy.schematic}
        </p>
        <h4 className="sr-only">{copy.stops}</h4>
        {getItineraryDays(trip.days).map((day) => (
          <div key={day} className="px-5 pt-3">
            {trip.days > 1 && (
              <p className="flex items-center gap-2 font-extrabold">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ background: dayColour(day) }}
                />
                {fill(copy.day, { day })}
              </p>
            )}
            <ol className="pb-2">
              {trip.stops.map((stop, i) => {
                if (stop.day !== day) return null;
                const leg = i > 0 ? trip.road?.legs[i - 1] : undefined;
                const hotel = stop.type === "departure" || stop.type === "return";
                return (
                  <li key={stop.id}>
                    {leg && leg.km >= 1 && (
                      <p className="ml-14 border-l-2 border-sand py-1 pl-3 text-[13px] text-slate tabular-nums">
                        {Math.round(leg.km)} km,{" "}
                        {formatMinutesLocalized(roundDrive(leg.minutes), locale)}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={hotel}
                      aria-pressed={stop.id === stopId}
                      onClick={() => onStop(stop.id)}
                      className={cn(
                        "grid min-h-11 w-full grid-cols-[3.5rem_1fr] items-baseline py-1.5 text-left enabled:cursor-pointer enabled:hover:text-accent",
                        stop.id === stopId && "text-accent",
                      )}
                    >
                      <span className="text-sm font-bold tabular-nums">
                        {formatClock(stop.illustrativeTime)}
                      </span>
                      <span className="font-medium leading-snug">
                        {stop.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
      <div className="border-t border-sand p-5">
        <dl className="flex items-baseline gap-6">
          {price === null ? (
            <div>
              <dt className="sr-only">{copy.adult}</dt>
              <dd className="text-lg font-extrabold">{copy.onRequest}</dd>
            </div>
          ) : (
            [
              [copy.adult, price],
              [copy.child, getChildUnitPrice(price)] as const,
            ].map(([label, amount]) => (
              <div key={label}>
                <dt className="text-[13px] text-slate">{label}</dt>
                <dd className="text-2xl font-extrabold leading-none tracking-[-0.04em] tabular-nums">
                  {formatPriceEur(Number(amount), locale)}
                </dd>
              </div>
            ))
          )}
        </dl>
        <LocaleLink
          href={`/tours/${tour.slug}`}
          data-testid="map-open-trip"
          className={buttonVariants({ className: "mt-4 w-full" })}
        >
          {copy.open} <ArrowRight className="h-4 w-4" />
        </LocaleLink>
      </div>
    </>
  );
}

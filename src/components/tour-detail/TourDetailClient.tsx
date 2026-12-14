"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import { CalendarPlus, Check, Clock3, MapPin, X } from "lucide-react";
import { InteractiveRouteMap } from "@/components/tour-detail/InteractiveRouteMap";
import {
  ItineraryTimeline,
  type CheckpointThumbnail,
  type ItineraryDay,
} from "@/components/tour-detail/ItineraryTimeline";
import { CompareButton } from "@/components/compare/CompareButton";
import { AssistLinks } from "@/components/tour-detail/AssistLinks";
import {
  RelatedTours,
  type RelatedPool,
} from "@/components/tour-detail/RelatedTours";
import { PhotoGallery } from "@/components/tour-detail/PhotoGallery";
import { QuickFacts } from "@/components/tour-detail/QuickFacts";
import { StickyBookingModule } from "@/components/tour-detail/StickyBookingModule";
import {
  formatActiveDuration,
  getCancellationSummary,
  getEffectiveSeasonsAndMonths,
  getIllustrativeSeasonalNotice,
  getWeatherDependencyMeta,
} from "@/components/tour-detail/tourDetailFormat";
import { Accordion } from "@/components/ui/Accordion";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { MonthStrip, SEASON_MONTHS } from "@/components/ui/MonthStrip";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { getCategoryMeta, getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatPrice } from "@/lib/currency";
import type { FaqItem } from "@/lib/data";
import {
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  dayPercent,
  formatClock,
  parseClock,
} from "@/lib/dayline";
import { formatMinutesLocalized } from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getChildUnitPrice } from "@/lib/pricing";
import { getSiteCopy } from "@/lib/i18n/site";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import {
  getCityItinerary,
  getItineraryDays,
  getMatchingRoad,
  isSeaTrip,
} from "@/lib/itinerary";
import { getExperienceTierFromTourType, getExperienceTierLabel } from "@/lib/terminology";
import { cn } from "@/lib/utils";
import type {
  Attraction,
  DepartureCity,
  DepartureHubSlug,
  PickupLocation,
  RoadRoute,
  Tour,
  TourVariant,
} from "@/types/domain";

export interface TourDetailClientProps {
  tour: Tour;
  related: RelatedPool;
  departureCities: DepartureCity[];
  pickupLocationsByCity: Record<string, PickupLocation[]>;
  faqs: FaqItem[];
  checkpointImagesById: Record<string, CheckpointThumbnail>;
  roads: Partial<Record<DepartureHubSlug, RoadRoute>>;
  attractions: Attraction[];
}

const subscribeToLocation = () => () => {};

export function TourDetailClient({
  tour,
  related,
  departureCities,
  pickupLocationsByCity,
  faqs,
  checkpointImagesById,
  roads,
  attractions,
}: TourDetailClientProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const td = messages.tourDetail;
  const copy = getPageCopy(locale).detail;
  const { demo } = getSiteCopy(locale);

  const {
    preferredDepartureCity,
    setPreferredDepartureCity,
    isHydrated,
    recordTourView,
    compareTourSlugs,
  } = useTravelPreferences();

  useEffect(() => recordTourView(tour.slug), [recordTourView, tour.slug]);

  const availableOptions = useMemo(
    () => tour.departureOptions.filter((opt) => opt.isAvailable),
    [tour.departureOptions],
  );

  const defaultCitySlug: DepartureHubSlug = useMemo(() => {
    const primaryMatch = availableOptions.find(
      (opt) => opt.citySlug === tour.primaryDepartureCity,
    );
    return (
      primaryMatch?.citySlug ??
      availableOptions[0]?.citySlug ??
      tour.primaryDepartureCity
    );
  }, [availableOptions, tour.primaryDepartureCity]);

  const [manualCitySlug, setManualCitySlug] = useState<DepartureHubSlug | null>(
    null,
  );
  const [selectedVariantOverride, setSelectedVariantOverride] =
    useState<TourVariant | null>(null);

  const search = useSyncExternalStore(
    subscribeToLocation,
    () => window.location.search,
    () => "",
  );
  const query = new URLSearchParams(search);
  const requestedCity = query.get("city");
  const requestedTier = query.get("tier");
  const cityFromSearch = availableOptions.find(
    (option) => option.citySlug === requestedCity,
  )?.citySlug;

  const activeCitySlug: DepartureHubSlug = useMemo(() => {
    const chosenCity = manualCitySlug ?? cityFromSearch;
    if (chosenCity) return chosenCity;
    if (
      isHydrated &&
      availableOptions.some((opt) => opt.citySlug === preferredDepartureCity)
    ) {
      return preferredDepartureCity;
    }
    return defaultCitySlug;
  }, [
    manualCitySlug,
    cityFromSearch,
    isHydrated,
    preferredDepartureCity,
    availableOptions,
    defaultCitySlug,
  ]);

  const preferredCityUnsupported =
    isHydrated &&
    manualCitySlug === null &&
    !cityFromSearch &&
    !availableOptions.some((opt) => opt.citySlug === preferredDepartureCity);

  const handleCityChange = (nextCitySlug: DepartureHubSlug) => {
    setManualCitySlug(nextCitySlug);
    setPreferredDepartureCity(nextCitySlug);
  };

  const activeOption = useMemo(
    () =>
      availableOptions.find((opt) => opt.citySlug === activeCitySlug) ??
      availableOptions[0] ??
      tour.departureOptions[0],
    [availableOptions, activeCitySlug, tour.departureOptions],
  );

  const activeVariant = useMemo(() => {
    if (
      selectedVariantOverride &&
      activeOption.variants.some((v) => v.id === selectedVariantOverride.id)
    ) {
      return selectedVariantOverride;
    }
    return activeOption.variants.find(
      (variant) => getExperienceTierFromTourType(variant.tourType) === requestedTier,
    ) ?? activeOption.variants[0];
  }, [selectedVariantOverride, activeOption.variants, requestedTier]);

  const activeCityObj: DepartureCity = useMemo(() => {
    const found = departureCities.find((c) => c.slug === activeOption.citySlug);
    if (found) return found;
    const fallbackMeta = getDepartureHubMeta(activeOption.citySlug, locale);
    return {
      slug: activeOption.citySlug,
      name: activeOption.cityName,
      region: fallbackMeta?.regionLabel ?? messages.brand.operatorRegion,
      isPrimaryHub: fallbackMeta?.isPrimary ?? false,
      coordinates: fallbackMeta?.coordinates ?? [35.7643, 10.8113],
      description: fallbackMeta?.shortDescription ?? "",
    };
  }, [departureCities, activeOption, locale, messages.brand.operatorRegion]);

  const activeCityPickups = useMemo(() => {
    const allCityPickups = pickupLocationsByCity[activeOption.citySlug] ?? [];
    if (activeOption.pickupLocationIds.length === 0) return allCityPickups;
    const matched = allCityPickups.filter((loc) =>
      activeOption.pickupLocationIds.includes(loc.id),
    );
    return matched.length > 0 ? matched : allCityPickups;
  }, [pickupLocationsByCity, activeOption]);

  // Bidirectional checkpoint sync between ItineraryTimeline and InteractiveRouteMap
  const sortedCheckpoints = useMemo(
    () => getCityItinerary(tour, activeOption, activeCityObj),
    [tour, activeOption, activeCityObj],
  );
  const road = getMatchingRoad(roads[activeOption.citySlug], sortedCheckpoints);
  const [activeCheckpointId, setActiveCheckpointId] = useState<string | null>(
    () => sortedCheckpoints[0]?.id ?? null,
  );
  const [selectionSource, setSelectionSource] = useState<
    "map" | "timeline" | null
  >(null);
  const [focusRequestTick, setFocusRequestTick] = useState(0);
  const [activeDay, setActiveDay] = useState<ItineraryDay>(1);
  // Long trips list one day at a time, but the map opens on the whole route.
  const [dayChosen, setDayChosen] = useState(tour.durationDays <= 2);
  const [allSights, setAllSights] = useState(false);
  const [expandedCheckpointIds, setExpandedCheckpointIds] = useState<string[]>(
    () =>
      sortedCheckpoints[1]?.id
        ? [sortedCheckpoints[1].id]
        : sortedCheckpoints[0]?.id
          ? [sortedCheckpoints[0].id]
          : [],
  );

  const mapSectionRef = useRef<HTMLDivElement>(null);
  const routeRef = useRef<HTMLElement>(null);

  const handleSelectFromMap = (checkpointId: string) => {
    setActiveCheckpointId(checkpointId);
    setSelectionSource("map");
    const matched = sortedCheckpoints.find((cp) => cp.id === checkpointId);
    if (matched && tour.durationDays >= 2 && activeDay !== "all") {
      setActiveDay(matched.day);
    }
    setExpandedCheckpointIds((prev) =>
      prev.includes(checkpointId) ? prev : [...prev, checkpointId],
    );
  };

  const handleToggleCheckpointExpanded = (checkpointId: string) => {
    setExpandedCheckpointIds((prev) =>
      prev.includes(checkpointId)
        ? prev.filter((id) => id !== checkpointId)
        : [...prev, checkpointId],
    );
  };

  const handleSelectFromTimeline = (checkpointId: string) => {
    setActiveCheckpointId(checkpointId);
    setSelectionSource("timeline");
  };

  const handleFocusOnMap = (checkpointId: string) => {
    setActiveCheckpointId(checkpointId);
    setSelectionSource("timeline");
    setFocusRequestTick((prev) => prev + 1);
    mapSectionRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "nearest",
    });
  };

  const categoryMeta = getCategoryMeta(tour.category, locale);
  const categoryName = categoryMeta?.name ?? tour.category;
  const preferredCityName =
    getDepartureHubMeta(preferredDepartureCity, locale)?.name ??
    preferredDepartureCity;
  const durationText = formatActiveDuration(tour, activeOption, locale);
  const { schedule } = activeOption;
  const multiDay = schedule.durationDays > 1;

  const { operatingMonths, availableSeasons } = getEffectiveSeasonsAndMonths(tour, activeOption);
  const weatherMeta = getWeatherDependencyMeta(
    tour.weatherDependency.level,
    locale,
  );
  const { adultPrice, basis, currency } = activeVariant.priceRule;
  const hasPrice = basis === "per-person" && adultPrice != null && adultPrice > 0;
  const priceText = hasPrice
    ? formatPrice(adultPrice, currency, { locale })
    : messages.terminology.priceOnRequest;

  const canCompare =
    activeOption.variants.some(({ tourType }) => tourType === "group") &&
    activeOption.variants.some(({ tourType }) => tourType === "private");
  const planQuery = new URLSearchParams({
    tours: tour.slug,
    city: activeOption.citySlug,
    format: getExperienceTierFromTourType(activeVariant.tourType),
  });

  const sights = sortedCheckpoints.flatMap((cp) => {
    if (cp.type !== "attraction" && cp.type !== "overnight") return [];
    if (tour.durationDays > 2 && cp.type === "overnight") return [];
    const place = attractions.find(({ id }) => id === cp.attractionId);
    const image =
      checkpointImagesById[cp.imageId ?? ""] ??
      checkpointImagesById[place?.coverImageId ?? ""];
    return image ? [{ cp, place, image }] : [];
  });
  const foldSights = sights.length > 6 && !allSights;

  const rule = activeVariant.priceRule;
  const ageNotes = [
    rule.childPrice === null || rule.childPrice === undefined
      ? copy.childNoRate
      : fill(copy.childRule, {
          max: rule.childMaxAge,
          next: rule.childMaxAge + 1,
        }),
    rule.freeUnderAge !== undefined
      ? fill(copy.childFree, { free: rule.freeUnderAge })
      : null,
    tour.familyFriendly ? copy.familyYes : copy.familyNo,
  ].filter(Boolean);

  const goToStop = (id: string) => {
    handleSelectFromMap(id);
    routeRef.current?.scrollIntoView({ block: "start" });
  };

  /** From a photo to its marker and its line in the itinerary. */
  const showSightOnMap = (id: string) => {
    handleSelectFromMap(id);
    handleFocusOnMap(id);
  };

  const dayBars = getItineraryDays(schedule.durationDays);
  const atSea = isSeaTrip(tour);
  const barFrom = parseClock(schedule.departureTime) ?? DAY_START_MINUTES;
  const barTo = parseClock(schedule.returnTime) ?? DAY_END_MINUTES;

  return (
    <div>
      {/* Title and photos */}
      <div className="page-shell pt-6 md:pt-9">
        <nav
          aria-label={isPl ? "Ścieżka nawigacji" : "Breadcrumb"}
          className="flex flex-wrap items-center gap-x-2 text-sm text-slate"
        >
          <LocaleLink href="/" className="py-1 hover:text-ink">
            {copy.home}
          </LocaleLink>
          <span aria-hidden="true">/</span>
          <LocaleLink href="/tours" className="py-1 hover:text-ink">
            {td.breadcrumbTours}
          </LocaleLink>
          <span aria-hidden="true">/</span>
          <LocaleLink
            href={`/experiences/${tour.category}`}
            className="py-1 font-semibold text-ink underline decoration-terracotta decoration-2 underline-offset-4"
          >
            {categoryName}
          </LocaleLink>
        </nav>

        <div className="mb-7 mt-5 grid items-end gap-x-12 gap-y-5 md:mb-10 lg:grid-cols-[1.7fr_1fr]">
          <h1 className="type-display-page max-sm:text-[clamp(2rem,8.8vw,2.45rem)]">
            {tour.title}
          </h1>
          <div>
            <p className="text-lg leading-snug text-slate max-sm:text-base md:text-xl">
              {tour.subtitle}
            </p>
            <p
              data-testid="mobile-key-facts-strip"
              className="mt-4 flex flex-wrap items-baseline gap-x-5 border-t-2 border-ink pt-3 font-semibold max-sm:items-center max-sm:justify-between max-sm:gap-x-3 max-sm:gap-y-1.5 max-sm:rounded-2xl max-sm:border max-sm:border-sand max-sm:bg-[#fffcf7] max-sm:px-3.5 max-sm:py-2.5 max-sm:text-sm"
            >
              <span className="max-sm:inline-flex max-sm:items-center max-sm:gap-1.5">
                <Clock3 className="h-4 w-4 text-accent sm:hidden" aria-hidden="true" />
                {durationText}
              </span>
              <span>
                <span className="text-xl font-extrabold tracking-[-0.03em]">
                  {priceText}
                </span>
                {hasPrice && ` ${messages.terminology.perPerson}`}
              </span>
            </p>
            <p className="mt-2 text-sm text-slate">{demo.terms}</p>
          </div>
        </div>

        <PhotoGallery images={tour.images} tourTitle={tour.title} />

        <div className={cn("mt-6", canCompare && "max-sm:rounded-[1.4rem] max-sm:border max-sm:border-sand/85 max-sm:bg-[#fffcf7] max-sm:p-3.5")}>
          {canCompare && (
            <section aria-labelledby="compare-tour-options" data-testid="tour-option-comparison">
              <h2 id="compare-tour-options" className="text-xl font-bold leading-tight">
                {copy.compareOptions}
              </h2>
              <p className="mt-1 text-sm text-slate max-sm:flex max-sm:items-center max-sm:gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-accent sm:hidden" aria-hidden="true" />
                <span>{activeCityObj.name} · {demo.rates}</span>
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-2 sm:gap-4">
                {activeOption.variants.map((variant) => {
                  const { basis, adultPrice, currency } = variant.priceRule;
                  const priced = basis === "per-person" && adultPrice != null && adultPrice > 0;
                  const multiple = activeOption.variants.filter(
                    (option) => option.tourType === variant.tourType,
                  ).length > 1;
                  return (
                    <li
                      key={variant.id}
                      className={cn(
                        "min-w-0 rounded-2xl border border-sand px-3 py-4 max-sm:px-2.5 max-sm:py-3 sm:p-5",
                        variant.tourType === "private"
                          ? "bg-aqua/65 max-sm:border-petrol/15 max-sm:bg-aqua/35"
                          : "bg-linen/65",
                      )}
                    >
                      <h3 className="text-sm font-bold leading-tight sm:text-base">
                        <span className="sm:hidden">
                          {variant.tourType === "private" ? "VIP" : "Standard"}
                        </span>
                        <span className="hidden sm:inline">
                          {getExperienceTierLabel(variant.tourType, locale)}
                        </span>
                      </h3>
                      {multiple && <p className="mt-1 text-sm">{variant.title}</p>}
                      <p className={cn(
                        "mt-2 text-lg font-extrabold tabular-nums max-sm:leading-tight sm:text-2xl",
                        priced && "max-sm:text-2xl",
                      )}>
                        {priced ? formatPrice(adultPrice, currency, { locale }) : messages.terminology.priceOnRequest}
                      </p>
                      {priced && (
                        <p className="text-xs text-slate sm:text-sm">
                          {messages.terminology.perPerson}
                          <span className="mt-0.5 block tabular-nums">
                            {messages.tourCard.childFrom}{" "}
                            {formatPrice(getChildUnitPrice(adultPrice), currency, { locale })}
                          </span>
                        </p>
                      )}
                      <p className="mt-2 text-sm leading-snug text-slate max-sm:border-t max-sm:border-petrol/10 max-sm:pt-2">{variant.description}</p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <LocaleLink
              href={`/build-your-trip?${planQuery}`}
              data-testid="tour-add-to-plan"
              className={buttonVariants({ variant: "outline", className: "max-sm:w-full max-sm:border-petrol/30 max-sm:bg-ivory max-sm:text-petrol-deep" })}
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              {copy.addToPlan}
            </LocaleLink>
            <CompareButton slug={tour.slug} title={tour.title} />
            {isHydrated && compareTourSlugs.length > 1 && (
              <LocaleLink
                href={`/compare?tours=${compareTourSlugs.join(",")}`}
                data-testid="detail-compare-open"
                className="inline-flex min-h-11 items-center text-sm font-bold underline decoration-terracotta decoration-2 underline-offset-[5px]"
              >
                {fill(getDiscoverCopy(locale).compare.tray, {
                  count: compareTourSlugs.length,
                })}
              </LocaleLink>
            )}
          </div>
        </div>

        <nav
          aria-label={copy.jump.label}
          data-testid="tour-jump-nav"
          className="-mx-5 mt-6 flex gap-x-7 overflow-x-auto px-5 [scrollbar-width:none] max-sm:gap-x-2 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {(
            [
              ["the-plan", copy.jump.day],
              ["included", copy.jump.included],
              ["route", copy.jump.route],
              ["when", copy.jump.season],
              ["questions", copy.jump.questions],
            ] as const
          ).map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="inline-flex min-h-11 shrink-0 items-center font-bold underline decoration-sand decoration-2 underline-offset-[6px] hover:decoration-terracotta max-sm:rounded-full max-sm:border max-sm:border-sand max-sm:px-3 max-sm:text-sm max-sm:no-underline"
            >
              {label}
            </a>
          ))}
        </nav>

        {tour.confirmationStatus === "sample-unconfirmed" && (
          <p
            data-testid="sample-unconfirmed-notice"
            className="mt-6 border-l-4 border-terracotta pl-4 text-[15px] font-medium"
          >
            {copy.sample}
          </p>
        )}
      </div>

      {/* The day */}
      <section
        id="the-plan"
        data-testid="day-at-a-glance"
        aria-labelledby="day-title"
        className="mt-6 scroll-mt-20 bg-aqua py-10 md:mt-8 md:py-16"
      >
        <div className="page-shell">
          <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4">
            <h2 id="day-title" className="type-display-section">
              {td.dayAtGlance}
            </h2>
            <p className="text-sm text-slate">{demo.times}</p>
            <div
              role="group"
              aria-label={td.departureCity}
              className="flex flex-wrap gap-x-6"
            >
              {availableOptions.map((opt) => {
                const active = opt.citySlug === activeOption.citySlug;
                return (
                  <button
                    key={opt.citySlug}
                    type="button"
                    data-testid={`hero-city-pill-${opt.citySlug}`}
                    aria-pressed={active}
                    onClick={() => handleCityChange(opt.citySlug)}
                    className={cn(
                      "min-h-11 cursor-pointer text-base underline-offset-[7px] md:text-lg",
                      active
                        ? "font-extrabold underline decoration-terracotta decoration-[3px]"
                        : "font-medium hover:underline",
                    )}
                  >
                    {opt.cityName}
                  </button>
                );
              })}
            </div>
          </div>
          {preferredCityUnsupported && (
            <p className="mt-2 text-[15px]">
              {fill(copy.notServed, {
                preferred: preferredCityName,
                city: activeOption.cityName,
              })}
            </p>
          )}

          <div
            className={cn(
              "mt-9 grid gap-x-3 gap-y-8 md:mt-12",
              multiDay && "md:grid-cols-2",
              dayBars.length > 2 && "xl:grid-cols-3",
            )}
          >
            {dayBars.map((day) => {
              const from = dayPercent(day === 1 ? barFrom : DAY_START_MINUTES);
              const to = dayPercent(
                day === dayBars.length ? barTo : DAY_END_MINUTES,
              );
              const stops = sortedCheckpoints.filter(
                (cp) => !multiDay || cp.day === day,
              );
              return (
                <div key={day} className="min-w-0">
                  {multiDay && (
                    <p className="mb-3 font-bold">
                      {copy.day} {day}
                    </p>
                  )}
                  <div aria-hidden="true">
                    <div className="relative h-4 rounded-full bg-ink/12">
                      <span
                        className="absolute inset-y-0 rounded-full bg-terracotta transition-[left,width] duration-500"
                        style={{ left: `${from}%`, width: `${to - from}%` }}
                      />
                      {stops.map((cp) => (
                        <span
                          key={cp.id}
                          className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ivory"
                          style={{
                            left: `clamp(8px, ${dayPercent(parseClock(cp.illustrativeTime) ?? 0)}%, calc(100% - 8px))`,
                          }}
                        />
                      ))}
                    </div>
                    <div className="mt-2 flex justify-between text-[13px] tabular-nums text-ink/75">
                      {[6, 10, 14, 18, 22].map((hour) => (
                        <span key={hour}>{hour}:00</span>
                      ))}
                    </div>
                  </div>
                  <ol className="mt-6 grid gap-x-5 gap-y-1 sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
                    {stops.map((cp) => (
                      <li key={cp.id}>
                        <button
                          type="button"
                          onClick={() => goToStop(cp.id)}
                          className="group flex min-h-11 w-full cursor-pointer items-baseline gap-3 text-left sm:block"
                        >
                          <span className="w-14 shrink-0 text-lg font-extrabold tabular-nums tracking-[-0.03em] sm:block sm:text-xl">
                            {formatClock(cp.illustrativeTime)}
                          </span>
                          <span className="text-[15px] leading-snug underline-offset-4 group-hover:underline">
                            {cp.type === "departure" || cp.type === "return"
                              ? activeOption.cityName
                              : cp.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
          <p className="mt-7 max-w-[46rem] text-[15px]">{copy.dayBody}</p>
        </div>
      </section>

      {/* What it is, and booking it */}
      <div className="page-shell mt-12 grid gap-x-14 gap-y-12 md:mt-20 lg:grid-cols-[minmax(0,1fr)_25rem] xl:grid-cols-[minmax(0,1fr)_29rem]">
        <div className="min-w-0 space-y-16 md:space-y-20">
          <section>
            <h2 className="type-display-section">
              <SplitTitle
                parts={multiDay
                    ? dayBars.length > 2
                      ? copy.aboutTitleMultiDay
                      : copy.aboutTitleTwoDays
                    : copy.aboutTitle}
              />
            </h2>
            <p className="mt-6 max-w-[38rem] text-lg leading-relaxed">
              {tour.editorialDescription || tour.summary}
            </p>
            {tour.highlights.length > 0 && (
              <ul className="mt-6 max-w-[38rem] space-y-2.5">
                {tour.highlights.map((item) => (
                  <li key={item} className="flex gap-3 font-semibold">
                    <Check
                      className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {sights.length > 0 && (
            <section>
              <h2 className="type-display-section">
                <SplitTitle parts={copy.seeTitle} />
              </h2>
              <ul className="mt-8 space-y-9">
                {(foldSights ? sights.slice(0, 4) : sights).map(({ cp, place, image }, index) => (
                  <li
                    key={cp.id}
                    className={cn(
                      "grid gap-x-7 gap-y-4 sm:items-center",
                      index % 2
                        ? "sm:grid-cols-[1fr_1.15fr] sm:[&>figure]:order-2"
                        : "sm:grid-cols-[1.15fr_1fr]",
                    )}
                  >
                    <figure className="relative aspect-[3/2] overflow-hidden rounded-[1.5rem] bg-linen">
                      <Image
                        src={image.src}
                        alt={image.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, 32vw"
                        className="object-cover"
                      />
                    </figure>
                    <div>
                      <h3 className="text-2xl leading-tight">
                        {place ? (
                          <LocaleLink
                            href={`/guide/${place.id}`}
                            className="hover:text-accent"
                          >
                            {place[locale].name}
                          </LocaleLink>
                        ) : (
                          cp.title
                        )}
                      </h3>
                      <p className="mt-2 leading-relaxed text-slate">
                        {place?.[locale].description ?? cp.summary}
                      </p>
                      {place && (
                        <p className="mt-3 text-[15px] font-semibold">
                          {[
                            place.visitMinutes > 0 &&
                              fill(copy.visit, {
                                time: formatMinutesLocalized(
                                  place.visitMinutes,
                                  locale,
                                ),
                              }),
                            ...place.requirements.map(
                              (key) =>
                                (copy.requirements as Record<string, string>)[
                                  key
                                ],
                            ),
                          ]
                            .filter((note) => typeof note === "string")
                            .map((note) => note.replace(/\.?$/, "."))
                            .join(" ")}
                        </p>
                      )}
                      <button
                        type="button"
                        data-testid={`sight-on-map-${cp.id}`}
                        onClick={() => showSightOnMap(cp.id)}
                        className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-[15px] font-bold hover:text-accent"
                      >
                        <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                        <span className="tabular-nums">
                          {formatClock(cp.illustrativeTime)}
                        </span>
                        {copy.onMap}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              {foldSights && (
                <button
                  type="button"
                  data-testid="show-all-sights"
                  onClick={() => setAllSights(true)}
                  className={cn(buttonVariants({ variant: "outline" }), "mt-9")}
                >
                  {fill(copy.allSights, { count: sights.length })}
                </button>
              )}
            </section>
          )}

          <section id="included" className="scroll-mt-24">
            <h2 className="type-display-section">
              <SplitTitle parts={copy.priceTitle} />
            </h2>
            <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {[
                {
                  title: td.includedTitle,
                  items: tour.included,
                  Icon: Check,
                },
                { title: td.excludedTitle, items: tour.excluded, Icon: X },
              ].map(({ title, items, Icon }) => (
                <div key={title}>
                  <h3 className="border-t-2 border-ink pt-3 text-xl">
                    {title}
                  </h3>
                  {Icon === Check &&
                    tour.confirmationStatus === "sample-unconfirmed" && (
                      <p className="mt-1 text-[15px] text-slate">
                        {copy.sampleIncluded}
                      </p>
                    )}
                  <ul className="mt-2">
                    {items.map((item) => (
                      <li
                        key={item}
                        className="flex gap-3 border-b border-sand py-2.5"
                      >
                        <Icon
                          aria-hidden="true"
                          strokeWidth={2.5}
                          className={cn(
                            "mt-1 h-4 w-4 shrink-0",
                            Icon === Check ? "text-olive" : "text-slate",
                          )}
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {tour.optionalExtras.length > 0 && (
              <div className="mt-9">
                <h3 className="border-t-2 border-ink pt-3 text-xl">
                  {td.optionalExtrasTitle}
                </h3>
                <p className="mt-1 text-[15px] text-slate">{copy.extrasBody}</p>
                <ul>
                  {tour.optionalExtras.map((extra) => (
                    <li
                      key={extra.id}
                      className="flex items-start justify-between gap-6 border-b border-sand py-3"
                    >
                      <span>
                        <span className="font-bold">{extra.title}</span>
                        <span className="block text-[15px] text-slate">
                          {extra.description}
                        </span>
                      </span>
                      <span className="shrink-0 text-right font-bold">
                        +{formatPrice(extra.price, extra.currency, { locale })}
                        <span className="block text-[13px] font-normal text-slate">
                          {extra.pricingBasis === "per-person"
                            ? messages.terminology.perPerson
                            : copy.perBooking}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <QuickFacts
            tour={tour}
            activeOption={activeOption}
            activeVariant={activeVariant}
            pickupLocations={activeCityPickups}
          />
        </div>

        <div className="min-w-0">
          <StickyBookingModule
            tour={tour}
            activeCitySlug={activeOption.citySlug}
            onChangeCitySlug={handleCityChange}
            pickupLocationsByCity={pickupLocationsByCity}
            onVariantChange={setSelectedVariantOverride}
          />
          <AssistLinks
            slug={tour.slug}
            title={tour.title}
            city={activeOption.citySlug}
          />
        </div>
      </div>

      {/* Stops and map */}
      <section id="route" ref={routeRef} className="mt-16 scroll-mt-20 md:mt-28">
        <div className="page-shell">
          <h2 className="type-display-section">
            <SplitTitle
              parts={copy.routeTitle.map((part) =>
                fill(part, { city: activeOption.cityName }),
              )}
            />
          </h2>
          <p className="mt-4 max-w-[34rem] text-lg text-slate">
            {copy.routeBody}
          </p>
          <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_1.05fr]">
            <div
              ref={mapSectionRef}
              className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start"
            >
              <InteractiveRouteMap
                tourTitle={tour.title}
                departureCity={activeCityObj}
                checkpoints={sortedCheckpoints}
                road={road}
                atSea={atSea}
                activeDay={dayChosen ? activeDay : "all"}
                activeCheckpointId={activeCheckpointId}
                focusRequestTick={focusRequestTick}
                onSelectCheckpoint={handleSelectFromMap}
                heightClassName="h-[22rem] sm:h-[28rem] lg:h-[min(36rem,calc(100vh-14rem))]"
              />
            </div>
            <ItineraryTimeline
              checkpoints={sortedCheckpoints}
              road={road}
              durationDays={tour.durationDays}
              activeCheckpointId={activeCheckpointId}
              selectionSource={selectionSource}
              activeDay={activeDay}
              onChangeActiveDay={(day) => {
                setActiveDay(day);
                setDayChosen(true);
              }}
              expandedIds={expandedCheckpointIds}
              onToggleExpanded={handleToggleCheckpointExpanded}
              onSelectCheckpoint={handleSelectFromTimeline}
              onFocusOnMap={handleFocusOnMap}
              checkpointImagesById={checkpointImagesById}
            />
          </div>
        </div>
      </section>

      {/* Season and pickup */}
      <div className="page-shell mt-16 grid gap-x-16 gap-y-14 md:mt-28 lg:grid-cols-2">
        <section
          id="when"
          data-testid="seasonal-weather-section"
          className="scroll-mt-24"
        >
          <h2 className="type-display-section">
            <SplitTitle parts={copy.whenTitle} />
          </h2>
          <div className="mt-7">
            <MonthStrip
              months={
                operatingMonths?.length
                  ? operatingMonths
                  : availableSeasons.flatMap((season) => SEASON_MONTHS[season])
              }
              bestSeasons={tour.recommendedSeasons}
              locale={locale}
            />
          </div>
          <div className="mt-5 max-w-[36rem] space-y-3 text-slate">
            {tour.seasonalNote && <p>{tour.seasonalNote}</p>}
            <p className="text-[15px]">
              {getIllustrativeSeasonalNotice(locale)}
            </p>
          </div>
        </section>

        <section data-testid="pickup-meeting-section">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.pickupTitle} />
          </h2>
          <p className="mt-7 border-t-2 border-ink pt-3 text-xl font-bold">
            {copy.pickup}, {activeOption.cityName}
          </p>
          {activeCityPickups.length > 0 && (
            <ul className="mt-1">
              {activeCityPickups.map((loc) => (
                <li
                  key={loc.id}
                  className="grid gap-x-6 border-b border-sand py-3 sm:grid-cols-[1fr_auto]"
                >
                  <span className="font-semibold">{loc.name}</span>
                  <span className="font-semibold tabular-nums">
                    {loc.pickupWindow}
                  </span>
                  <span className="text-[15px] text-slate sm:col-span-2">
                    {loc.notes ?? loc.zone}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {activeOption.transferNote && (
            <p className="mt-4 max-w-[36rem] text-slate">
              {activeOption.transferNote}
            </p>
          )}
          <LocaleLink
            href={`/destinations/${activeOption.citySlug}`}
            className="mt-3 inline-flex min-h-11 items-center font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
          >
            {fill(copy.pickupMore, { city: activeOption.cityName })}
          </LocaleLink>
        </section>
      </div>

      {/* Good to know, and questions */}
      <div className="page-shell mt-16 grid gap-x-16 gap-y-14 pb-16 md:mt-28 md:pb-28 lg:grid-cols-2">
        <section data-testid="practical-info-section">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.knowTitle} />
          </h2>
          <dl className="mt-7 border-t-2 border-ink">
            {tour.goodToKnow.length > 0 && (
              <KnowRow title={copy.bring}>
                <ul className="space-y-1.5">
                  {tour.goodToKnow.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </KnowRow>
            )}
            <KnowRow title={copy.pace}>
              {copy.paceText[tour.difficulty]}
            </KnowRow>
            <KnowRow title={copy.ages}>{ageNotes.join(" ")}</KnowRow>
          </dl>
          <dl data-testid="weather-cancellation-section">
            <KnowRow title={copy.weather}>
              <span
                data-testid="weather-dependency-level"
                className="block font-semibold text-ink"
              >
                {weatherMeta.label}
              </span>
              <span data-testid="weather-dependency-note">
                {tour.weatherDependency.note}
              </span>
              {activeOption.availability.availabilityNote && (
                <span className="mt-1.5 block">
                  {activeOption.availability.availabilityNote}
                </span>
              )}
            </KnowRow>
            <KnowRow title={copy.change}>
              {getCancellationSummary(tour, locale)}
            </KnowRow>
          </dl>
        </section>

        {faqs.length > 0 && (
          <section
            id="questions"
            aria-label={td.faqTitle}
            className="scroll-mt-24"
          >
            <h2 className="type-display-section">
              <SplitTitle parts={copy.faqTitle} />
            </h2>
            <Accordion
              className="mt-7"
              items={faqs.map((item, idx) => ({
                id: `faq-${idx}`,
                title: item.question,
                content: <p>{item.answer}</p>,
              }))}
            />
          </section>
        )}
      </div>

      <RelatedTours
        tour={tour}
        pool={related}
        city={activeOption.citySlug}
        date={/[?&]date=(\d{4}-\d{2}-\d{2})/.exec(search)?.[1]}
      />
    </div>
  );
}

function KnowRow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-6 gap-y-1 border-b border-sand py-4 sm:grid-cols-[11rem_1fr]">
      <dt className="font-bold">{title}</dt>
      <dd className="leading-relaxed text-slate">{children}</dd>
    </div>
  );
}

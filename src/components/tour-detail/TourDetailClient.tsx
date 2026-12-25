"use client";

import { quoteUnitLabel } from "@/lib/quotePrice";

import { PickupFinder } from "@/components/pickup/PickupFinder";
import { pickupRangeFor } from "@/lib/hotelPickup";
import { formatPickupRanges } from "@/lib/pickupDisplay";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { CalendarPlus, Check, ChevronDown, Clock3, MapPin, Tag, Undo2, X } from "lucide-react";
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
  formatReturnTime,
  getCancellationSummary,
  getEffectiveSeasonsAndMonths,
  getIllustrativeSeasonalNotice,
  getWeatherDependencyMeta,
} from "@/components/tour-detail/tourDetailFormat";
import { Accordion } from "@/components/ui/Accordion";
import { buttonVariants } from "@/components/ui/Button";
import { DemoNote } from "@/components/ui/DemoNote";
import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { MonthStrip, SEASON_MONTHS } from "@/components/ui/MonthStrip";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { getCategoryMeta, getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useLocaleSwitchCarry } from "@/lib/useLocaleSwitchCarry";
import { guideConfirmsLabel, pickupWindowText } from "@/lib/pickupTime";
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
import { getDiscoverCopy } from "@/lib/i18n/discover";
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
import { tx } from "@/lib/i18n/catalog";
import { tierOf, withInclusions } from "@/lib/inclusions";
import { VipBand } from "@/components/vip/VipBand";

export interface TourDetailClientProps {
  tour: Tour;
  related: RelatedPool;
  departureCities: DepartureCity[];
  pickupLocationsByCity: Record<string, PickupLocation[]>;
  faqs: FaqItem[];
  checkpointImagesById: Record<string, CheckpointThumbnail>;
  roads: Partial<Record<DepartureHubSlug, RoadRoute>>;
  attractions: Attraction[];
  /** In the VIP section: `tour` then holds VIP packages only. */
  vip?: boolean;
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
  vip: vipOnly = false,
}: TourDetailClientProps) {
  const { locale, messages } = useLocale();
  const td = messages.tourDetail;
  const copy = getPageCopy(locale).detail;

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

  // A town picked on this page goes with it when the language changes.
  useLocaleSwitchCarry({ city: manualCitySlug });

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
  const [expandedCheckpointIds, setExpandedCheckpointIds] = useState<string[]>([]);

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
  const { adultPrice, basis, currency, quotePrice } = activeVariant.priceRule;
  const hasPrice = basis === "per-person" && adultPrice != null && adultPrice > 0;
  const priceText = hasPrice
    ? formatPrice(adultPrice, currency, { locale })
    : quotePrice ? formatPrice(quotePrice.amount, currency, { locale }) : messages.terminology.priceOnRequest;

  const canCompare =
    activeOption.variants.some(({ tourType }) => tourType === "group") &&
    activeOption.variants.some(({ tourType }) => tourType === "private");
  const planQuery = new URLSearchParams({
    tours: tour.slug,
    city: activeOption.citySlug,
    format: getExperienceTierFromTourType(activeVariant.tourType),
  });

  const lists = withInclusions(tour, tierOf(activeVariant.tourType), locale);
  const ageNotes = [
    copy.childRule,
    tour.familyFriendly ? copy.familyYes : copy.familyNo,
  ].filter(Boolean);

  const hotelRanges = pickupRangeFor(tour.slug, activeOption.citySlug);
  const keyFacts = [
    { Icon: Clock3, label: td.duration, value: durationText, note: undefined },
    ...(hotelRanges.length > 0
      ? [
          {
            Icon: MapPin,
            label: tx(locale, "Hotel pickup", "Odbiór z hotelu"),
            value: formatPickupRanges(locale, hotelRanges),
            note: tx(locale, "depends on your hotel", "zależy od hotelu"),
          },
        ]
      : parseClock(schedule.departureTime) === null
        ? [
            {
              Icon: MapPin,
              label: tx(locale, "Hotel pickup", "Odbiór z hotelu"),
              value: guideConfirmsLabel(locale),
              note: undefined,
            },
          ]
        : [
          {
            Icon: MapPin,
            label: fill(copy.leaves, { city: activeOption.cityName }),
            value: schedule.departureTime,
            note: undefined,
          },
          {
            Icon: Undo2,
            label: copy.back,
            value: formatReturnTime(schedule.returnTime, locale),
            note: undefined,
          },
        ]),
    {
      Icon: Tag,
      label: hasPrice ? copy.priceFrom : copy.price,
      value: priceText,
      note: hasPrice ? messages.terminology.perPerson : quotePrice ? quoteUnitLabel(quotePrice, locale) : undefined,
    },
  ];

  const goToStop = (id: string) => {
    handleSelectFromMap(id);
    routeRef.current?.scrollIntoView({ block: "start" });
  };

  const dayBars = getItineraryDays(schedule.durationDays);
  const atSea = isSeaTrip(tour);
  const barFrom = parseClock(schedule.departureTime) ?? DAY_START_MINUTES;
  const barTo = parseClock(schedule.returnTime) ?? DAY_END_MINUTES;

  return (
    <div>
      {vipOnly && <VipBand slug={tour.slug} locale={locale} />}
      <PhotoGallery images={tour.images} tourTitle={tour.title} />

      {/* On phones this is a sheet that lies over the foot of the photo. */}
      <div className="page-shell relative grid gap-x-14 gap-y-8 max-md:-mt-7 max-md:rounded-t-[1.75rem] max-md:bg-ivory max-md:pt-5 md:mt-8 lg:grid-cols-[minmax(0,1fr)_25rem] xl:gap-x-20 xl:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="min-w-0">
          <nav
            aria-label={tx(locale, "Breadcrumb", "Ścieżka nawigacji")}
            className="flex flex-wrap items-center gap-x-2 text-[13px] text-slate md:text-sm"
          >
            <LocaleLink href="/" className="py-1 hover:text-ink">
              {copy.home}
            </LocaleLink>
            <span aria-hidden="true">/</span>
            {vipOnly ? (
              <LocaleLink href="/vip" className="py-1 font-semibold text-ink hover:text-accent">
                {messages.terminology.vipExperience}
              </LocaleLink>
            ) : (
              <>
                <LocaleLink href="/tours" className="py-1 hover:text-ink">
                  {td.breadcrumbTours}
                </LocaleLink>
                <span aria-hidden="true">/</span>
                <LocaleLink
                  href={`/experiences/${tour.category}`}
                  className="py-1 font-semibold text-ink hover:text-accent"
                >
                  {categoryName}
                </LocaleLink>
              </>
            )}
          </nav>

          <h1 className="type-display-page mt-2 text-[clamp(2rem,4.4vw,3.9rem)] leading-[1] md:mt-3">
            {tour.title}
          </h1>
          <p className="mt-3 max-w-[38rem] text-base leading-snug text-slate md:mt-4 md:text-xl">
            {tour.subtitle}
          </p>

          <dl
            data-testid="mobile-key-facts-strip"
            className="mt-6 grid grid-cols-2 border-y border-ink/15 sm:grid-cols-4 lg:max-xl:grid-cols-2"
          >
            {keyFacts.map(({ Icon, label, value, note }, i) => (
              <div
                key={label}
                className={cn(
                  "min-w-0 py-3.5 sm:py-4",
                  i % 2 ? "border-l border-ink/15 pl-4" : "pr-3",
                  i === 2 && "border-ink/15 sm:max-lg:border-l sm:max-lg:pl-4 xl:border-l xl:pl-4",
                  i < 2 && "border-ink/15 max-sm:border-b lg:max-xl:border-b",
                )}
              >
                <dt className="flex items-center gap-1.5 text-[13px] text-slate">
                  <Icon className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  {label}
                </dt>
                <dd className="mt-1 text-lg font-extrabold leading-tight tracking-[-0.03em] tabular-nums">
                  {value}
                  {note && (
                    <span className="block text-[13px] font-medium tracking-normal text-slate">
                      {note}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <DemoNote locale={locale} className="mt-3" />

          {tour.confirmationStatus === "sample-unconfirmed" && (
            <p
              data-testid="sample-unconfirmed-notice"
              className="mt-5 rounded-2xl bg-linen px-4 py-3 text-[15px] font-medium"
            >
              {copy.sample}
            </p>
          )}

          {!vipOnly && (
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <LocaleLink
              href={`/build-your-trip?${planQuery}`}
              data-testid="tour-add-to-plan"
              className={buttonVariants({ variant: "outline" })}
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
          )}

            <section
              aria-labelledby="compare-tour-options"
              data-testid={canCompare ? "tour-option-comparison" : "tour-package"}
              className="mt-6 md:mt-8"
            >
              <h2
                id="compare-tour-options"
                className="text-xl font-bold leading-tight"
              >
                {canCompare
                  ? copy.compareOptions
                  : tx(locale, "What this package includes", "Co zawiera ten pakiet")}
              </h2>
              <ul className={cn("mt-3 grid gap-2 sm:gap-3", activeOption.variants.length > 1 && "grid-cols-2")}>
                {activeOption.variants.map((variant) => {
                  const { basis, adultPrice, currency, quotePrice: variantQuote } = variant.priceRule;
                  const priced = basis === "per-person" && adultPrice != null && adultPrice > 0;
                  const vip = variant.tourType === "private";
                  const multiple = activeOption.variants.filter(
                    (option) => option.tourType === variant.tourType,
                  ).length > 1;
                  return (
                    <li
                      key={variant.id}
                      className={cn(
                        "flex min-w-0 flex-col rounded-[1.25rem] p-4 sm:p-5",
                        vip ? "on-dark bg-petrol text-ivory" : "bg-linen",
                      )}
                    >
                      <h3 className="text-sm font-bold leading-tight sm:text-base">
                        <span className="sm:hidden">
                          {vip ? "VIP" : "Standard"}
                        </span>
                        <span className="hidden sm:inline">
                          {getExperienceTierLabel(variant.tourType, locale)}
                        </span>
                      </h3>
                      {multiple && <p className="mt-1 text-sm">{variant.title}</p>}
                      <p
                        className={cn(
                          "mt-2 font-extrabold tabular-nums tracking-[-0.04em]",
                          priced
                            ? "text-[1.75rem] leading-none sm:text-[2.1rem]"
                            : "text-lg leading-tight",
                        )}
                      >
                        {priced ? formatPrice(adultPrice, currency, { locale }) : variantQuote ? formatPrice(variantQuote.amount, currency, { locale }) : messages.terminology.priceOnRequest}
                      </p>
                      {variantQuote && !priced && <p className="mt-1 text-[13px]">{quoteUnitLabel(variantQuote, locale)}</p>}
                      {priced && (
                        <p className={cn("mt-1 text-[13px] leading-snug", vip ? "text-ivory/80" : "text-slate")}>
                          {messages.terminology.perPerson}
                          <span className="block sm:inline"><span className="max-sm:hidden"> · </span>{messages.tourCard.childFrom}</span>
                        </p>
                      )}
                      <InclusionList
                        slug={tour.slug}
                        tier={tierOf(variant.tourType)}
                        locale={locale}
                        dark={vip}
                        className={cn(
                          "mt-3 border-t pt-3 max-sm:text-[13px]",
                          vip ? "border-ivory/20" : "border-ink/12",
                        )}
                      />
                      <p className={cn("mt-2.5 text-sm leading-snug", vip ? "text-ivory/90" : "text-slate")}>
                        {variant.description}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>

          <nav
            aria-label={copy.jump.label}
            data-testid="tour-jump-nav"
            className="mt-6 flex flex-wrap gap-2"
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
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-ink/15 px-4 text-sm font-bold transition-colors hover:border-ink/40 hover:bg-linen"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="mt-6 space-y-8 md:mt-9 md:space-y-11">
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
            <p className="mt-4 max-w-[38rem] leading-relaxed sm:text-lg">
              {tour.editorialDescription || tour.summary}
            </p>
            {tour.highlights.length > 0 && (
              <ul className="mt-4 max-w-[38rem] space-y-1.5 sm:space-y-2.5">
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

      {/* The day */}
      <section
        id="the-plan"
        data-testid="day-at-a-glance"
        aria-labelledby="day-title"
        className="scroll-mt-24 rounded-[1.75rem] bg-aqua p-5 sm:p-8"
      >
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
            <h2 id="day-title" className="text-2xl font-extrabold leading-tight tracking-[-0.035em] sm:text-[2rem]">
              {td.dayAtGlance}
            </h2>
            <div
              role="group"
              aria-label={td.departureCity}
              className="-ml-1 flex flex-wrap gap-x-5"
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
                      "min-h-11 cursor-pointer px-1 text-[15px] underline-offset-[7px]",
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
              "mt-4 grid gap-x-3 gap-y-5 sm:mt-6 sm:gap-y-8",
              multiDay && "md:grid-cols-2",
              dayBars.length > 2 && "xl:grid-cols-2",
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
                  {/* A phone lists the stops once, in "Stop by stop". */}
                  <ol className="mt-6 grid gap-x-5 gap-y-1 max-sm:hidden sm:grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))]">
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
          <p className="mt-4 border-t border-petrol/20 pt-3 text-sm leading-snug sm:mt-5 sm:pt-4 sm:leading-relaxed">{copy.dayBody}</p>
      </section>

          </div>
        </div>

        <div className="min-w-0">
          <StickyBookingModule
            tour={tour}
            activeCitySlug={activeOption.citySlug}
            onChangeCitySlug={handleCityChange}
            pickupLocationsByCity={pickupLocationsByCity}
            onVariantChange={setSelectedVariantOverride}
            vip={vipOnly}
          />
          <AssistLinks
            slug={tour.slug}
            title={tour.title}
            city={activeOption.citySlug}
          />
        </div>
      </div>

      {/* What is in the price, and the practical details */}
      <div className="page-shell mt-8 space-y-6 sm:space-y-10 md:mt-11">
          <section id="included" className="scroll-mt-24">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="type-display-section">
              <SplitTitle parts={copy.priceTitle} />
            </h2>
            <p data-testid="included-for-tier" className="font-semibold text-petrol">
              {getExperienceTierLabel(activeVariant.tourType, locale)}
            </p>
            </div>
            <div className="mt-5 grid gap-x-12 gap-y-6 sm:grid-cols-2">
              {[
                {
                  title: td.includedTitle,
                  items: lists.included,
                  Icon: Check,
                },
                { title: td.excludedTitle, items: lists.excluded, Icon: X },
              ].map(({ title, items, Icon }) => (
                <div key={title}>
                  <h3 className="border-t border-ink/15 pt-3 text-xl">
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
                        className="flex gap-3 border-b border-ink/10 py-2 text-[15px] leading-snug sm:text-base"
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
          </section>

          <QuickFacts
            tour={tour}
            activeOption={activeOption}
            activeVariant={activeVariant}
            pickupLocations={activeCityPickups}
          />
      </div>

      {/* Stops and map */}
      <section id="route" ref={routeRef} className="mt-8 scroll-mt-20 md:mt-12">
        <div className="page-shell">
          <h2 className="type-display-section">
            <SplitTitle
              parts={copy.routeTitle.map((part) =>
                fill(part, { city: activeOption.cityName }),
              )}
            />
          </h2>
          <p className="mt-2 max-w-[34rem] text-slate max-sm:hidden">
            {copy.routeBody}
          </p>
          <div className="mt-5 grid gap-x-12 gap-y-5 lg:grid-cols-[1fr_1.05fr]">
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
                heightClassName="h-[16rem] sm:h-[26rem] lg:h-[min(36rem,calc(100vh-14rem))]"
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
              attractions={attractions}
            />
          </div>
        </div>
      </section>

      {/* Season and pickup */}
      <div className="page-shell mt-8 grid gap-x-16 gap-y-8 md:mt-12 lg:grid-cols-2">
        <section
          id="when"
          data-testid="seasonal-weather-section"
          className="scroll-mt-24"
        >
          <h2 className="type-display-section">
            <SplitTitle parts={copy.whenTitle} />
          </h2>
          <div className="mt-5">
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
            {/* The general notice only when the excursion's own note does not
                already say the season still has to be confirmed. */}
            {!/confirm|potwierdz/i.test(tour.seasonalNote ?? "") && (
              <p className="text-[15px]">
                {getIllustrativeSeasonalNotice(locale)}
              </p>
            )}
          </div>
        </section>

        <section data-testid="pickup-meeting-section">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.pickupTitle} />
          </h2>
          <p className="mt-5 border-t border-ink/15 pt-3 text-xl font-bold">
            {copy.pickup}, {activeOption.cityName}
          </p>
          {hotelRanges.length > 0 && (
            <div data-testid="pickup-hotel-finder">
              <p className="mt-2 max-w-[36rem] text-slate">
                {tx(locale, "Your pickup time depends on your hotel. Find it below.", "Godzina odbioru zależy od hotelu. Sprawdź ją poniżej.")}
              </p>
              <PickupFinder key={activeOption.citySlug} tourSlug={tour.slug} city={activeOption.citySlug} />
            </div>
          )}
          {hotelRanges.length === 0 && activeCityPickups.length > 0 && (
            <ul className="mt-1">
              {activeCityPickups.map((loc) => (
                <li
                  key={loc.id}
                  className="grid gap-x-6 border-b border-ink/10 py-3 sm:grid-cols-[1fr_auto]"
                >
                  <span className="font-semibold">{loc.name}</span>
                  <span className="font-semibold tabular-nums">
                    {pickupWindowText(
                      loc.pickupWindow,
                      activeOption.schedule.departureTime,
                      locale,
                    )}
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
      <div className="page-shell mt-8 grid gap-x-16 gap-y-8 pb-8 md:mt-12 md:pb-12 lg:grid-cols-2">
        <section data-testid="practical-info-section">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.knowTitle} />
          </h2>
          <div className="mt-5 border-t border-ink/15">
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
          </div>
          <div data-testid="weather-cancellation-section">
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
          </div>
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
              className="mt-5"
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
        vip={vipOnly}
        city={activeOption.citySlug}
        date={/[?&]date=(\d{4}-\d{2}-\d{2})/.exec(search)?.[1]}
      />
    </div>
  );
}

/** Folded by default; the browser still finds text inside it when searching. */
function KnowRow({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="group border-b border-ink/15">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-bold leading-snug tracking-[-0.02em] transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          className="h-4 w-4 shrink-0 text-slate transition-transform duration-200 group-open:rotate-180 group-open:text-accent"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </summary>
      <div className="max-w-[40rem] pb-5 leading-relaxed text-slate">
        {children}
      </div>
    </details>
  );
}

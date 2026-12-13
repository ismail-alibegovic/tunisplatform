"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  CalendarRange,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CloudSun,
  Compass,
  Info,
  MapPin,
  Minus,
  PlusCircle,
  Route,
  ShieldAlert,
  Shirt,
  Sparkles,
  Sunrise,
  Sunset,
  Users,
} from "lucide-react";
import { InteractiveRouteMap } from "@/components/tour-detail/InteractiveRouteMap";
import {
  ItineraryTimeline,
  type CheckpointThumbnail,
} from "@/components/tour-detail/ItineraryTimeline";
import { MobileExpandableSection } from "@/components/tour-detail/MobileExpandableSection";
import { PhotoGallery } from "@/components/tour-detail/PhotoGallery";
import { QuickFacts } from "@/components/tour-detail/QuickFacts";
import { StickyBookingModule } from "@/components/tour-detail/StickyBookingModule";
import {
  formatActiveDuration,
  formatOperatingMonths,
  formatReturnTime,
  formatSeasonList,
  getCancellationSummary,
  getConfirmationBadgeMeta,
  getEffectiveSeasonsAndMonths,
  getIllustrativeSeasonalNotice,
  getWeatherDependencyMeta,
} from "@/components/tour-detail/tourDetailFormat";
import { TourCard } from "@/components/tours/TourCard";
import { Accordion } from "@/components/ui/Accordion";
import { Badge } from "@/components/ui/Badge";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SaveButton } from "@/components/ui/SaveButton";
import type { ActiveLocale } from "@/config/locales";
import { getCategoryMeta, getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getSeasonShortLabel } from "@/lib/availability";
import { formatPrice } from "@/lib/currency";
import type { FaqItem } from "@/lib/data";
import { formatDurationBadge, pluralizePl } from "@/lib/i18n/formatting";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type {
  DepartureCity,
  DepartureHubSlug,
  PickupLocation,
  PricingBasis,
  Season,
  Tour,
  TourVariant,
} from "@/types/domain";

export interface TourDetailClientProps {
  tour: Tour;
  relatedTours: Tour[];
  departureCities: DepartureCity[];
  pickupLocationsByCity: Record<string, PickupLocation[]>;
  faqs: FaqItem[];
  checkpointImagesById: Record<string, CheckpointThumbnail>;
}

const SHORT_BASIS_LABELS: Record<ActiveLocale, Record<PricingBasis, string>> = {
  en: {
    "per-person": "/ person",
    "per-vehicle": "/ vehicle",
    "per-group": "/ group",
    "on-request": "on request",
  },
  pl: {
    "per-person": "/ os.",
    "per-vehicle": "/ pojazd",
    "per-group": "/ grupa",
    "on-request": "na zapytanie",
  },
};

const DISPLAY_SEASONS: readonly Season[] = [
  "spring",
  "summer",
  "autumn",
  "winter",
];

function formatPickupZonesShort(count: number, locale: ActiveLocale): string {
  if (locale === "pl") {
    return `${count} ${pluralizePl(count, "strefa", "strefy", "stref")}`;
  }
  return `${count} zone${count > 1 ? "s" : ""}`;
}

export function TourDetailClient({
  tour,
  relatedTours,
  departureCities,
  pickupLocationsByCity,
  faqs,
  checkpointImagesById,
}: TourDetailClientProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const td = messages.tourDetail;

  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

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
  const [aboutExpandedMobile, setAboutExpandedMobile] = useState(false);
  const [selectedVariantOverride, setSelectedVariantOverride] =
    useState<TourVariant | null>(null);

  const activeCitySlug: DepartureHubSlug = useMemo(() => {
    if (manualCitySlug) return manualCitySlug;
    if (
      isHydrated &&
      availableOptions.some((opt) => opt.citySlug === preferredDepartureCity)
    ) {
      return preferredDepartureCity;
    }
    return defaultCitySlug;
  }, [
    manualCitySlug,
    isHydrated,
    preferredDepartureCity,
    availableOptions,
    defaultCitySlug,
  ]);

  const preferredCityUnsupported =
    isHydrated &&
    manualCitySlug === null &&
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
    return activeOption.variants[0];
  }, [selectedVariantOverride, activeOption.variants]);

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

  const startingPrice = useMemo(
    () => getStartingPriceForTour(tour, activeOption.citySlug, locale),
    [tour, activeOption.citySlug, locale],
  );

  // Bidirectional checkpoint sync between ItineraryTimeline and InteractiveRouteMap
  const sortedCheckpoints = useMemo(
    () => [...tour.checkpoints].sort((a, b) => a.order - b.order),
    [tour.checkpoints],
  );
  const [activeCheckpointId, setActiveCheckpointId] = useState<string | null>(
    () => sortedCheckpoints[0]?.id ?? null,
  );
  const [selectionSource, setSelectionSource] = useState<
    "map" | "timeline" | null
  >(null);
  const [focusRequestTick, setFocusRequestTick] = useState(0);
  const [activeDay, setActiveDay] = useState<1 | 2 | "all">(1);
  const [expandedCheckpointIds, setExpandedCheckpointIds] = useState<string[]>(
    () =>
      sortedCheckpoints[1]?.id
        ? [sortedCheckpoints[1].id]
        : sortedCheckpoints[0]?.id
          ? [sortedCheckpoints[0].id]
          : [],
  );

  const mapSectionRef = useRef<HTMLDivElement>(null);

  const handleSelectFromMap = (checkpointId: string) => {
    setActiveCheckpointId(checkpointId);
    setSelectionSource("map");
    const matched = sortedCheckpoints.find((cp) => cp.id === checkpointId);
    if (matched && tour.durationDays >= 2 && activeDay !== "all") {
      setActiveDay(matched.day === 2 ? 2 : 1);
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
      behavior: "smooth",
      block: "nearest",
    });
  };

  const categoryMeta = getCategoryMeta(tour.category, locale);
  const categoryName = categoryMeta?.name ?? tour.category;
  const preferredCityName =
    getDepartureHubMeta(preferredDepartureCity, locale)?.name ??
    preferredDepartureCity;
  const durationText = formatActiveDuration(tour, activeOption, locale);
  const durationBandBadge = formatDurationBadge(
    {
      durationHours: activeOption.schedule.durationHours,
      durationDays: activeOption.schedule.durationDays,
    },
    locale,
  );
  const returnTimeDisplay = formatReturnTime(
    activeOption.schedule.returnTime,
    locale,
  );

  const { availableSeasons, operatingMonths, isYearRound } =
    getEffectiveSeasonsAndMonths(tour, activeOption);
  const operatingMonthsLabel = formatOperatingMonths(operatingMonths, locale);
  const availableSeasonsLabel = isYearRound
    ? isPl
      ? `Wszystkie 4 pory roku${operatingMonthsLabel ? ` (${operatingMonthsLabel})` : ""}`
      : `All 4 seasons${operatingMonthsLabel ? ` (${operatingMonthsLabel})` : ""}`
    : `${formatSeasonList(availableSeasons, { locale })}${operatingMonthsLabel ? ` (${operatingMonthsLabel})` : ""}`;
  const recommendedSeasonsLabel = formatSeasonList(tour.recommendedSeasons, {
    locale,
  });
  const weatherMeta = getWeatherDependencyMeta(
    tour.weatherDependency.level,
    locale,
  );
  const statusMeta = getConfirmationBadgeMeta(tour.confirmationStatus, locale);
  const cancellationSummary = getCancellationSummary(tour, locale);
  const isSampleUnconfirmed = tour.confirmationStatus === "sample-unconfirmed";

  const isStartingPriceOnRequest =
    startingPrice.isOnRequest ||
    startingPrice.amount === null ||
    startingPrice.amount <= 0;

  const mobileSeasonSummary = isYearRound
    ? isPl
      ? "Cały rok"
      : "Year-round"
    : operatingMonthsLabel ?? formatSeasonList(availableSeasons, { locale });

  const pickupStripSummary =
    activeCityPickups.length > 0
      ? isPl
        ? `Odbiór z hotelu (${formatPickupZonesShort(activeCityPickups.length, "pl")})`
        : `Hotel pickup (${formatPickupZonesShort(activeCityPickups.length, "en")})`
      : isPl
        ? `Odbiór z hotelu w: ${activeOption.cityName}`
        : `Hotel pickup in ${activeOption.cityName}`;

  const pickupWindowDisplay = activeOption.schedule.pickupWindowStart
    ? `${activeOption.schedule.pickupWindowStart}–${activeOption.schedule.pickupWindowEnd ?? activeOption.schedule.departureTime}`
    : `~${activeOption.schedule.departureTime}`;

  const activityStops = useMemo(() => {
    const primaryStops = sortedCheckpoints.filter(
      (cp) => cp.type === "attraction" || cp.type === "overnight",
    );
    const source = primaryStops.length > 0 ? primaryStops : sortedCheckpoints;
    return Array.from(new Set(source.map((cp) => cp.locationName))).slice(0, 4);
  }, [sortedCheckpoints]);

  // Visual Experience Highlights paired with checkpoint photos & concise descriptions
  const photoPairedHighlights = useMemo(() => {
    const candidates = sortedCheckpoints.filter(
      (cp) =>
        (cp.type === "attraction" || cp.type === "overnight") &&
        cp.imageId &&
        checkpointImagesById[cp.imageId],
    );
    const fallback =
      candidates.length > 0
        ? candidates
        : sortedCheckpoints.filter(
            (cp) => cp.imageId && checkpointImagesById[cp.imageId],
          );
    return fallback.slice(0, 4).map((cp) => ({
      id: cp.id,
      order: cp.order,
      title: cp.title,
      locationName: cp.locationName,
      summary: cp.summary,
      illustrativeTime: cp.illustrativeTime,
      image: checkpointImagesById[cp.imageId!],
    }));
  }, [sortedCheckpoints, checkpointImagesById]);

  const faqItems = useMemo(
    () =>
      faqs.map((item, idx) => ({
        id: `faq-${idx}`,
        title: item.question,
        meta: String(idx + 1).padStart(2, "0"),
        content: (
          <p className="text-[15px] sm:text-sm text-ink/85 leading-[1.68] max-w-[65ch]">
            {item.answer}
          </p>
        ),
      })),
    [faqs],
  );

  const difficultyDescription: Record<Tour["difficulty"], string> = isPl
    ? {
        easy: "Spokojne tempo odpowiednie dla większości podróżnych, rodzin oraz osób preferujących komfortowe zwiedzanie.",
        moderate:
          "Umiarkowany wysiłek podczas spacerów po terenach archeologicznych, kamiennych schodach lub przy wchodzeniu na pokład.",
        active:
          "Aktywna wycieczka w plenerze obejmująca nierówne szlaki pustynne lub górskie albo dłuższą aktywność fizyczną.",
      }
    : {
        easy: "Easy pace suitable for most travellers, families, and relaxed cultural sightseeing.",
        moderate:
          "Moderate walking across archaeological terrain, stone steps, or coastal boarding decks.",
        active:
          "Active outdoor excursion involving uneven desert/mountain trails or extended physical activity.",
      };

  const agePolicySummary = useMemo(() => {
    const { freeUnderAge, childMaxAge } = activeVariant.priceRule;
    if (isPl) {
      const freePart =
        freeUnderAge !== undefined
          ? `Dzieci poniżej ${freeUnderAge} lat podróżują bezpłatnie (bez osobnego miejsca przy pełnym obłożeniu). `
          : "";
      const childPart = `Taryfa dziecięca obejmuje wiek 0–${childMaxAge} lat; od ${childMaxAge + 1} lat obowiązuje taryfa dla dorosłych. `;
      const suitabilityPart = tour.familyFriendly
        ? "Program przyjazny rodzinom z dziećmi."
        : "Wycieczka zalecana dla dorosłych oraz starszej młodzieży ze względu na czas trwania lub charakter trasy.";
      return `${freePart}${childPart}${suitabilityPart}`;
    }

    const freePart =
      freeUnderAge !== undefined
        ? `Children under ${freeUnderAge} join free of charge. `
        : "";
    const childPart = `Child pricing applies to ages 0–${childMaxAge}; travellers aged ${childMaxAge + 1}+ use the adult tier. `;
    const suitabilityPart = tour.familyFriendly
      ? "Family-friendly pacing and stops."
      : "Recommended for adults and confident older youths due to route pace or terrain.";
    return `${freePart}${childPart}${suitabilityPart}`;
  }, [activeVariant.priceRule, tour.familyFriendly, isPl]);

  const shortBasis = SHORT_BASIS_LABELS[locale];

  return (
    <div className="bg-ivory has-mobile-bar pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] lg:pb-16">
      {/* Top Editorial Header & Panoramic Gallery */}
      <div className="border-b border-sand bg-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12 pt-0 md:pt-8 pb-8 md:pb-12 flex flex-col">
          {/* Breadcrumb: below gallery on mobile, top on desktop */}
          <nav
            aria-label={isPl ? "Ścieżka nawigacji" : "Breadcrumb"}
            className="order-2 md:order-1 mt-3.5 md:mt-0 flex flex-wrap items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
          >
            <LocaleLink
              href="/"
              className="hover:text-terracotta transition-colors"
            >
              {isPl ? "Strona główna" : "Home"}
            </LocaleLink>
            <ChevronRight className="h-3 w-3 text-sand" strokeWidth={1.75} />
            <LocaleLink
              href="/experiences"
              className="hover:text-terracotta transition-colors"
            >
              {messages.nav.experiences}
            </LocaleLink>
            <ChevronRight className="h-3 w-3 text-sand" strokeWidth={1.75} />
            <LocaleLink
              href={`/experiences/${tour.category}`}
              className="hover:text-terracotta transition-colors"
            >
              {categoryName}
            </LocaleLink>
            <ChevronRight
              className="hidden md:inline h-3 w-3 text-sand"
              strokeWidth={1.75}
            />
            <span className="hidden md:inline text-ink line-clamp-1">
              {tour.title}
            </span>
          </nav>

          {/* Title, Editorial Metadata & Starting Price */}
          <div className="order-3 md:order-2 mt-4 md:mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terracotta">{categoryName}</Badge>
                <Badge tone="linen" className="font-mono">
                  <Clock className="h-3 w-3 text-petrol" strokeWidth={1.75} />
                  <span>{durationText}</span>
                </Badge>
                <Badge tone="aqua" className="font-mono">
                  <CalendarRange className="h-3 w-3 text-petrol" strokeWidth={1.75} />
                  <span>{mobileSeasonSummary}</span>
                </Badge>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em]",
                    statusMeta.toneClass,
                  )}
                  title={statusMeta.label}
                >
                  <Info className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                  <span>{statusMeta.shortLabel}</span>
                </span>
              </div>

              <h1 className="mt-3 md:mt-4 font-serif text-[2.15rem] sm:text-5xl lg:text-[3.25rem] font-normal leading-[1.06] tracking-[-0.025em] text-ink">
                {tour.title}
              </h1>

              <p className="mt-3 md:mt-3.5 text-[15px] sm:text-lg text-ink/80 leading-[1.65] max-w-[62ch]">
                {tour.subtitle}
              </p>

              {isSampleUnconfirmed && (
                <p
                  data-testid="sample-unconfirmed-notice"
                  className="mt-3.5 inline-flex items-start gap-2 rounded-[2px] border-l-2 border-petrol bg-limestone/80 px-3.5 py-2.5 text-xs text-ink/90 leading-relaxed"
                >
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-petrol"
                    strokeWidth={1.75}
                  />
                  <span>
                    {isPl
                      ? "Przykładowy program — orientacyjne godziny, świadczenia oraz ostateczna cena wymagają bezpośredniego potwierdzenia przez lokalnego organizatora w Tunezji."
                      : "Sample itinerary — operating schedule, inclusions, and final pricing are unconfirmed and will be confirmed directly by our local Tunisia operator upon request."}
                  </span>
                </p>
              )}
            </div>

            {/* Desktop Starting Price + Save */}
            <div className="flex flex-wrap items-center lg:flex-col lg:items-end gap-3 shrink-0">
              <div className="hidden lg:block text-right">
                <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
                  {isPl ? "Cena orientacyjna od" : "Starting from"}
                </span>
                {isStartingPriceOnRequest ? (
                  <p className="mt-0.5 font-serif text-2xl font-normal text-ink">
                    {messages.terminology.priceOnRequest}
                  </p>
                ) : (
                  <p className="mt-0.5 font-serif text-3xl font-normal text-ink leading-none">
                    {formatPrice(startingPrice.amount, startingPrice.currency, {
                      locale,
                    })}{" "}
                    <span className="font-sans text-xs text-slate">
                      {shortBasis[startingPrice.basis]}
                    </span>
                  </p>
                )}
              </div>

              <SaveButton
                slug={tour.slug}
                itemType="tour"
                itemTitle={tour.title}
                showLabel
                variant="outline"
              />
            </div>
          </div>

          {/* Mobile-only Key Facts Priority Strip (<1024px) */}
          <div
            data-testid="mobile-key-facts-strip"
            className="order-4 lg:hidden mt-5 grid grid-cols-2 gap-3 border-y border-sand py-3.5"
          >
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate">
                {isPl ? "Cena od" : "From Price"}
              </div>
              <div className="mt-0.5 font-serif text-xl font-normal text-ink leading-tight">
                {isStartingPriceOnRequest ? (
                  messages.terminology.priceOnRequest
                ) : (
                  <>
                    {formatPrice(startingPrice.amount, startingPrice.currency, {
                      locale,
                    })}{" "}
                    <span className="font-sans text-xs font-normal text-slate">
                      {shortBasis[startingPrice.basis]}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <div className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate">
                {td.duration}
              </div>
              <div className="mt-0.5 font-mono text-[13px] font-medium text-ink leading-snug">
                {durationText}
              </div>
            </div>

            <div className="min-w-0 border-t border-sand/70 pt-2.5">
              <div className="flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate">
                <MapPin className="h-3 w-3 text-petrol shrink-0" strokeWidth={1.75} />
                <span className="truncate">{td.departureCity}</span>
              </div>
              <div className="mt-0.5 text-[13px] font-medium text-ink leading-snug break-words">
                {isPl ? `Z: ${activeOption.cityName}` : `From ${activeOption.cityName}`}{" "}
                · {pickupStripSummary}
              </div>
            </div>

            <div className="min-w-0 border-t border-sand/70 pt-2.5">
              <div className="flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate">
                <CalendarRange className="h-3 w-3 text-olive shrink-0" strokeWidth={1.75} />
                <span className="truncate">{td.seasonAvailability}</span>
              </div>
              <div className="mt-0.5 text-[13px] font-medium text-ink leading-snug break-words">
                {mobileSeasonSummary}
              </div>
            </div>
          </div>

          {/* Synchronized Departure City Switcher Bar */}
          <div className="order-5 md:order-3 mt-4 md:mt-6 flex flex-col gap-2.5 border-y border-sand bg-limestone/45 px-3.5 py-3 sm:px-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-petrol mr-1">
                <MapPin className="h-3.5 w-3.5 text-petrol" strokeWidth={1.75} />
                <span>{td.departureCity}:</span>
              </span>
              {availableOptions.map((opt) => {
                const isSelected = opt.citySlug === activeOption.citySlug;
                return (
                  <button
                    key={opt.citySlug}
                    type="button"
                    data-testid={`hero-city-pill-${opt.citySlug}`}
                    aria-pressed={isSelected}
                    onClick={() => handleCityChange(opt.citySlug)}
                    className={cn(
                      "inline-flex min-h-[44px] sm:min-h-0 items-center rounded-[2px] border px-3.5 py-2 sm:px-3 sm:py-1 text-xs font-semibold transition-colors cursor-pointer",
                      isSelected
                        ? "border-petrol bg-petrol text-ivory"
                        : "border-sand bg-ivory text-ink hover:border-petrol/40",
                    )}
                  >
                    {opt.cityName}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate">
              {preferredCityUnsupported
                ? isPl
                  ? `Trasa nie kursuje z miasta ${preferredCityName} · Wyświetlono wyjazd z: ${activeOption.cityName}`
                  : `${preferredCityName} is not a departure city for this route · Showing From ${activeOption.cityName}`
                : isPl
                  ? `Orientacyjny harmonogram i ceny dla wyjazdu z: ${activeOption.cityName}`
                  : `Showing illustrative schedule & pricing from ${activeOption.cityName}`}
            </p>
          </div>

          {/* Photo Gallery: Full-bleed swipeable carousel first on mobile, Asymmetric Collage on md+ */}
          <div className="order-1 md:order-4 mt-0 md:mt-7">
            <PhotoGallery images={tour.images} tourTitle={tour.title} />
          </div>
        </div>
      </div>

      {/* Main Content + Sticky Booking Sidebar */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12 pt-8 md:pt-12">
        <div className="grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-12 items-start">
          {/* Left Editorial & Interactive Column */}
          <div className="lg:col-span-8 space-y-10 md:space-y-14 min-w-0">
            {/* Deep Petrol Accent Ribbon: Your day at a glance / Plan wycieczki w skrócie */}
            <section
              aria-label={td.dayAtGlance}
              data-testid="day-at-a-glance"
              className="rounded-[2px] bg-petrol text-ivory p-5 sm:p-7 border-t-2 border-t-terracotta"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-aqua/20 pb-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-aqua">
                    {isPl
                      ? `Praktyczny rytm dnia · Z: ${activeOption.cityName}`
                      : `Hotel-Friendly Schedule · From ${activeOption.cityName}`}
                  </p>
                  <h2 className="mt-1 font-serif text-[1.75rem] sm:text-[2.1rem] font-normal text-ivory leading-tight">
                    {td.dayAtGlance}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-aqua/30 bg-petrol-deep px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-aqua shrink-0">
                  <Clock className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                  <span>{durationBandBadge}</span>
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:divide-x sm:divide-aqua/20">
                <div className="min-w-0 sm:pr-4">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-aqua">
                    <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span>{td.departureCity}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-ivory break-words">
                    {activeOption.cityName}
                  </p>
                  <p className="mt-0.5 text-xs text-ivory/75 leading-snug">
                    {pickupStripSummary}
                  </p>
                </div>

                <div className="min-w-0 border-t border-aqua/15 pt-3 sm:border-t-0 sm:pt-0 sm:px-4">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-aqua">
                    <Sunrise className="h-3.5 w-3.5 text-terracotta shrink-0" strokeWidth={1.75} />
                    <span>
                      {isPl ? "Okno odbioru / wyjazd" : "Illustrative Pickup"}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-ivory break-words">
                    {pickupWindowDisplay}
                  </p>
                  <p className="mt-0.5 text-xs text-ivory/75 leading-snug">
                    {isPl
                      ? `Wyjazd ok. ${activeOption.schedule.departureTime} (orientacyjnie)`
                      : `Departs ~${activeOption.schedule.departureTime} (illustrative)`}
                  </p>
                </div>

                <div className="min-w-0 border-t border-aqua/15 pt-3 sm:border-t-0 sm:pt-0 sm:px-4">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-aqua">
                    <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span>{td.duration}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-ivory break-words">
                    {durationBandBadge}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-ivory/75 leading-snug">
                    {durationText}
                  </p>
                </div>

                <div className="min-w-0 border-t border-aqua/15 pt-3 sm:border-t-0 sm:pt-0 sm:pl-4">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-aqua">
                    <Sunset className="h-3.5 w-3.5 text-terracotta shrink-0" strokeWidth={1.75} />
                    <span>
                      {isPl ? "Szacowany powrót" : "Estimated Return"}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-ivory break-words">
                    ~{returnTimeDisplay}
                  </p>
                  <p className="mt-0.5 text-xs text-ivory/75 leading-snug">
                    {isSampleUnconfirmed
                      ? isPl
                        ? "Orientacyjnie · do potwierdzenia"
                        : "Illustrative · unconfirmed"
                      : isPl
                        ? "Czas orientacyjny powrotu"
                        : "Illustrative return window"}
                  </p>
                </div>
              </div>

              {activityStops.length > 0 && (
                <div className="mt-5 border-t border-aqua/20 pt-4">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-aqua">
                    <Route className="h-3.5 w-3.5 text-terracotta shrink-0" strokeWidth={1.75} />
                    <span>
                      {isPl
                        ? "Najważniejsze punkty trasy"
                        : "Key Itinerary Highlights"}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {activityStops.map((stop, idx) => (
                      <span
                        key={stop}
                        className="inline-flex items-center gap-1.5 rounded-[2px] border border-aqua/25 bg-petrol-deep/75 px-2.5 py-1 text-xs font-medium text-ivory"
                      >
                        <span className="font-mono text-[10px] font-semibold text-terracotta">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span>{stop}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-4 flex items-start gap-2 text-xs text-ivory/75 leading-relaxed">
                <Info
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aqua"
                  strokeWidth={1.75}
                />
                <span>
                  {isPl
                    ? "Podane godziny odbioru i powrotu mają charakter orientacyjny, aby ułatwić zaplanowanie dnia wokół hotelowych posiłków i odpoczynku. Dokładną godzinę zbiórki potwierdza lokalny organizator."
                    : "Pickup and return windows are illustrative estimates to help you plan around hotel meals and relaxation time. Exact lobby pickup times are confirmed by our local operator."}
                </span>
              </p>
            </section>

            {/* Quick Facts Architectural Grid */}
            <QuickFacts
              tour={tour}
              activeOption={activeOption}
              activeVariant={activeVariant}
              pickupLocations={activeCityPickups}
            />

            {/* Editorial Overview & Photo-Paired Experience Highlights */}
            <section
              aria-label={isPl ? "Opis wycieczki" : "About this excursion"}
              className="space-y-8"
            >
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
                  {isPl ? "Opis" : "Overview"} · {tour.destinationRegion}
                </p>
                <h2 className="mt-1 font-serif text-[1.75rem] sm:text-[2.1rem] font-normal text-ink leading-tight">
                  {td.overviewTitle}
                </h2>
                <p
                  className={cn(
                    "mt-3.5 text-[15px] sm:text-base text-ink/90 leading-[1.75] max-w-[65ch] whitespace-pre-line",
                    !aboutExpandedMobile && "line-clamp-4 md:line-clamp-none",
                  )}
                >
                  {tour.editorialDescription}
                </p>
                {tour.editorialDescription.length > 220 && (
                  <button
                    type="button"
                    aria-expanded={aboutExpandedMobile}
                    onClick={() => setAboutExpandedMobile((prev) => !prev)}
                    className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-petrol hover:text-terracotta md:hidden cursor-pointer"
                  >
                    <span>
                      {aboutExpandedMobile
                        ? isPl
                          ? "Zwiń opis"
                          : "Show less"
                        : isPl
                          ? "Czytaj pełny opis"
                          : "Read full overview"}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform",
                        aboutExpandedMobile && "rotate-180",
                      )}
                      strokeWidth={1.75}
                    />
                  </button>
                )}
              </div>

              {/* Experience Highlights: Visual Attraction Pairings + Complete Checklist */}
              <div className="border-t border-sand pt-7 space-y-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
                      {isPl ? "Wybrane przystanki" : "Experience Highlights"}
                    </p>
                    <h3 className="mt-1 flex items-center gap-2 font-serif text-[1.55rem] sm:text-[1.8rem] font-normal text-ink leading-tight">
                      <Sparkles
                        className="h-4 w-4 text-terracotta shrink-0"
                        strokeWidth={1.75}
                      />
                      <span>{td.highlightsTitle}</span>
                    </h3>
                  </div>
                </div>

                {photoPairedHighlights.length > 0 && (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {photoPairedHighlights.map((stop) => (
                      <article
                        key={stop.id}
                        className="group border-b border-sand pb-4 flex flex-col gap-3"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-limestone">
                          <Image
                            src={stop.image.src}
                            alt={stop.image.alt}
                            fill
                            loading="lazy"
                            sizes="(max-width: 640px) 100vw, 360px"
                            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-petrol">
                            <span>
                              {String(stop.order).padStart(2, "0")} ·{" "}
                              {stop.locationName}
                            </span>
                            <span className="text-slate">
                              {stop.illustrativeTime}
                            </span>
                          </div>
                          <h4 className="mt-1 font-serif text-xl font-normal text-ink leading-snug">
                            {stop.title}
                          </h4>
                          <p className="mt-1 text-sm text-ink/80 leading-relaxed line-clamp-3">
                            {stop.summary}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                <ul className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 pt-1">
                  {tour.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[15px] sm:text-sm text-ink/90 leading-[1.6]"
                    >
                      <Check
                        className="mt-1 h-4 w-4 shrink-0 text-olive"
                        strokeWidth={2}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Seasonal Information & Weather Dependency */}
            <section
              aria-label={
                isPl
                  ? "Dostępność sezonowa i warunki pogodowe"
                  : "Seasonal availability and weather conditions"
              }
              data-testid="seasonal-weather-section"
              className="border-y border-sand bg-limestone/45 px-4 py-6 sm:px-6 sm:py-8 space-y-5"
            >
              <div className="border-b border-sand pb-3.5">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
                  {isPl ? "Sezonowość i pogoda" : "Seasonality & Conditions"}
                </p>
                <h2 className="mt-1 font-serif text-[1.65rem] sm:text-[1.95rem] font-normal text-ink leading-tight">
                  {isPl
                    ? "Kiedy jechać i warunki pogodowe"
                    : "When to Go & Weather Dependency"}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:divide-x md:divide-sand">
                {/* Seasons breakdown: Available vs Recommended */}
                <div className="space-y-3.5 md:pr-6">
                  <div className="flex items-center gap-2">
                    <CalendarRange
                      className="h-4 w-4 text-petrol shrink-0"
                      strokeWidth={1.75}
                    />
                    <h3 className="font-serif text-lg font-normal text-ink">
                      {isPl ? "Dostępność sezonowa" : "Seasonal Availability"}
                    </h3>
                  </div>

                  {/* 4-season visual chips */}
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {DISPLAY_SEASONS.map((season) => {
                      const isAvailable = availableSeasons.includes(season);
                      const isRecommended =
                        tour.recommendedSeasons.includes(season);
                      return (
                        <div
                          key={season}
                          className={cn(
                            "rounded-[2px] border px-2 py-2 text-center",
                            !isAvailable
                              ? "border-sand/70 bg-ivory/40 text-slate/65"
                              : isRecommended
                                ? "border-petrol bg-petrol text-ivory"
                                : "border-sand bg-ivory text-ink",
                          )}
                        >
                          <div className="text-xs font-semibold">
                            {getSeasonShortLabel(season, locale)}
                          </div>
                          <div
                            className={cn(
                              "mt-0.5 font-mono text-[10px] leading-tight",
                              isAvailable && isRecommended ? "text-aqua" : "",
                            )}
                          >
                            {!isAvailable
                              ? isPl
                                ? "Nie kursuje"
                                : "Closed"
                              : isRecommended
                                ? isPl
                                  ? "Polecane"
                                  : "Best"
                                : isPl
                                  ? "Dostępne"
                                  : "Open"}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <dl className="space-y-2 text-xs">
                    <div className="flex flex-wrap justify-between gap-1 border-t border-sand/70 pt-2.5">
                      <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                        {isPl ? "Dostępne sezony" : "Available seasons"}
                      </dt>
                      <dd className="font-medium text-ink text-right">
                        {availableSeasonsLabel}
                      </dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-1 border-t border-sand/70 pt-2">
                      <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                        {isPl ? "Polecane pory roku" : "Recommended seasons"}
                      </dt>
                      <dd className="font-medium text-olive text-right">
                        {recommendedSeasonsLabel}
                      </dd>
                    </div>
                  </dl>

                  {tour.seasonalNote && (
                    <p className="text-xs text-ink/85 leading-relaxed">
                      {tour.seasonalNote}
                    </p>
                  )}

                  <p className="text-[11px] text-slate leading-snug border-t border-sand/70 pt-2">
                    {getIllustrativeSeasonalNotice(locale)}
                  </p>
                </div>

                {/* Weather dependency */}
                <div className="space-y-3.5 flex flex-col justify-between md:pl-6 border-t border-sand pt-5 md:border-t-0 md:pt-0">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CloudSun
                          className="h-4 w-4 text-terracotta shrink-0"
                          strokeWidth={1.75}
                        />
                        <h3 className="font-serif text-lg font-normal text-ink">
                          {td.weatherDependency}
                        </h3>
                      </div>
                      <span
                        data-testid="weather-dependency-level"
                        className={cn(
                          "inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em]",
                          weatherMeta.toneClass,
                        )}
                      >
                        {weatherMeta.label}
                      </span>
                    </div>

                    <p
                      data-testid="weather-dependency-note"
                      className="text-[14px] sm:text-sm text-ink/85 leading-[1.65]"
                    >
                      {tour.weatherDependency.note}
                    </p>
                  </div>

                  {activeOption.availability.availabilityNote && (
                    <p className="text-xs text-slate leading-relaxed border-t border-sand/70 pt-2.5">
                      {activeOption.availability.availabilityNote}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Interactive Route Map */}
            <div ref={mapSectionRef}>
              <InteractiveRouteMap
                tourTitle={tour.title}
                departureCity={activeCityObj}
                checkpoints={tour.checkpoints}
                activeCheckpointId={activeCheckpointId}
                focusRequestTick={focusRequestTick}
                onSelectCheckpoint={handleSelectFromMap}
              />
            </div>

            {/* Interactive Itinerary Timeline */}
            <ItineraryTimeline
              checkpoints={tour.checkpoints}
              durationDays={tour.durationDays}
              activeCheckpointId={activeCheckpointId}
              selectionSource={selectionSource}
              activeDay={activeDay}
              onChangeActiveDay={setActiveDay}
              expandedIds={expandedCheckpointIds}
              onToggleExpanded={handleToggleCheckpointExpanded}
              onSelectCheckpoint={handleSelectFromTimeline}
              onFocusOnMap={handleFocusOnMap}
              checkpointImagesById={checkpointImagesById}
            />

            {/* Included vs Excluded Services (Hairline Split) + Optional Extras */}
            <MobileExpandableSection
              eyebrow={isPl ? "Zakres świadczeń" : "Service Breakdown"}
              title={
                isPl
                  ? "Co zawiera i czego nie obejmuje cena"
                  : "What Is Included & Excluded"
              }
              summary={
                isPl
                  ? `${tour.included.length} w cenie · ${tour.excluded.length} poza ceną${tour.optionalExtras.length > 0 ? ` · ${tour.optionalExtras.length} dodatków` : ""}`
                  : `${tour.included.length} included · ${tour.excluded.length} not included${tour.optionalExtras.length > 0 ? ` · ${tour.optionalExtras.length} optional extras` : ""}`
              }
              ariaLabel={
                isPl
                  ? "Świadczenia w cenie i poza ceną"
                  : "Included and excluded services"
              }
              defaultOpenMobile
            >
              {isSampleUnconfirmed && (
                <p className="rounded-[2px] border-l-2 border-petrol bg-limestone/80 px-3.5 py-2.5 text-xs text-ink/90 leading-relaxed">
                  {isPl
                    ? "Przykładowe świadczenia — poniższa lista ma charakter poglądowy i jest potwierdzana przez organizatora przy zapytaniu o wycenę."
                    : "Sample inclusions — the items below are indicative proposals and will be confirmed by the operator when you request a quote."}
                </p>
              )}

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:divide-x md:divide-sand border-b border-sand pb-6">
                <div className="md:pr-6">
                  <div className="flex items-center gap-2 pb-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-olive/15 text-olive">
                      <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                    </span>
                    <h3 className="font-serif text-xl font-normal text-ink">
                      {isSampleUnconfirmed
                        ? isPl
                          ? "Proponowane świadczenia (przykład)"
                          : "Proposed Inclusions (Sample)"
                        : td.includedTitle}
                    </h3>
                  </div>
                  <ul className="space-y-2.5">
                    {tour.included.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-[15px] sm:text-sm text-ink/90 leading-[1.6]"
                      >
                        <Check
                          className="mt-1 h-4 w-4 shrink-0 text-olive"
                          strokeWidth={2}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="md:pl-6 border-t border-sand pt-5 md:border-t-0 md:pt-0">
                  <div className="flex items-center gap-2 pb-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-terracotta/12 text-terracotta">
                      <Minus className="h-3.5 w-3.5" strokeWidth={2.25} />
                    </span>
                    <h3 className="font-serif text-xl font-normal text-ink">
                      {td.excludedTitle}
                    </h3>
                  </div>
                  <ul className="space-y-2.5">
                    {tour.excluded.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-[15px] sm:text-sm text-slate leading-[1.6]"
                      >
                        <Minus
                          className="mt-1 h-4 w-4 shrink-0 text-terracotta"
                          strokeWidth={2}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {tour.optionalExtras.length > 0 && (
                <div className="pt-2 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-serif text-xl font-normal text-ink">
                      <PlusCircle
                        className="h-4 w-4 text-petrol shrink-0"
                        strokeWidth={1.75}
                      />
                      <span>{td.optionalExtrasTitle}</span>
                    </h3>
                    <span className="font-mono text-[11px] text-slate">
                      {isPl
                        ? "Do wyboru w panelu rezerwacji"
                        : "Selectable in the booking panel"}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {tour.optionalExtras.map((extra) => (
                      <div
                        key={extra.id}
                        className="rounded-[2px] border border-sand bg-limestone/45 p-3.5"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-ink">
                            {extra.title}
                          </span>
                          <span className="font-mono text-xs font-semibold text-petrol shrink-0">
                            +{formatPrice(extra.price, extra.currency, { locale })}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate leading-snug">
                          {extra.description}
                        </p>
                        <span className="mt-1.5 inline-block font-mono text-[10px] uppercase tracking-[0.06em] text-slate">
                          {extra.pricingBasis === "per-person"
                            ? messages.terminology.perPerson
                            : isPl
                              ? "za rezerwację"
                              : "Per booking"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </MobileExpandableSection>

            {/* Pickup, Departure City & Route Stops Information (Dynamic per city) */}
            <section
              aria-label={
                isPl
                  ? "Odbiór z hotelu i miejsce spotkania"
                  : "Pickup and meeting information"
              }
              data-testid="pickup-meeting-section"
              className="border-t border-sand pt-7 space-y-5"
            >
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-sand pb-3.5">
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
                    {isPl
                      ? `Wyjazd i odbiór · Z: ${activeOption.cityName}`
                      : `Departure & Pickup · From ${activeOption.cityName}`}
                  </p>
                  <h2 className="mt-1 font-serif text-[1.65rem] sm:text-[1.95rem] font-normal text-ink leading-tight">
                    {isPl
                      ? "Informacje o odbiorze i spotkaniu"
                      : "Pickup & Meeting Information"}
                  </h2>
                </div>
                <LocaleLink
                  href={`/destinations/${activeOption.citySlug}`}
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-petrol hover:text-terracotta transition-colors"
                >
                  {isPl
                    ? `Wycieczki z: ${activeOption.cityName}`
                    : `Tours from ${activeOption.cityName}`}
                </LocaleLink>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:gap-0 sm:grid-cols-3 sm:divide-x sm:divide-sand border-b border-sand pb-5">
                <div className="sm:pr-4">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate">
                    <MapPin
                      className="h-3.5 w-3.5 text-petrol shrink-0"
                      strokeWidth={1.75}
                    />
                    <span>{td.departureCity}</span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-ink">
                    {isPl
                      ? `Z: ${activeOption.cityName}`
                      : `From ${activeOption.cityName}`}
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate">
                    {activeOption.schedule.departureTime} → {returnTimeDisplay}{" "}
                    · {durationText}
                  </div>
                </div>

                <div className="sm:px-4 border-t border-sand/60 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate">
                    <Clock
                      className="h-3.5 w-3.5 text-terracotta shrink-0"
                      strokeWidth={1.75}
                    />
                    <span>
                      {isPl ? "Strefa odbioru z hotelu" : "Hotel Pickup Area"}
                    </span>
                  </div>
                  <div className="mt-1.5 font-mono text-sm font-semibold text-ink">
                    {activeOption.schedule.pickupWindowStart
                      ? `${activeOption.schedule.pickupWindowStart} – ${activeOption.schedule.pickupWindowEnd ?? activeOption.schedule.departureTime}`
                      : isPl
                        ? `Ok. ${activeOption.schedule.departureTime}`
                        : `Approx. ${activeOption.schedule.departureTime}`}
                  </div>
                  <div className="mt-1 text-xs text-slate">
                    {activeCityPickups.length > 0
                      ? isPl
                        ? `${formatPickupZonesShort(activeCityPickups.length, "pl")} hotelowych w: ${activeOption.cityName}`
                        : `${activeCityPickups.length} resort/hotel zone${activeCityPickups.length > 1 ? "s" : ""} in ${activeOption.cityName}`
                      : isPl
                        ? `Odbiór z hoteli i centrum: ${activeOption.cityName}`
                        : `Hotel & central meeting points in ${activeOption.cityName}`}
                  </div>
                </div>

                <div className="sm:pl-4 border-t border-sand/60 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate">
                    <Route
                      className="h-3.5 w-3.5 text-olive shrink-0"
                      strokeWidth={1.75}
                    />
                    <span>
                      {isPl ? "Przystanki na trasie" : "Activity & Route Stops"}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[13px] sm:text-xs font-medium text-ink leading-snug">
                    {activityStops.join(" · ")}
                  </div>
                </div>
              </div>

              {activeOption.transferNote && (
                <p className="text-[15px] sm:text-sm text-ink/85 leading-[1.65] max-w-[65ch]">
                  {activeOption.transferNote}
                </p>
              )}

              {activeCityPickups.length > 0 && (
                <div className="space-y-3 pt-1">
                  <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-slate">
                    {isPl
                      ? `Strefy odbioru z hoteli — ${activeOption.cityName}`
                      : `Hotel Pickup Zones in ${activeOption.cityName}`}
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeCityPickups.map((loc) => (
                      <div
                        key={loc.id}
                        className="rounded-[2px] border border-sand bg-limestone/45 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-sm text-ink">
                            {loc.name}
                          </span>
                          <span className="font-mono text-[11px] text-petrol shrink-0">
                            {loc.pickupWindow}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate">{loc.zone}</p>
                        {loc.notes && (
                          <p className="mt-1.5 text-[13px] sm:text-xs text-ink/80 leading-snug">
                            {loc.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Progressive Disclosure: Important Information (Clothing, What to bring, Accessibility, Age restrictions, Weather, Cancellation, Operational notes) */}
            <div>
              <MobileExpandableSection
                eyebrow={isPl ? "Przygotowanie i dostępność" : "Important Information"}
                title={td.goodToKnowTitle}
                summary={
                  isPl
                    ? "Co zabrać, strój, wiek uczestników i dostępność"
                    : "What to bring, clothing, age rules, and accessibility"
                }
                ariaLabel={
                  isPl
                    ? "Praktyczne informacje dla uczestników"
                    : "Practical traveller information"
                }
                dataTestId="practical-info-section"
                collapsibleOnDesktop
                defaultOpenDesktop={false}
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-[2px] border border-sand bg-limestone/45 p-4 space-y-2.5">
                    <h3 className="flex items-center gap-2 font-serif text-lg font-normal text-ink">
                      <Shirt className="h-4 w-4 text-terracotta shrink-0" strokeWidth={1.75} />
                      <span>
                        {isPl
                          ? "Co zabrać i zalecany strój"
                          : "What to Bring & Clothing"}
                      </span>
                    </h3>
                    <ul className="space-y-2 text-[15px] sm:text-sm text-ink/85 leading-[1.6]">
                      {tour.goodToKnow.length > 0 ? (
                        tour.goodToKnow.map((note) => (
                          <li key={note} className="flex items-start gap-2">
                            <Info
                              className="mt-1 h-3.5 w-3.5 shrink-0 text-petrol"
                              strokeWidth={1.75}
                            />
                            <span>{note}</span>
                          </li>
                        ))
                      ) : (
                        <li>
                          {isPl
                            ? "Zabierz ochronę przeciwsłoneczną, wodę, wygodne obuwie do chodzenia oraz dokument tożsamości ze zdjęciem."
                            : "Bring sun protection, water, comfortable walking shoes, and valid photo identification."}
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="rounded-[2px] border border-sand bg-limestone/45 p-4 space-y-3">
                    <div>
                      <h3 className="flex items-center gap-2 font-serif text-lg font-normal text-ink">
                        <Compass
                          className="h-4 w-4 text-petrol shrink-0"
                          strokeWidth={1.75}
                        />
                        <span>
                          {isPl
                            ? "Tempo zwiedzania i dostępność"
                            : "Physical Pace & Accessibility"}
                        </span>
                      </h3>
                      <p className="mt-1.5 text-[15px] sm:text-sm text-ink/85 leading-[1.6]">
                        {difficultyDescription[tour.difficulty]}
                      </p>
                    </div>

                    <div className="border-t border-sand/70 pt-3">
                      <h4 className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-petrol">
                        <Users className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        <span>
                          {isPl
                            ? "Wiek uczestników i zasady dla dzieci"
                            : "Age Guidelines & Child Pricing"}
                        </span>
                      </h4>
                      <p className="mt-1 text-xs sm:text-[13px] text-ink/85 leading-relaxed">
                        {agePolicySummary}
                      </p>
                    </div>
                  </div>
                </div>
              </MobileExpandableSection>

              <MobileExpandableSection
                eyebrow={isPl ? "Warunki i uwagi operacyjne" : "Policies & Operations"}
                title={
                  isPl
                    ? "Pogoda, anulacja i uwagi operacyjne"
                    : "Weather, Cancellation & Operational Notes"
                }
                summary={`${weatherMeta.label} · ${cancellationSummary}`}
                ariaLabel={
                  isPl
                    ? "Warunki pogodowe, anulacja i uwagi operacyjne"
                    : "Weather, cancellation policy, and operational notes"
                }
                dataTestId="weather-cancellation-section"
                collapsibleOnDesktop
                defaultOpenDesktop={false}
                className="border-b border-sand"
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-[2px] border border-sand bg-limestone/45 p-4 space-y-2">
                    <h3 className="flex items-center gap-2 font-serif text-lg font-normal text-ink">
                      <CloudSun
                        className="h-4 w-4 text-terracotta shrink-0"
                        strokeWidth={1.75}
                      />
                      <span>
                        {isPl
                          ? "Pogoda i ewentualne zmiany trasy"
                          : "Weather & Operational Notes"}
                      </span>
                    </h3>
                    <p className="font-mono text-[11px] font-medium text-petrol">
                      {weatherMeta.label}
                    </p>
                    <p className="text-[15px] sm:text-sm text-ink/85 leading-[1.6]">
                      {tour.weatherDependency.note}
                    </p>
                    {activeOption.schedule.scheduleNote && (
                      <p className="text-xs text-slate leading-relaxed border-t border-sand/60 pt-2">
                        {activeOption.schedule.scheduleNote}
                      </p>
                    )}
                    {activeOption.availability.availabilityNote && (
                      <p className="text-xs text-slate leading-relaxed">
                        {activeOption.availability.availabilityNote}
                      </p>
                    )}
                  </div>

                  <div className="rounded-[2px] border border-sand bg-limestone/45 p-4 space-y-2">
                    <h3 className="flex items-center gap-2 font-serif text-lg font-normal text-ink">
                      <ShieldAlert
                        className="h-4 w-4 text-olive shrink-0"
                        strokeWidth={1.75}
                      />
                      <span>{td.cancellationTitle}</span>
                    </h3>
                    <p className="text-[15px] sm:text-sm text-ink/85 leading-[1.6]">
                      {cancellationSummary}
                    </p>
                    <p className="text-xs text-slate leading-relaxed border-t border-sand/60 pt-2">
                      {statusMeta.label}
                    </p>
                  </div>
                </div>
              </MobileExpandableSection>
            </div>

            {/* Tour-Specific FAQ Accordion */}
            {faqItems.length > 0 && (
              <section
                aria-label={isPl ? "Pytania o wycieczkę" : "Excursion questions"}
                className="space-y-4"
              >
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
                    {isPl ? "Najczęstsze pytania" : "Common Questions"}
                  </p>
                  <h2 className="mt-1 font-serif text-[1.75rem] sm:text-[2.1rem] font-normal text-ink leading-tight">
                    {td.faqTitle}
                  </h2>
                </div>
                <Accordion items={faqItems} />
              </section>
            )}
          </div>

          {/* Right Sticky Booking Configurator (Desktop sidebar + Mobile persistent bar & sheet) */}
          <div className="lg:col-span-4">
            <StickyBookingModule
              tour={tour}
              activeCitySlug={activeOption.citySlug}
              onChangeCitySlug={handleCityChange}
              pickupLocationsByCity={pickupLocationsByCity}
              onVariantChange={setSelectedVariantOverride}
            />
          </div>
        </div>
      </div>

      {/* Related Experiences */}
      {relatedTours.length > 0 && (
        <section
          aria-label={td.relatedTitle}
          className="mt-14 md:mt-20 border-t border-sand bg-limestone/65 py-12 md:py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-sand pb-5">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
                  {isPl ? "Zobacz również" : "Continue Exploring"}
                </p>
                <h2 className="mt-1 font-serif text-[1.85rem] sm:text-[2.4rem] font-normal text-ink leading-tight">
                  {td.relatedTitle}
                </h2>
              </div>
              <LocaleLink
                href="/tours"
                className="inline-flex min-h-[44px] sm:min-h-0 items-center font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-petrol hover:text-terracotta transition-colors"
              >
                {isPl ? "Zobacz wszystkie wycieczki" : "Browse all excursions"}
              </LocaleLink>
            </div>

            <div className="mt-7 md:mt-9 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
              {relatedTours.map((relTour) => (
                <TourCard
                  key={relTour.id}
                  tour={relTour}
                  preferredCitySlug={activeOption.citySlug}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

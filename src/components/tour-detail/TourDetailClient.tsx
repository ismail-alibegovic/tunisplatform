"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Info,
  MapPin,
  Minus,
  ShieldAlert,
  Shirt,
  Sparkles,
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
import { TourCard } from "@/components/tours/TourCard";
import { Accordion } from "@/components/ui/Accordion";
import { Badge } from "@/components/ui/Badge";
import { SaveButton } from "@/components/ui/SaveButton";
import { VerificationBadge } from "@/components/ui/VerificationBadge";
import { getCategoryMeta, getDepartureHubMeta } from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatPrice } from "@/lib/currency";
import type { FaqItem } from "@/lib/data";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn, formatDuration } from "@/lib/utils";
import type {
  DepartureCity,
  DepartureHubSlug,
  PickupLocation,
  PricingBasis,
  Tour,
} from "@/types/domain";

export interface TourDetailClientProps {
  tour: Tour;
  relatedTours: Tour[];
  departureCities: DepartureCity[];
  pickupLocationsByCity: Record<string, PickupLocation[]>;
  faqs: FaqItem[];
  checkpointImagesById: Record<string, CheckpointThumbnail>;
}

const SHORT_BASIS_LABEL: Record<PricingBasis, string> = {
  "per-person": "/ person",
  "per-vehicle": "/ vehicle",
  "per-group": "/ group",
  "on-request": "on request",
};

export function TourDetailClient({
  tour,
  relatedTours,
  departureCities,
  pickupLocationsByCity,
  faqs,
  checkpointImagesById,
}: TourDetailClientProps) {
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

  const preferredHubUnsupported =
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

  const activeVariant = activeOption.variants[0];

  const activeCityObj: DepartureCity = useMemo(() => {
    const found = departureCities.find((c) => c.slug === activeOption.citySlug);
    if (found) return found;
    const fallbackMeta = getDepartureHubMeta(activeOption.citySlug);
    return {
      slug: activeOption.citySlug,
      name: activeOption.cityName,
      region: fallbackMeta?.regionLabel ?? "Tunisia",
      isPrimaryHub: fallbackMeta?.isPrimary ?? false,
      coordinates: fallbackMeta?.coordinates ?? [35.7643, 10.8113],
      description: fallbackMeta?.shortDescription ?? "",
    };
  }, [departureCities, activeOption]);

  const activeCityPickups = useMemo(() => {
    const allCityPickups = pickupLocationsByCity[activeOption.citySlug] ?? [];
    if (activeOption.pickupLocationIds.length === 0) return allCityPickups;
    const matched = allCityPickups.filter((loc) =>
      activeOption.pickupLocationIds.includes(loc.id),
    );
    return matched.length > 0 ? matched : allCityPickups;
  }, [pickupLocationsByCity, activeOption]);

  const startingPrice = useMemo(
    () => getStartingPriceForTour(tour, activeOption.citySlug),
    [tour, activeOption.citySlug],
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

  const categoryMeta = getCategoryMeta(tour.category);
  const categoryName = categoryMeta?.name ?? tour.category;
  const preferredHubName =
    getDepartureHubMeta(preferredDepartureCity)?.name ?? preferredDepartureCity;
  const durationText =
    tour.durationLabel || formatDuration(tour.durationHours, tour.durationDays);

  const availabilityHint = startingPrice.isOnRequest
    ? "Quote on request"
    : activeOption.availability.blackoutDates.length > 0
      ? "Seasonal departures"
      : "Scheduled departures";

  const pickupStripSummary =
    activeCityPickups.length > 0
      ? `Hotel pickup (${activeCityPickups.length} zone${activeCityPickups.length > 1 ? "s" : ""})`
      : `Pickup in ${activeOption.cityName}`;

  const faqItems = useMemo(
    () =>
      faqs.map((item, idx) => ({
        id: `faq-${idx}`,
        title: item.question,
        content: (
          <p className="text-[15px] sm:text-sm text-charcoal/85 leading-[1.68] max-w-[65ch]">
            {item.answer}
          </p>
        ),
      })),
    [faqs],
  );

  const difficultyDescription: Record<Tour["difficulty"], string> = {
    easy: "Easy pace suitable for most travellers, families, and relaxed cultural sightseeing.",
    moderate:
      "Moderate walking across archaeological terrain, stone steps, or coastal boarding decks.",
    active:
      "Active outdoor excursion involving uneven desert/mountain trails or extended physical activity.",
  };

  return (
    <div className="bg-ivory has-mobile-bar pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] lg:pb-16">
      {/* Top Editorial Header & Gallery */}
      <div className="border-b border-sand bg-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12 pt-0 md:pt-6 pb-6 md:pb-10 flex flex-col">
          {/* Breadcrumb: below gallery on mobile, top on desktop */}
          <nav
            aria-label="Breadcrumb"
            className="order-2 md:order-1 mt-3 md:mt-0 flex flex-wrap items-center gap-1.5 text-xs text-slate"
          >
            <Link href="/" className="hover:text-terracotta transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-sand" strokeWidth={1.75} />
            <Link
              href="/experiences"
              className="hover:text-terracotta transition-colors"
            >
              Experiences
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-sand" strokeWidth={1.75} />
            <Link
              href={`/experiences/${tour.category}`}
              className="hover:text-terracotta transition-colors"
            >
              {categoryName}
            </Link>
            <ChevronRight
              className="hidden md:inline h-3.5 w-3.5 text-sand"
              strokeWidth={1.75}
            />
            <span className="hidden md:inline font-medium text-charcoal line-clamp-1">
              {tour.title}
            </span>
          </nav>

          {/* Title & Badges */}
          <div className="order-3 md:order-2 mt-3 md:mt-5 flex flex-col gap-3.5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terracotta">{categoryName}</Badge>
                <Badge tone="linen" className="font-mono">
                  <Clock className="h-3 w-3 text-mediterranean" strokeWidth={1.75} />
                  <span>{durationText}</span>
                </Badge>
                <VerificationBadge status={tour.verificationStatus} compact />
              </div>

              <h1 className="mt-2.5 md:mt-3 font-serif text-[1.75rem] sm:text-4xl lg:text-[2.65rem] font-medium leading-[1.14] tracking-[-0.02em] text-charcoal">
                {tour.title}
              </h1>

              <p className="mt-2.5 md:mt-3 text-[15px] sm:text-lg text-charcoal/80 leading-[1.6] max-w-[65ch]">
                {tour.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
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
            className="order-4 lg:hidden mt-4 grid grid-cols-2 gap-2.5 rounded-[4px] border border-sand bg-linen/70 p-3.5"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-[0.07em] text-slate">
                From Price
              </div>
              <div className="mt-0.5 font-serif text-lg font-semibold text-charcoal leading-tight">
                {startingPrice.isOnRequest ? (
                  "On request"
                ) : (
                  <>
                    {formatPrice(startingPrice.amount, startingPrice.currency)}{" "}
                    <span className="font-sans text-xs font-normal text-slate">
                      {SHORT_BASIS_LABEL[startingPrice.basis]}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-[0.07em] text-slate">
                Duration
              </div>
              <div className="mt-0.5 font-mono text-[13px] font-semibold text-charcoal leading-snug">
                {durationText}
              </div>
            </div>

            <div className="min-w-0 border-t border-sand/70 pt-2">
              <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.07em] text-slate">
                <MapPin className="h-3 w-3 text-mediterranean shrink-0" strokeWidth={1.75} />
                <span>Departure &amp; Pickup</span>
              </div>
              <div className="mt-0.5 text-[13px] font-medium text-charcoal leading-snug">
                {activeOption.cityName} · {pickupStripSummary}
              </div>
            </div>

            <div className="min-w-0 border-t border-sand/70 pt-2">
              <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.07em] text-slate">
                <CalendarCheck className="h-3 w-3 text-olive shrink-0" strokeWidth={1.75} />
                <span>Availability</span>
              </div>
              <div className="mt-0.5 text-[13px] font-medium text-charcoal leading-snug">
                {availabilityHint}
              </div>
            </div>
          </div>

          {/* Synchronized Departure City Switcher Bar */}
          <div className="order-5 md:order-3 mt-4 md:mt-6 flex flex-col gap-2.5 rounded-[4px] border border-sand bg-linen/65 px-3.5 py-3 sm:px-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-slate mr-1">
                <MapPin className="h-3.5 w-3.5 text-mediterranean" strokeWidth={1.75} />
                <span>Departs from:</span>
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
                      "inline-flex min-h-[44px] sm:min-h-0 items-center rounded-[3px] border px-3.5 py-2 sm:px-3 sm:py-1 text-xs font-semibold transition-colors cursor-pointer",
                      isSelected
                        ? "border-mediterranean bg-mediterranean text-ivory"
                        : "border-sand bg-ivory text-charcoal hover:border-charcoal/40",
                    )}
                  >
                    {opt.cityName}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate">
              {preferredHubUnsupported
                ? `Preferred hub (${preferredHubName}) not offered on this route · Showing ${activeOption.cityName}`
                : `Showing live schedule & pricing ex ${activeOption.cityName}`}
            </p>
          </div>

          {/* Photo Gallery: Full-bleed swipeable carousel first on mobile, Bento on md+ */}
          <div className="order-1 md:order-4 mt-0 md:mt-6">
            <PhotoGallery images={tour.images} tourTitle={tour.title} />
          </div>
        </div>
      </div>

      {/* Main Content + Sticky Booking Sidebar */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12 pt-7 md:pt-10">
        <div className="grid grid-cols-1 gap-8 lg:gap-10 lg:grid-cols-12 items-start">
          {/* Left Editorial & Interactive Column */}
          <div className="lg:col-span-8 space-y-9 md:space-y-12 min-w-0">
            {/* Quick Facts 2-Column Grid */}
            <QuickFacts
              tour={tour}
              activeOption={activeOption}
              activeVariant={activeVariant}
              pickupLocations={activeCityPickups}
            />

            {/* Editorial About & Highlights */}
            <section aria-label="About this excursion" className="space-y-5 sm:space-y-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
                  Editorial Overview · {tour.destinationRegion}
                </p>
                <h2 className="mt-0.5 font-serif text-2xl font-medium text-charcoal">
                  About This Experience
                </h2>
                <p
                  className={cn(
                    "mt-3 text-[15px] sm:text-base text-charcoal/90 leading-[1.7] max-w-[65ch]",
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
                    className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta md:hidden cursor-pointer"
                  >
                    <span>
                      {aboutExpandedMobile
                        ? "Show less"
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

              <div className="rounded-[4px] border border-sand bg-linen/50 p-4 sm:p-6">
                <h3 className="flex items-center gap-2 font-serif text-lg font-medium text-charcoal">
                  <Sparkles
                    className="h-4 w-4 text-terracotta"
                    strokeWidth={1.75}
                  />
                  <span>Experience Highlights</span>
                </h3>
                <ul className="mt-3.5 sm:mt-4 grid grid-cols-1 gap-2.5 sm:gap-3 sm:grid-cols-2">
                  {tour.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[15px] sm:text-sm text-charcoal/90 leading-[1.55]"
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

            {/* Included vs Excluded Services (clearly separated stacked blocks on mobile) */}
            <MobileExpandableSection
              eyebrow="Service Breakdown"
              title="What Is Included & Excluded"
              summary={`${tour.included.length} included · ${tour.excluded.length} not included`}
              ariaLabel="Included and excluded services"
              defaultOpenMobile
            >
              <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
                <div className="rounded-[4px] border border-olive/35 bg-linen/55 p-4 sm:p-5">
                  <div className="flex items-center gap-2 border-b border-sand pb-2.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-olive/15 text-olive">
                      <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                    </span>
                    <h3 className="font-serif text-lg font-medium text-charcoal">
                      Included in This Excursion
                    </h3>
                  </div>
                  <ul className="mt-3.5 space-y-2.5">
                    {tour.included.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-[15px] sm:text-sm text-charcoal/90 leading-[1.55]"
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

                <div className="rounded-[4px] border border-terracotta/30 bg-ivory p-4 sm:p-5">
                  <div className="flex items-center gap-2 border-b border-sand pb-2.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-terracotta/12 text-terracotta">
                      <Minus className="h-3.5 w-3.5" strokeWidth={2.25} />
                    </span>
                    <h3 className="font-serif text-lg font-medium text-charcoal">
                      Not Included / Optional
                    </h3>
                  </div>
                  <ul className="mt-3.5 space-y-2.5">
                    {tour.excluded.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-[15px] sm:text-sm text-slate leading-[1.55]"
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
            </MobileExpandableSection>

            {/* Pickup & Meeting Information (Dynamic per city) */}
            <section
              aria-label="Pickup and meeting information"
              data-testid="pickup-meeting-section"
              className="rounded-[4px] border border-sand bg-linen/70 p-4 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-3.5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
                    Departure Logistics · {activeOption.cityName}
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
                    Pickup &amp; Meeting Information
                  </h2>
                </div>
                <Link
                  href={`/destinations/${activeOption.citySlug}`}
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta transition-colors"
                >
                  Explore {activeOption.cityName} hub
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-3">
                <div className="rounded-[3px] border border-sand bg-ivory p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                    Pickup Window
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold text-charcoal">
                    {activeOption.schedule.pickupWindowStart
                      ? `${activeOption.schedule.pickupWindowStart} – ${activeOption.schedule.pickupWindowEnd ?? activeOption.schedule.departureTime}`
                      : `Approx. ${activeOption.schedule.departureTime}`}
                  </div>
                </div>
                <div className="rounded-[3px] border border-sand bg-ivory p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                    Departure / Return
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold text-charcoal">
                    {activeOption.schedule.departureTime} →{" "}
                    {activeOption.schedule.returnTime}
                  </div>
                </div>
                <div className="rounded-[3px] border border-sand bg-ivory p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                    Operating Schedule
                  </div>
                  <div className="mt-1 text-[13px] sm:text-xs font-medium text-charcoal leading-snug">
                    {activeOption.schedule.scheduleNote ??
                      activeOption.availability.availabilityNote ??
                      "Scheduled departures on active calendar dates."}
                  </div>
                </div>
              </div>

              {activeOption.transferNote && (
                <p className="text-[15px] sm:text-sm text-charcoal/85 leading-[1.65] max-w-[65ch]">
                  {activeOption.transferNote}
                </p>
              )}

              {activeCityPickups.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate">
                    Designated Pickup Zones in {activeOption.cityName}
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeCityPickups.map((loc) => (
                      <div
                        key={loc.id}
                        className="rounded-[3px] border border-sand bg-ivory p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-sm text-charcoal">
                            {loc.name}
                          </span>
                          <span className="font-mono text-[11px] text-mediterranean shrink-0">
                            {loc.pickupWindow}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate">{loc.zone}</p>
                        {loc.notes && (
                          <p className="mt-1.5 text-[13px] sm:text-xs text-charcoal/80 leading-snug">
                            {loc.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Important Information (collapsible on mobile, open on desktop) */}
            <MobileExpandableSection
              eyebrow="Preparation & Conditions"
              title="Important Information"
              summary="What to bring, physical pace & cancellation policy"
              ariaLabel="Important traveller information"
              defaultOpenMobile={false}
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-[4px] border border-sand bg-ivory p-4 sm:p-5 space-y-2.5">
                  <h3 className="flex items-center gap-2 font-serif text-lg font-medium text-charcoal">
                    <Shirt className="h-4 w-4 text-terracotta" strokeWidth={1.75} />
                    <span>What to Bring &amp; Clothing</span>
                  </h3>
                  <ul className="space-y-2 text-[15px] sm:text-sm text-charcoal/85 leading-[1.6]">
                    {tour.goodToKnow.length > 0 ? (
                      tour.goodToKnow.map((note) => (
                        <li key={note} className="flex items-start gap-2">
                          <Info
                            className="mt-1 h-3.5 w-3.5 shrink-0 text-mediterranean"
                            strokeWidth={1.75}
                          />
                          <span>{note}</span>
                        </li>
                      ))
                    ) : (
                      <li>
                        Bring sun protection, water, comfortable walking shoes,
                        and valid photo identification.
                      </li>
                    )}
                  </ul>
                </div>

                <div className="space-y-4">
                  <div className="rounded-[4px] border border-sand bg-ivory p-4 sm:p-5">
                    <h3 className="flex items-center gap-2 font-serif text-lg font-medium text-charcoal">
                      <Compass
                        className="h-4 w-4 text-mediterranean"
                        strokeWidth={1.75}
                      />
                      <span>Physical Pace &amp; Accessibility</span>
                    </h3>
                    <p className="mt-2 text-[15px] sm:text-sm text-charcoal/85 leading-[1.6]">
                      {difficultyDescription[tour.difficulty]}{" "}
                      {tour.familyFriendly
                        ? "Suitable for families travelling with children."
                        : "Best suited for adults and confident outdoor participants."}
                    </p>
                  </div>

                  <div className="rounded-[4px] border border-sand bg-linen/60 p-4 sm:p-5">
                    <h3 className="flex items-center gap-2 font-serif text-lg font-medium text-charcoal">
                      <ShieldAlert
                        className="h-4 w-4 text-olive"
                        strokeWidth={1.75}
                      />
                      <span>Weather &amp; Cancellation Policy</span>
                    </h3>
                    <p className="mt-2 text-[15px] sm:text-sm text-charcoal/85 leading-[1.6]">
                      {tour.cancellationPolicy}
                    </p>
                  </div>
                </div>
              </div>
            </MobileExpandableSection>

            {/* Tour-Specific FAQ Accordion */}
            {faqItems.length > 0 && (
              <section aria-label="Excursion questions" className="space-y-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
                    Common Questions
                  </p>
                  <h2 className="mt-0.5 font-serif text-2xl font-medium text-charcoal">
                    Frequently Asked Questions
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
            />
          </div>
        </div>
      </div>

      {/* Related Experiences */}
      {relatedTours.length > 0 && (
        <section
          aria-label="Related experiences"
          className="mt-12 md:mt-16 border-t border-sand bg-linen/70 py-10 md:py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
                  Continue Exploring
                </p>
                <h2 className="mt-0.5 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                  Related Tunisia Experiences
                </h2>
              </div>
              <Link
                href="/tours"
                className="inline-flex min-h-[44px] sm:min-h-0 items-center text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta transition-colors"
              >
                Browse all excursions
              </Link>
            </div>

            <div className="mt-6 md:mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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

"use client";

import { useMemo, useState, useSyncExternalStore, type FocusEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import {
  formatActiveDuration,
  getCancellationSummary,
} from "@/components/tour-detail/tourDetailFormat";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { SaveButton } from "@/components/ui/SaveButton";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  AVAILABILITY_STATUS_MESSAGES,
  getNextAvailableDates,
  isDateAvailableForTour,
  type AvailabilityStatus,
} from "@/lib/availability";
import { formatPrice } from "@/lib/currency";
import {
  calculateBookingPrice,
  getStartingPriceForTour,
} from "@/lib/pricing";
import {
  cn,
  formatDisplayDate,
  parseIsoDate,
  toIsoDateString,
} from "@/lib/utils";
import type {
  CheckoutDraft,
  DepartureHubSlug,
  PickupLocation,
  PricingBasis,
  Tour,
  TourDepartureOption,
  TourVariant,
} from "@/types/domain";

export interface StickyBookingModuleProps {
  tour: Tour;
  activeCitySlug: DepartureHubSlug;
  onChangeCitySlug: (citySlug: DepartureHubSlug) => void;
  pickupLocationsByCity: Record<string, PickupLocation[]>;
}

const PRICING_BASIS_LABEL: Record<PricingBasis, string> = {
  "per-person": "per person",
  "per-vehicle": "per vehicle",
  "per-group": "per group",
  "on-request": "Price on request",
};

function subscribeDesktopQuery(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", listener);
  return () => mq.removeEventListener("change", listener);
}

function getDesktopSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getDesktopServerSnapshot(): boolean {
  return true;
}

function getEffectiveReferenceDate(option: TourDepartureOption): {
  referenceDate: Date;
  isDemoSeasonFallback: boolean;
} {
  const now = new Date();
  const todayIso = toIsoDateString(now);
  if (
    option.availability.seasonEnd &&
    todayIso > option.availability.seasonEnd
  ) {
    const seasonStartDate = parseIsoDate(
      option.availability.seasonStart ?? "2026-05-01",
    );
    if (seasonStartDate) {
      return {
        referenceDate: seasonStartDate,
        isDemoSeasonFallback: true,
      };
    }
  }
  return { referenceDate: now, isDemoSeasonFallback: false };
}

function getDefaultDateForOption(
  tour: Tour,
  option: TourDepartureOption,
): string {
  const { referenceDate } = getEffectiveReferenceDate(option);
  const nextDates = getNextAvailableDates(
    tour,
    option.citySlug,
    1,
    referenceDate,
  );
  if (nextDates.length > 0) return nextDates[0];
  return toIsoDateString(referenceDate);
}

export function StickyBookingModule({
  tour,
  activeCitySlug,
  onChangeCitySlug,
  pickupLocationsByCity,
}: StickyBookingModuleProps) {
  const router = useRouter();
  const { setCheckoutDraft } = useTravelPreferences();
  const isDesktop = useSyncExternalStore(
    subscribeDesktopQuery,
    getDesktopSnapshot,
    getDesktopServerSnapshot,
  );

  const availableOptions = useMemo(
    () => tour.departureOptions.filter((opt) => opt.isAvailable),
    [tour.departureOptions],
  );

  const activeOption: TourDepartureOption = useMemo(
    () =>
      availableOptions.find((opt) => opt.citySlug === activeCitySlug) ??
      availableOptions[0] ??
      tour.departureOptions[0],
    [availableOptions, activeCitySlug, tour.departureOptions],
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    () => activeOption.variants[0]?.id ?? "",
  );
  const [selectedVariantType, setSelectedVariantType] = useState<
    TourVariant["tourType"]
  >(() => activeOption.variants[0]?.tourType ?? "group");
  const [customDate, setCustomDate] = useState<string | null>(null);
  const [customTimeSlot, setCustomTimeSlot] = useState<string | null>(null);
  const [adults, setAdults] = useState<number>(() =>
    Math.max(2, activeOption.variants[0]?.priceRule.minParticipants ?? 1),
  );
  const [children, setChildren] = useState<number>(0);
  const [childAges, setChildAges] = useState<number[]>([]);
  const [customPickupId, setCustomPickupId] = useState<string>("");
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  const activeVariant: TourVariant = useMemo(
    () =>
      activeOption.variants.find((v) => v.id === selectedVariantId) ??
      activeOption.variants.find((v) => v.tourType === selectedVariantType) ??
      activeOption.variants[0],
    [activeOption.variants, selectedVariantId, selectedVariantType],
  );

  const selectedDate = useMemo(
    () => customDate ?? getDefaultDateForOption(tour, activeOption),
    [customDate, tour, activeOption],
  );

  const selectedTimeSlot = customTimeSlot ?? activeOption.schedule.departureTime;

  const pickupOptions = useMemo(() => {
    const allCityPickups = pickupLocationsByCity[activeOption.citySlug] ?? [];
    if (activeOption.pickupLocationIds.length === 0) return allCityPickups;
    const filtered = allCityPickups.filter((loc) =>
      activeOption.pickupLocationIds.includes(loc.id),
    );
    return filtered.length > 0 ? filtered : allCityPickups;
  }, [pickupLocationsByCity, activeOption]);

  const selectedPickupId = useMemo(() => {
    if (
      customPickupId &&
      pickupOptions.some((loc) => loc.id === customPickupId)
    ) {
      return customPickupId;
    }
    return pickupOptions[0]?.id ?? "";
  }, [customPickupId, pickupOptions]);

  const { referenceDate, isDemoSeasonFallback } = useMemo(
    () => getEffectiveReferenceDate(activeOption),
    [activeOption],
  );

  const dateValidation = useMemo(
    () =>
      isDateAvailableForTour(
        tour,
        selectedDate,
        activeOption.citySlug,
        referenceDate,
      ),
    [tour, selectedDate, activeOption.citySlug, referenceDate],
  );

  const suggestedDates = useMemo(
    () =>
      getNextAvailableDates(tour, activeOption.citySlug, 3, referenceDate),
    [tour, activeOption.citySlug, referenceDate],
  );

  const selectedExtras = useMemo(
    () =>
      tour.optionalExtras.filter((extra) =>
        selectedExtraIds.includes(extra.id),
      ),
    [tour.optionalExtras, selectedExtraIds],
  );

  const priceResult = useMemo(
    () =>
      calculateBookingPrice({
        priceRule: activeVariant.priceRule,
        adults,
        children,
        childAges,
        selectedExtras,
        paymentMode: "deposit",
      }),
    [activeVariant.priceRule, adults, children, childAges, selectedExtras],
  );

  const startingPrice = useMemo(
    () => getStartingPriceForTour(tour, activeOption.citySlug),
    [tour, activeOption.citySlug],
  );

  const minParticipants = activeVariant.priceRule.minParticipants;
  const maxParticipants = activeVariant.priceRule.maxParticipants;
  const totalGuests = adults + children;

  const canSubmitBooking =
    dateValidation.available &&
    !priceResult.capacityExceeded &&
    !priceResult.belowMinimumParticipants;

  const effectiveAvailabilityStatus: AvailabilityStatus =
    !dateValidation.available
      ? dateValidation.status
      : priceResult.isOnRequest
        ? "on-request"
        : dateValidation.status;

  const effectiveAvailabilityLabel =
    AVAILABILITY_STATUS_MESSAGES[effectiveAvailabilityStatus];

  const availabilityDetail = useMemo(() => {
    const raw = dateValidation.reason?.trim();
    if (!raw) return null;
    const normalizedRaw = raw.replace(/\.$/, "");
    const normalizedLabel = effectiveAvailabilityLabel.replace(/\.$/, "");
    if (normalizedRaw.toLowerCase() === normalizedLabel.toLowerCase()) {
      return null;
    }
    if (raw.startsWith(`${effectiveAvailabilityLabel}. `)) {
      return raw.slice(effectiveAvailabilityLabel.length + 2).trim() || null;
    }
    if (raw.startsWith(`${effectiveAvailabilityLabel} `)) {
      return raw.slice(effectiveAvailabilityLabel.length + 1).trim() || null;
    }
    return raw;
  }, [dateValidation.reason, effectiveAvailabilityLabel]);

  const activeDurationLabel = useMemo(
    () => formatActiveDuration(tour, activeOption),
    [tour, activeOption],
  );

  const cancellationSummary = useMemo(
    () => getCancellationSummary(tour),
    [tour],
  );

  const isHeaderOnRequest =
    priceResult.isOnRequest ||
    startingPrice.isOnRequest ||
    startingPrice.amount === null ||
    startingPrice.amount <= 0;

  const isFlatRateBasis =
    priceResult.basis === "per-vehicle" || priceResult.basis === "per-group";

  const availabilityHint = effectiveAvailabilityLabel;

  const handleSelectVariant = (variant: TourVariant) => {
    setSelectedVariantId(variant.id);
    setSelectedVariantType(variant.tourType);
    const nextMin = variant.priceRule.minParticipants;
    const nextMax = variant.priceRule.maxParticipants;
    const nextTotal = adults + children;
    if (nextTotal > nextMax) {
      const clampedAdults = Math.min(Math.max(1, adults), nextMax);
      const remainingForChildren = Math.max(0, nextMax - clampedAdults);
      setAdults(clampedAdults);
      setChildren(Math.min(children, remainingForChildren));
      setChildAges((prev) =>
        prev.slice(0, Math.min(children, remainingForChildren)),
      );
    } else if (nextTotal < nextMin) {
      setAdults(nextMin - children);
    }
  };

  const handleAdultsChange = (delta: number) => {
    setAdults((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next + children > maxParticipants) return prev;
      return next;
    });
  };

  const handleChildrenChange = (delta: number) => {
    setChildren((prev) => {
      const next = prev + delta;
      if (next < 0) return 0;
      if (adults + next > maxParticipants) return prev;
      setChildAges((ages) => {
        if (next > ages.length) {
          return [...ages, ...Array(next - ages.length).fill(8)];
        }
        return ages.slice(0, next);
      });
      return next;
    });
  };

  const handleChildAgeChange = (index: number, age: number) => {
    setChildAges((prev) => {
      const copy = [...prev];
      copy[index] = age;
      return copy;
    });
  };

  const toggleExtra = (extraId: string) => {
    setSelectedExtraIds((prev) =>
      prev.includes(extraId)
        ? prev.filter((id) => id !== extraId)
        : [...prev, extraId],
    );
  };

  const handleProceedToCheckout = () => {
    if (!canSubmitBooking) return;

    const draft: CheckoutDraft = {
      tourSlug: tour.slug,
      departureCitySlug: activeOption.citySlug,
      variantId: activeVariant.id,
      date: selectedDate,
      adults,
      children,
      infants: 0,
      childAges: childAges.slice(0, children),
      selectedExtraIds,
      pickupLocationId: selectedPickupId || undefined,
      pickupHotel: "",
      paymentMode: priceResult.isOnRequest ? "pay-later" : "deposit",
      specialRequests: "",
      updatedAt: new Date().toISOString(),
    };

    setCheckoutDraft(draft);
    setIsMobileSheetOpen(false);
    router.push("/checkout");
  };

  // Keep focused form controls visible above the mobile software keyboard
  const handleSheetFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (
      target.tagName === "INPUT" ||
      target.tagName === "SELECT" ||
      target.tagName === "TEXTAREA"
    ) {
      window.setTimeout(() => {
        target.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 160);
    }
  };

  const renderConfiguratorForm = (options: { inMobileSheet: boolean }) => (
    <div
      className="space-y-4"
      onFocusCapture={
        options.inMobileSheet ? handleSheetFocusCapture : undefined
      }
    >
      {/* Header summary (desktop sidebar; mobile sheet has its own header) */}
      {!options.inMobileSheet && (
        <div className="border-b border-sand pb-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              {isHeaderOnRequest ? (
                <p className="font-serif text-2xl font-semibold text-charcoal">
                  Price on request
                </p>
              ) : (
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                    From
                  </span>
                  <span className="font-serif text-2xl font-semibold text-charcoal">
                    {formatPrice(startingPrice.amount, startingPrice.currency)}
                  </span>
                  <span className="text-xs text-slate">
                    {PRICING_BASIS_LABEL[startingPrice.basis]}
                  </span>
                </div>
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

          <p className="mt-1.5 text-xs text-slate">
            {activeVariant.priceRule.priceNote ||
              (priceResult.isOnRequest
                ? "Quote confirmed by our local Tunisia operator."
                : "Illustrative pricing · Final schedule confirmed by operator.")}
          </p>
        </div>
      )}

      {/* 1. Departure City Selector */}
      <div>
        <label
          htmlFor="booking-city-select"
          className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate"
        >
          Departure City
        </label>
        <div className="relative mt-1.5">
          <select
            id="booking-city-select"
            data-testid="booking-city-select"
            value={activeOption.citySlug}
            onChange={(event) =>
              onChangeCitySlug(event.target.value as DepartureHubSlug)
            }
            className="w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2.5 lg:py-2 text-base lg:text-sm font-medium text-charcoal focus:border-mediterranean focus:outline-none"
          >
            {availableOptions.map((opt) => (
              <option key={opt.citySlug} value={opt.citySlug}>
                {opt.cityName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Tour Variant / Group vs Private Toggle */}
      <div>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
          Experience Format
        </span>
        {activeOption.variants.length > 1 ? (
          <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeOption.variants.map((variant) => {
              const isSelected = variant.id === activeVariant.id;
              const shortLabel =
                activeOption.variants.filter(
                  (v) => v.tourType === variant.tourType,
                ).length === 1
                  ? variant.tourType === "group"
                    ? "Shared Group"
                    : "Private Option"
                  : variant.title.split("(")[0].trim();

              const candidateUnitAmount =
                variant.priceRule.basis === "per-person"
                  ? variant.priceRule.adultPrice
                  : variant.priceRule.flatPrice;

              const unitPrice =
                variant.priceRule.basis === "on-request" ||
                candidateUnitAmount === null ||
                candidateUnitAmount <= 0
                  ? "Price on request"
                  : variant.priceRule.basis === "per-person"
                    ? `${formatPrice(candidateUnitAmount, variant.priceRule.currency)} / person`
                    : `${formatPrice(candidateUnitAmount, variant.priceRule.currency)} ${PRICING_BASIS_LABEL[variant.priceRule.basis]}`;

              return (
                <button
                  key={variant.id}
                  type="button"
                  data-testid={`booking-variant-${variant.id}`}
                  data-tour-type={variant.tourType}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectVariant(variant)}
                  className={cn(
                    "min-h-[48px] lg:min-h-0 rounded-[3px] border px-3 py-2.5 lg:py-2 text-left transition-colors cursor-pointer",
                    isSelected
                      ? "border-terracotta bg-terracotta/10 text-charcoal"
                      : "border-sand bg-ivory text-charcoal/80 hover:border-charcoal/35",
                  )}
                >
                  <div className="text-xs font-semibold">{shortLabel}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate">
                    {unitPrice}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            data-testid={`booking-variant-${activeVariant.id}`}
            className="mt-1.5 rounded-[3px] border border-sand bg-ivory px-3 py-2.5 lg:py-2 text-xs font-medium text-charcoal"
          >
            {activeVariant.title}
          </div>
        )}
      </div>

      {/* 3. Travel Date + Canonical Availability Status */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="booking-date-input"
            className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate"
          >
            Travel Date
          </label>
          {isDemoSeasonFallback && activeOption.availability.seasonStart && (
            <span className="font-mono text-[10px] text-mediterranean">
              Season {activeOption.availability.seasonStart} to{" "}
              {activeOption.availability.seasonEnd}
            </span>
          )}
        </div>
        <div className="relative mt-1.5">
          <input
            id="booking-date-input"
            data-testid="booking-date-input"
            type="date"
            value={selectedDate}
            onChange={(event) => setCustomDate(event.target.value)}
            className={cn(
              "w-full min-h-[44px] lg:min-h-0 rounded-[3px] border bg-ivory px-3 py-2.5 lg:py-2 text-base lg:text-sm font-medium text-charcoal focus:outline-none",
              dateValidation.available
                ? "border-sand focus:border-mediterranean"
                : "border-terracotta bg-terracotta/5",
            )}
          />
        </div>

        {!dateValidation.available ? (
          <div
            role="alert"
            data-testid="booking-availability-error"
            className="mt-2 rounded-[3px] border border-terracotta/50 bg-terracotta/10 p-3 text-xs text-charcoal"
          >
            <div className="flex items-start gap-2 font-semibold text-terracotta-hover">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <div className="space-y-0.5">
                <div
                  data-testid="booking-availability-status"
                  data-availability-status={effectiveAvailabilityStatus}
                >
                  {effectiveAvailabilityLabel}
                </div>
                {availabilityDetail && (
                  <p className="font-normal text-[11px] text-charcoal/85">
                    {availabilityDetail}
                  </p>
                )}
              </div>
            </div>
            {suggestedDates.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate">Next available:</span>
                {suggestedDates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCustomDate(d)}
                    className="inline-flex min-h-[44px] lg:min-h-0 items-center rounded-[2px] border border-sand bg-ivory px-3 py-2 lg:px-2 lg:py-0.5 font-mono text-xs lg:text-[11px] text-charcoal hover:border-mediterranean cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p
            className={cn(
              "mt-1.5 inline-flex items-center gap-1.5 text-xs lg:text-[11px]",
              effectiveAvailabilityStatus === "available"
                ? "text-olive"
                : "text-mediterranean",
            )}
          >
            {effectiveAvailabilityStatus === "available" ? (
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            ) : (
              <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            )}
            <span>
              <span
                data-testid="booking-availability-status"
                data-availability-status={effectiveAvailabilityStatus}
                className="font-semibold"
              >
                {effectiveAvailabilityLabel}
              </span>{" "}
              <span className="text-slate">
                · {formatDisplayDate(selectedDate)}
              </span>
            </span>
          </p>
        )}
      </div>

      {/* 4. Departure Time Selector */}
      <div>
        <label
          htmlFor="booking-time-select"
          className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate"
        >
          Departure Schedule
        </label>
        <div className="mt-1.5">
          <select
            id="booking-time-select"
            data-testid="booking-time-select"
            value={
              selectedTimeSlot === activeOption.schedule.departureTime
                ? selectedTimeSlot
                : activeOption.schedule.departureTime
            }
            onChange={(event) => setCustomTimeSlot(event.target.value)}
            className="w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2.5 lg:py-2 font-mono text-base lg:text-sm text-charcoal focus:border-mediterranean focus:outline-none"
          >
            <option value={activeOption.schedule.departureTime}>
              {activeOption.schedule.departureTime} →{" "}
              {activeOption.schedule.returnTime} ({activeDurationLabel})
            </option>
          </select>
        </div>
      </div>

      {/* 5. Travellers: Adults, Children + Child Ages (44x44 steppers on mobile) */}
      <div className="space-y-3 rounded-[3px] border border-sand bg-ivory p-3.5 lg:p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-medium text-charcoal">Adults</div>
            <div className="text-xs lg:text-[11px] text-slate">
              Age {activeVariant.priceRule.childMaxAge + 1}+
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="adults-decrement"
              aria-label="Decrease adults"
              onClick={() => handleAdultsChange(-1)}
              disabled={adults <= 1}
              className="flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Minus className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
            </button>
            <span
              data-testid="adults-count"
              className="w-7 text-center font-mono text-sm font-semibold text-charcoal"
            >
              {adults}
            </span>
            <button
              type="button"
              data-testid="adults-increment"
              aria-label="Increase adults"
              onClick={() => handleAdultsChange(1)}
              disabled={totalGuests >= maxParticipants}
              className="flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Plus className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-sand/60 pt-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-charcoal">Children</div>
            <div className="text-xs lg:text-[11px] text-slate">
              Ages 0–{activeVariant.priceRule.childMaxAge}
              {activeVariant.priceRule.freeUnderAge !== undefined
                ? ` · Free under ${activeVariant.priceRule.freeUnderAge}`
                : ""}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="children-decrement"
              aria-label="Decrease children"
              onClick={() => handleChildrenChange(-1)}
              disabled={children <= 0}
              className="flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Minus className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
            </button>
            <span
              data-testid="children-count"
              className="w-7 text-center font-mono text-sm font-semibold text-charcoal"
            >
              {children}
            </span>
            <button
              type="button"
              data-testid="children-increment"
              aria-label="Increase children"
              onClick={() => handleChildrenChange(1)}
              disabled={totalGuests >= maxParticipants}
              className="flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Plus className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {children > 0 && (
          <div className="border-t border-sand/60 pt-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
              Child Ages (for age-tier pricing)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {Array.from({ length: children }).map((_, idx) => (
                <label key={idx} className="block text-xs text-slate">
                  <span className="block mb-1">Child {idx + 1}</span>
                  <select
                    data-testid={`child-age-${idx}`}
                    value={childAges[idx] ?? 8}
                    onChange={(event) =>
                      handleChildAgeChange(idx, Number(event.target.value))
                    }
                    className="w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-linen px-2.5 py-2 lg:px-2 lg:py-1 text-base lg:text-xs font-medium text-charcoal"
                  >
                    {Array.from(
                      { length: activeVariant.priceRule.childMaxAge + 1 },
                      (__, age) => (
                        <option key={age} value={age}>
                          {age} yrs
                        </option>
                      ),
                    )}
                  </select>
                </label>
              ))}
            </div>
          </div>
        )}

        <p className="text-[11px] text-slate pt-0.5">
          Capacity: {minParticipants}–{maxParticipants} participants
        </p>

        {priceResult.capacityWarning && (
          <p
            role="alert"
            data-testid="booking-capacity-warning"
            className="rounded-[2px] border border-terracotta/40 bg-terracotta/10 px-2.5 py-1.5 text-xs font-medium text-terracotta-hover"
          >
            {priceResult.capacityWarning}
          </p>
        )}
      </div>

      {/* 6. Pickup Location Selector */}
      {pickupOptions.length > 0 && (
        <div>
          <label
            htmlFor="booking-pickup-select"
            className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate"
          >
            Pickup Location ({activeOption.cityName})
          </label>
          <select
            id="booking-pickup-select"
            data-testid="booking-pickup-select"
            value={selectedPickupId}
            onChange={(event) => setCustomPickupId(event.target.value)}
            className="mt-1.5 w-full min-h-[44px] lg:min-h-0 rounded-[3px] border border-sand bg-ivory px-3 py-2.5 lg:py-2 text-base lg:text-sm font-medium text-charcoal focus:border-mediterranean focus:outline-none"
          >
            {pickupOptions.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name} ({loc.pickupWindow})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 7. Optional Extras Checkboxes */}
      {tour.optionalExtras.length > 0 && (
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
            Optional Extras
          </span>
          <div className="mt-1.5 space-y-2">
            {tour.optionalExtras.map((extra) => {
              const checked = selectedExtraIds.includes(extra.id);
              return (
                <label
                  key={extra.id}
                  className={cn(
                    "flex min-h-[48px] items-start gap-3 rounded-[3px] border p-3 lg:p-2.5 text-xs transition-colors cursor-pointer",
                    checked
                      ? "border-mediterranean bg-mediterranean/5"
                      : "border-sand bg-ivory hover:bg-linen/50",
                  )}
                >
                  <input
                    type="checkbox"
                    data-testid={`extra-checkbox-${extra.id}`}
                    checked={checked}
                    onChange={() => toggleExtra(extra.id)}
                    className="mt-0.5 h-5 w-5 lg:h-4 lg:w-4 shrink-0 accent-terracotta rounded-[2px]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-charcoal text-[13px] lg:text-xs">
                        {extra.title}
                      </span>
                      <span className="font-mono font-semibold text-charcoal shrink-0">
                        +{formatPrice(extra.price, extra.currency)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs lg:text-[11px] text-slate leading-snug">
                      {extra.description}
                    </p>
                    <span className="mt-1 inline-block rounded-[2px] border border-sand bg-linen px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-slate">
                      {extra.pricingBasis === "per-person"
                        ? "Per person"
                        : "Per booking"}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* 8. Itemized Price Breakdown */}
      <div className="rounded-[3px] border border-sand bg-ivory p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs text-slate">
          <span>Pricing basis</span>
          <span className="font-medium text-charcoal">
            {PRICING_BASIS_LABEL[priceResult.basis]}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-charcoal">
          <span>
            {priceResult.basis === "per-person"
              ? `Base (${adults} adult${adults > 1 ? "s" : ""}${children > 0 ? `, ${priceResult.chargeableChildren} child` : ""}${priceResult.freeChildren > 0 ? `, ${priceResult.freeChildren} free` : ""})`
              : priceResult.basis === "on-request"
                ? "Base itinerary quote"
                : `Flat rate (${PRICING_BASIS_LABEL[priceResult.basis]})`}
          </span>
          <span
            data-testid="price-base-subtotal"
            className="font-mono font-medium shrink-0"
          >
            {priceResult.isOnRequest ||
            priceResult.baseTotal === null ||
            priceResult.baseTotal <= 0
              ? "Price on request"
              : formatPrice(priceResult.baseTotal, priceResult.currency)}
          </span>
        </div>

        {isFlatRateBasis && (
          <p className="text-[11px] text-slate leading-snug">
            Flat rate {PRICING_BASIS_LABEL[priceResult.basis]} (up to{" "}
            {maxParticipants} guests) — passenger count does not multiply base
            price.
          </p>
        )}

        {priceResult.extrasTotal > 0 && (
          <div className="flex items-center justify-between gap-2 text-xs text-charcoal">
            <span>Optional extras ({priceResult.extrasBreakdown.length})</span>
            <span
              data-testid="price-extras-subtotal"
              className="font-mono font-medium shrink-0"
            >
              {formatPrice(priceResult.extrasTotal, priceResult.currency)}
            </span>
          </div>
        )}

        {/* Total row inside body on desktop only (mobile sheet puts it in sticky footer) */}
        {!options.inMobileSheet && (
          <div className="flex items-baseline justify-between border-t border-sand pt-2.5">
            <span className="text-sm font-semibold text-charcoal">
              Estimated Total
            </span>
            <span
              data-testid="booking-total-price"
              className="font-serif text-xl font-semibold text-charcoal"
            >
              {priceResult.isOnRequest ||
              priceResult.total === null ||
              priceResult.total <= 0
                ? "Price on request"
                : formatPrice(priceResult.total, priceResult.currency)}
            </span>
          </div>
        )}

        {priceResult.isOnRequest ? (
          <p className="text-xs lg:text-[11px] text-mediterranean leading-snug">
            No upfront payment. Submit a quote request in this preview and our
            local Tunisia operator confirms availability and final pricing.
          </p>
        ) : (
          priceResult.deposit.amountDueNow !== null && (
            <p className="text-xs lg:text-[11px] text-slate leading-snug">
              {activeVariant.priceRule.depositPercentage}% deposit option
              available at checkout (
              <span className="font-mono text-charcoal">
                {formatPrice(
                  priceResult.deposit.amountDueNow,
                  priceResult.currency,
                  { showDecimals: true },
                )}
              </span>{" "}
              due now).
            </p>
          )
        )}
      </div>

      {/* 9. Primary CTA (Desktop sidebar only; mobile sheet has sticky footer CTA) */}
      {!options.inMobileSheet && (
        <Button
          variant="primary"
          size="lg"
          data-testid="booking-submit-btn"
          disabled={!canSubmitBooking}
          onClick={handleProceedToCheckout}
          className="w-full"
        >
          {priceResult.isOnRequest ? "Request Quote" : "Book Now"}
        </Button>
      )}

      <div className="flex items-start gap-2 text-xs lg:text-[11px] text-slate leading-relaxed">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-olive"
          strokeWidth={1.75}
        />
        <span>{cancellationSummary}</span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Configurator (>= 1024px) */}
      {isDesktop && (
        <aside
          aria-label="Excursion booking configurator"
          data-testid="desktop-booking-module"
          className="lg:sticky lg:top-24 rounded-[4px] border border-sand bg-linen p-5 sm:p-6"
        >
          {renderConfiguratorForm({ inMobileSheet: false })}
        </aside>
      )}

      {/* Mobile / Tablet Persistent Bottom Bar (< 1024px) */}
      {!isDesktop && (
        <div
          data-testid="mobile-booking-bar"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-sand bg-ivory/96 backdrop-blur-sm px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(36,39,35,0.06)]"
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                {isHeaderOnRequest ? (
                  <span className="font-serif text-lg font-semibold text-charcoal leading-tight">
                    Price on request
                  </span>
                ) : (
                  <>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                      From
                    </span>
                    <span className="font-serif text-lg font-semibold text-charcoal leading-tight">
                      {formatPrice(startingPrice.amount, startingPrice.currency)}
                    </span>
                    <span className="text-xs text-slate">
                      {PRICING_BASIS_LABEL[startingPrice.basis]}
                    </span>
                  </>
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate truncate">
                <MapPin
                  className="h-3 w-3 shrink-0 text-mediterranean"
                  strokeWidth={1.75}
                />
                <span className="truncate">
                  From {activeOption.cityName} · {availabilityHint}
                </span>
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              data-testid="mobile-booking-open-btn"
              onClick={() => setIsMobileSheetOpen(true)}
              className="shrink-0 min-h-[44px] px-4 text-xs sm:text-sm"
            >
              {priceResult.isOnRequest ? "Request Quote" : "Check availability"}
            </Button>
          </div>
        </div>
      )}

      {/* Accessible Mobile Bottom Sheet (auto-fullscreen on landscape / <=460px height) */}
      {!isDesktop && (
        <BottomSheet
          isOpen={isMobileSheetOpen}
          onClose={() => setIsMobileSheetOpen(false)}
          title={tour.title}
          description={`Configure departure from ${activeOption.cityName}`}
          closeLabel="Close booking configurator"
          dataTestId="mobile-booking-sheet"
          className="bg-linen"
          footer={
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-[0.07em] text-slate">
                  Estimated Total
                </div>
                <div
                  data-testid="booking-total-price"
                  className="font-serif text-xl font-semibold text-charcoal leading-tight truncate"
                >
                  {priceResult.isOnRequest ||
                  priceResult.total === null ||
                  priceResult.total <= 0
                    ? "Price on request"
                    : formatPrice(priceResult.total, priceResult.currency)}
                </div>
                <div className="text-[11px] text-slate truncate">
                  {adults}A{children > 0 ? ` + ${children}C` : ""} ·{" "}
                  {isFlatRateBasis
                    ? `Flat rate ${PRICING_BASIS_LABEL[priceResult.basis]}`
                    : PRICING_BASIS_LABEL[priceResult.basis]}
                </div>
              </div>

              <Button
                variant="primary"
                size="md"
                data-testid="booking-submit-btn"
                disabled={!canSubmitBooking}
                onClick={handleProceedToCheckout}
                className="shrink-0 min-h-[44px] px-5"
              >
                {priceResult.isOnRequest ? "Request Quote" : "Book Now"}
              </Button>
            </div>
          }
        >
          {renderConfiguratorForm({ inMobileSheet: true })}
        </BottomSheet>
      )}
    </>
  );
}

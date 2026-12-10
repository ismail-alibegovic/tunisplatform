"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SaveButton } from "@/components/ui/SaveButton";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  getNextAvailableDates,
  isDateAvailableForTour,
} from "@/lib/availability";
import { formatPrice } from "@/lib/currency";
import {
  calculateBookingPrice,
  getStartingPriceForTour,
} from "@/lib/pricing";
import { cn, formatDisplayDate, parseIsoDate, toIsoDateString } from "@/lib/utils";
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

  const mobileSheetCloseRef = useRef<HTMLButtonElement>(null);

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

  // Lock body scroll & focus close button when mobile sheet is open
  useEffect(() => {
    if (!isMobileSheetOpen || isDesktop) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      mobileSheetCloseRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsMobileSheetOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileSheetOpen, isDesktop]);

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

  const renderConfiguratorForm = () => (
    <div className="space-y-4">
      {/* Header summary */}
      <div className="border-b border-sand pb-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            {priceResult.isOnRequest ? (
              <p className="font-serif text-2xl font-semibold text-charcoal">
                Price on request
              </p>
            ) : (
              <div className="flex items-baseline gap-1.5">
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
            "Transparent local pricing · Instant draft confirmation"}
        </p>
      </div>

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
            className="w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-sm font-medium text-charcoal focus:border-mediterranean focus:outline-none"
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

              const unitPrice =
                variant.priceRule.basis === "on-request"
                  ? "On request"
                  : variant.priceRule.basis === "per-person"
                    ? `${formatPrice(variant.priceRule.adultPrice, variant.priceRule.currency)} / person`
                    : `${formatPrice(variant.priceRule.flatPrice, variant.priceRule.currency)} ${PRICING_BASIS_LABEL[variant.priceRule.basis]}`;

              return (
                <button
                  key={variant.id}
                  type="button"
                  data-testid={`booking-variant-${variant.id}`}
                  data-tour-type={variant.tourType}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectVariant(variant)}
                  className={cn(
                    "rounded-[3px] border px-3 py-2 text-left transition-colors cursor-pointer",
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
            className="mt-1.5 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-xs font-medium text-charcoal"
          >
            {activeVariant.title}
          </div>
        )}
      </div>

      {/* 3. Travel Date + Instant Availability Validation */}
      <div>
        <div className="flex items-center justify-between gap-2">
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
              "w-full rounded-[3px] border bg-ivory px-3 py-2 text-sm font-medium text-charcoal focus:outline-none",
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
              <span>{dateValidation.reason}</span>
            </div>
            {suggestedDates.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate">Next available:</span>
                {suggestedDates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCustomDate(d)}
                    className="rounded-[2px] border border-sand bg-ivory px-2 py-0.5 font-mono text-[11px] text-charcoal hover:border-mediterranean cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-olive">
            <Check className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Available on {formatDisplayDate(selectedDate)}</span>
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
            value={selectedTimeSlot}
            onChange={(event) => setCustomTimeSlot(event.target.value)}
            className="w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 font-mono text-xs sm:text-sm text-charcoal focus:border-mediterranean focus:outline-none"
          >
            <option value={activeOption.schedule.departureTime}>
              {activeOption.schedule.departureTime} departure · Return ~
              {activeOption.schedule.returnTime}
            </option>
          </select>
        </div>
      </div>

      {/* 5. Travellers: Adults, Children + Child Ages */}
      <div className="space-y-2.5 rounded-[3px] border border-sand bg-ivory p-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-charcoal">Adults</div>
            <div className="text-[11px] text-slate">
              Age {activeVariant.priceRule.childMaxAge + 1}+
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="adults-decrement"
              aria-label="Decrease adults"
              onClick={() => handleAdultsChange(-1)}
              disabled={adults <= 1}
              className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <span
              data-testid="adults-count"
              className="w-6 text-center font-mono text-sm font-semibold text-charcoal"
            >
              {adults}
            </span>
            <button
              type="button"
              data-testid="adults-increment"
              aria-label="Increase adults"
              onClick={() => handleAdultsChange(1)}
              disabled={totalGuests >= maxParticipants}
              className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-sand/60 pt-2.5">
          <div>
            <div className="text-sm font-medium text-charcoal">Children</div>
            <div className="text-[11px] text-slate">
              Ages 0–{activeVariant.priceRule.childMaxAge}
              {activeVariant.priceRule.freeUnderAge !== undefined
                ? ` · Free under ${activeVariant.priceRule.freeUnderAge}`
                : ""}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="children-decrement"
              aria-label="Decrease children"
              onClick={() => handleChildrenChange(-1)}
              disabled={children <= 0}
              className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <span
              data-testid="children-count"
              className="w-6 text-center font-mono text-sm font-semibold text-charcoal"
            >
              {children}
            </span>
            <button
              type="button"
              data-testid="children-increment"
              aria-label="Increase children"
              onClick={() => handleChildrenChange(1)}
              disabled={totalGuests >= maxParticipants}
              className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-sand bg-linen text-charcoal disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {children > 0 && (
          <div className="border-t border-sand/60 pt-2.5 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
              Child Ages (for age-tier pricing)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: children }).map((_, idx) => (
                <label key={idx} className="block text-xs text-slate">
                  <span className="block mb-1">Child {idx + 1}</span>
                  <select
                    data-testid={`child-age-${idx}`}
                    value={childAges[idx] ?? 8}
                    onChange={(event) =>
                      handleChildAgeChange(idx, Number(event.target.value))
                    }
                    className="w-full rounded-[3px] border border-sand bg-linen px-2 py-1 text-xs font-medium text-charcoal"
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
            className="mt-1.5 w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-xs sm:text-sm font-medium text-charcoal focus:border-mediterranean focus:outline-none"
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
                    "flex items-start gap-2.5 rounded-[3px] border p-2.5 text-xs transition-colors cursor-pointer",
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
                    className="mt-0.5 h-4 w-4 accent-terracotta rounded-[2px]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-charcoal">
                        {extra.title}
                      </span>
                      <span className="font-mono font-semibold text-charcoal shrink-0">
                        +{formatPrice(extra.price, extra.currency)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate leading-snug">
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

      {/* 8. Live Itemized Price Breakdown */}
      <div className="rounded-[3px] border border-sand bg-ivory p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs text-slate">
          <span>Pricing basis</span>
          <span className="font-medium text-charcoal">
            {PRICING_BASIS_LABEL[priceResult.basis]}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-charcoal">
          <span>
            {priceResult.basis === "per-person"
              ? `Base (${adults} adult${adults > 1 ? "s" : ""}${children > 0 ? `, ${priceResult.chargeableChildren} child` : ""}${priceResult.freeChildren > 0 ? `, ${priceResult.freeChildren} free` : ""})`
              : priceResult.basis === "on-request"
                ? "Base itinerary quote"
                : `Flat rate (${PRICING_BASIS_LABEL[priceResult.basis]})`}
          </span>
          <span data-testid="price-base-subtotal" className="font-mono font-medium">
            {priceResult.isOnRequest
              ? "On request"
              : formatPrice(priceResult.baseTotal, priceResult.currency)}
          </span>
        </div>

        {priceResult.extrasTotal > 0 && (
          <div className="flex items-center justify-between text-xs text-charcoal">
            <span>Optional extras ({priceResult.extrasBreakdown.length})</span>
            <span data-testid="price-extras-subtotal" className="font-mono font-medium">
              {formatPrice(priceResult.extrasTotal, priceResult.currency)}
            </span>
          </div>
        )}

        <div className="flex items-baseline justify-between border-t border-sand pt-2.5">
          <span className="text-sm font-semibold text-charcoal">
            Estimated Total
          </span>
          <span
            data-testid="booking-total-price"
            className="font-serif text-xl font-semibold text-charcoal"
          >
            {priceResult.isOnRequest
              ? "Price on request"
              : formatPrice(priceResult.total, priceResult.currency)}
          </span>
        </div>

        {priceResult.isOnRequest ? (
          <p className="text-[11px] text-mediterranean leading-snug">
            No upfront payment. Submit a quote request and our local concierge
            confirms availability and exact camp pricing.
          </p>
        ) : (
          priceResult.deposit.amountDueNow !== null && (
            <p className="text-[11px] text-slate leading-snug">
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

      {/* 9. Primary CTA */}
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

      <div className="flex items-start gap-2 text-[11px] text-slate leading-relaxed">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-olive"
          strokeWidth={1.75}
        />
        <span>{tour.cancellationPolicy}</span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Configurator */}
      {isDesktop ? (
        <aside
          aria-label="Excursion booking configurator"
          data-testid="desktop-booking-module"
          className="lg:sticky lg:top-24 rounded-[4px] border border-sand bg-linen p-5 sm:p-6"
        >
          {renderConfiguratorForm()}
        </aside>
      ) : (
        /* Mobile Inline Summary Card (opens accessible sheet) */
        <aside
          aria-label="Excursion booking summary"
          className="rounded-[4px] border border-sand bg-linen p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                From {activeOption.cityName}
              </p>
              <p className="mt-0.5 font-serif text-2xl font-semibold text-charcoal">
                {priceResult.isOnRequest
                  ? "Price on request"
                  : formatPrice(priceResult.total, priceResult.currency)}
              </p>
              <p className="mt-1 text-xs text-slate">
                {formatDisplayDate(selectedDate)} · {totalGuests} guest
                {totalGuests > 1 ? "s" : ""}
              </p>
            </div>
            <SaveButton
              slug={tour.slug}
              itemType="tour"
              itemTitle={tour.title}
              variant="outline"
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2 text-xs text-charcoal/85">
            <span className="inline-flex items-center gap-1 rounded-[2px] border border-sand bg-ivory px-2 py-1">
              <Calendar className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              <span>{selectedDate}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-[2px] border border-sand bg-ivory px-2 py-1">
              <Clock className="h-3.5 w-3.5 text-mediterranean" strokeWidth={1.75} />
              <span>{activeOption.schedule.departureTime}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-[2px] border border-sand bg-ivory px-2 py-1">
              <Users className="h-3.5 w-3.5 text-olive" strokeWidth={1.75} />
              <span>
                {adults}A{children > 0 ? ` + ${children}C` : ""}
              </span>
            </span>
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={() => setIsMobileSheetOpen(true)}
            className="mt-4 w-full"
          >
            {priceResult.isOnRequest
              ? "Configure & Request Quote"
              : "Configure Date & Book"}
          </Button>
        </aside>
      )}

      {/* Mobile Fixed Sticky Bottom Bar */}
      {!isDesktop && (
        <div
          data-testid="mobile-booking-bar"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-sand bg-ivory/95 backdrop-blur-sm px-4 py-3"
        >
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate">
                <MapPin className="h-3 w-3 text-mediterranean" strokeWidth={1.75} />
                <span className="truncate">From {activeOption.cityName}</span>
              </div>
              <div className="font-serif text-lg font-semibold text-charcoal leading-tight">
                {priceResult.isOnRequest
                  ? "Price on request"
                  : formatPrice(priceResult.total, priceResult.currency)}
                {!priceResult.isOnRequest && (
                  <span className="ml-1 font-sans text-[11px] font-normal text-slate">
                    total
                  </span>
                )}
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              data-testid="mobile-booking-open-btn"
              onClick={() => setIsMobileSheetOpen(true)}
              className="shrink-0"
            >
              {priceResult.isOnRequest ? "Request Quote" : "Book Now"}
            </Button>
          </div>
        </div>
      )}

      {/* Accessible Slide-Over Mobile Booking Sheet */}
      {!isDesktop && isMobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end"
          role="presentation"
        >
          <div
            className="fixed inset-0 bg-charcoal/55"
            aria-hidden="true"
            onClick={() => setIsMobileSheetOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Configure booking for ${tour.title}`}
            data-testid="mobile-booking-sheet"
            className="relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-[8px] border-t border-sand bg-linen p-5 pb-8 text-charcoal"
          >
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-sand pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                  Configure Excursion
                </p>
                <h2 className="font-serif text-lg font-medium text-charcoal line-clamp-1">
                  {tour.title}
                </h2>
              </div>
              <button
                ref={mobileSheetCloseRef}
                type="button"
                onClick={() => setIsMobileSheetOpen(false)}
                data-testid="mobile-booking-close-btn"
                aria-label="Close booking configurator"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-sand bg-ivory text-charcoal cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {renderConfiguratorForm()}
          </div>
        </div>
      )}
    </>
  );
}

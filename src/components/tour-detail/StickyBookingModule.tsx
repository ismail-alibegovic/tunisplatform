"use client";

import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  Car,
  Check,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import {
  formatActiveDuration,
  formatReturnTime,
  getCancellationSummary,
} from "@/components/tour-detail/tourDetailFormat";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { SaveButton } from "@/components/ui/SaveButton";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  getNextAvailableDates,
  isDateAvailableForTour,
  type AvailabilityStatus,
} from "@/lib/availability";
import { formatPrice } from "@/lib/currency";
import {
  formatAdultsCount,
  formatChildrenCount,
  formatDateLocalized,
  localizeAvailabilityResult,
  pluralizePl,
} from "@/lib/i18n/formatting";
import { calculateBookingPrice, validatePromoCode } from "@/lib/pricing";
import { quoteService } from "@/lib/services/quoteService";
import {
  getExperienceTierLabel,
  getPricingBasisLabel,
} from "@/lib/terminology";
import { cn, parseIsoDate, toIsoDateString } from "@/lib/utils";
import type {
  CheckoutDraft,
  DepartureHubSlug,
  PickupLocation,
  Tour,
  TourDepartureOption,
  TourVariant,
} from "@/types/domain";

export interface StickyBookingModuleProps {
  tour: Tour;
  activeCitySlug: DepartureHubSlug;
  onChangeCitySlug: (citySlug: DepartureHubSlug) => void;
  pickupLocationsByCity: Record<string, PickupLocation[]>;
  onVariantChange?: (variant: TourVariant) => void;
}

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
  onVariantChange,
}: StickyBookingModuleProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const bp = messages.tourDetail.bookingPanel;
  const promoMessages = messages.checkout.promo;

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
  const [isVipEnquiryMode, setIsVipEnquiryMode] = useState(false);

  const [customDate, setCustomDate] = useState<string | null>(null);
  const [customTimeSlot, setCustomTimeSlot] = useState<string | null>(null);
  const [adults, setAdults] = useState<number>(() =>
    Math.max(2, activeOption.variants[0]?.priceRule.minParticipants ?? 1),
  );
  const [children, setChildren] = useState<number>(0);
  const [childAges, setChildAges] = useState<number[]>([]);
  const [customPickupId, setCustomPickupId] = useState<string>("");
  const [hotelName, setHotelName] = useState<string>("");
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  // Promotional code state
  const [promoInput, setPromoInput] = useState<string>("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string>("");
  const [promoError, setPromoError] = useState<string | null>(null);

  // Dedicated VIP Experience Request modal state (when a tour/city has no fixed VIP variant)
  const [isVipModalOpen, setIsVipModalOpen] = useState(false);
  const [vipFirstName, setVipFirstName] = useState("");
  const [vipLastName, setVipLastName] = useState("");
  const [vipEmail, setVipEmail] = useState("");
  const [vipPhone, setVipPhone] = useState("");
  const [vipHotel, setVipHotel] = useState("");
  const [vipNotes, setVipNotes] = useState("");
  const [vipFormError, setVipFormError] = useState<string | null>(null);
  const [vipReceiptRef, setVipReceiptRef] = useState<string | null>(null);

  const hasNativeVipVariant = useMemo(
    () => activeOption.variants.some((v) => v.tourType === "private"),
    [activeOption.variants],
  );

  const effectiveVipEnquiryMode = isVipEnquiryMode && !hasNativeVipVariant;

  const activeVariant: TourVariant = useMemo(
    () =>
      activeOption.variants.find((v) => v.id === selectedVariantId) ??
      activeOption.variants.find((v) => v.tourType === selectedVariantType) ??
      activeOption.variants[0],
    [activeOption.variants, selectedVariantId, selectedVariantType],
  );

  useEffect(() => {
    onVariantChange?.(activeVariant);
  }, [activeVariant, onVariantChange]);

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

  const dateValidation = useMemo(() => {
    const raw = isDateAvailableForTour(
      tour,
      selectedDate,
      activeOption.citySlug,
      referenceDate,
    );
    return localizeAvailabilityResult(raw, locale, selectedDate);
  }, [tour, selectedDate, activeOption.citySlug, referenceDate, locale]);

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
        promoCode:
          !effectiveVipEnquiryMode && appliedPromoCode
            ? appliedPromoCode
            : undefined,
        tourDurationHours: activeOption.schedule.durationHours,
        tourDurationDays: activeOption.schedule.durationDays,
        locale,
      }),
    [
      activeVariant.priceRule,
      adults,
      children,
      childAges,
      selectedExtras,
      effectiveVipEnquiryMode,
      appliedPromoCode,
      activeOption.schedule.durationHours,
      activeOption.schedule.durationDays,
      locale,
    ],
  );

  const minParticipants = effectiveVipEnquiryMode
    ? 1
    : activeVariant.priceRule.minParticipants;
  const maxParticipants = effectiveVipEnquiryMode
    ? 12
    : activeVariant.priceRule.maxParticipants;
  const totalGuests = adults + children;

  const effectiveIsOnRequest =
    effectiveVipEnquiryMode || priceResult.isOnRequest;

  const canSubmitBooking = effectiveVipEnquiryMode
    ? dateValidation.available && totalGuests >= 1 && totalGuests <= 12
    : dateValidation.available &&
      !priceResult.capacityExceeded &&
      !priceResult.belowMinimumParticipants;

  const effectiveAvailabilityStatus: AvailabilityStatus =
    !dateValidation.available
      ? dateValidation.status
      : effectiveIsOnRequest
        ? "on-request"
        : dateValidation.status;

  const availabilityStatusMap: Record<AvailabilityStatus, string> = {
    available: messages.availability.available,
    "out-of-season": messages.availability.outOfSeason,
    "no-scheduled-departure": messages.availability.dayNotOperated,
    "on-request": messages.availability.onRequest,
    "to-be-confirmed": messages.availability.toBeConfirmed,
    "sold-out": messages.availability.soldOut,
  };

  const effectiveAvailabilityLabel =
    availabilityStatusMap[effectiveAvailabilityStatus];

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
    () => formatActiveDuration(tour, activeOption, locale),
    [tour, activeOption, locale],
  );

  const returnTimeDisplay = useMemo(
    () => formatReturnTime(activeOption.schedule.returnTime, locale),
    [activeOption.schedule.returnTime, locale],
  );

  const cancellationSummary = useMemo(
    () => getCancellationSummary(tour, locale),
    [tour, locale],
  );

  // Header unit price strictly reflects the currently selected Standard or VIP tier
  const activeUnitAmount = useMemo(() => {
    if (effectiveVipEnquiryMode || activeVariant.priceRule.basis === "on-request") {
      return null;
    }
    const amt =
      activeVariant.priceRule.basis === "per-person"
        ? activeVariant.priceRule.adultPrice
        : activeVariant.priceRule.flatPrice;
    return amt !== null && amt > 0 ? amt : null;
  }, [effectiveVipEnquiryMode, activeVariant]);

  const isHeaderOnRequest =
    effectiveIsOnRequest || activeUnitAmount === null || activeUnitAmount <= 0;

  const effectiveBasis = effectiveVipEnquiryMode
    ? ("on-request" as const)
    : priceResult.basis;

  const isFlatRateBasis =
    !effectiveVipEnquiryMode &&
    (priceResult.basis === "per-vehicle" || priceResult.basis === "per-group");

  const activeExperienceTierLabel = effectiveVipEnquiryMode
    ? messages.terminology.vipExperience
    : getExperienceTierLabel(activeVariant.tourType, locale);

  const isVipSelected =
    effectiveVipEnquiryMode || activeVariant.tourType === "private";

  const activeTransportNote = effectiveVipEnquiryMode
    ? isPl
      ? "Dedykowany pojazd i elastyczne godziny odbioru ustalane indywidualnie na zapytanie."
      : "Dedicated vehicle and tailored pickup timing confirmed by our operator on request."
    : activeVariant.vehicleLabel ??
      (tour.category === "mediterranean-coastal"
        ? isPl
          ? "Łódź wycieczkowa + transfer z hotelu"
          : "Marine vessel + hotel transfer"
        : isPl
          ? "Klimatyzowany pojazd wycieczkowy"
          : "Air-conditioned tour vehicle");

  const activeDiscount = !effectiveVipEnquiryMode ? priceResult.discount : null;

  const displayedPromoError =
    promoError ??
    (!effectiveVipEnquiryMode &&
    appliedPromoCode &&
    priceResult.promoValidation &&
    !priceResult.promoValidation.valid
      ? priceResult.promoValidation.reason
      : null);

  const handleApplyPromo = () => {
    const subtotalBeforeDiscount =
      priceResult.baseTotal !== null
        ? priceResult.baseTotal + priceResult.extrasTotal
        : null;

    const validation = validatePromoCode(promoInput, {
      isOnRequest: effectiveIsOnRequest,
      basePlusExtrasTotal: subtotalBeforeDiscount,
      tourDurationHours: activeOption.schedule.durationHours,
      tourDurationDays: activeOption.schedule.durationDays,
      locale,
    });

    if (!validation.valid) {
      setAppliedPromoCode("");
      setPromoError(validation.reason ?? promoMessages.invalidUnknown);
      return;
    }

    setPromoError(null);
    setAppliedPromoCode(validation.code);
    setPromoInput(validation.code);
  };

  const handleRemovePromo = () => {
    setAppliedPromoCode("");
    setPromoInput("");
    setPromoError(null);
  };

  const handleSelectVariant = (variant: TourVariant) => {
    setIsVipEnquiryMode(false);
    setPromoError(null);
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

  const handleSelectVipEnquiry = () => {
    setIsVipEnquiryMode(true);
    setPromoError(null);
    setSelectedVariantType("private");
    if (adults + children > 12) {
      setAdults(2);
      setChildren(0);
      setChildAges([]);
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

    if (effectiveVipEnquiryMode) {
      setVipFormError(null);
      setVipReceiptRef(null);
      if (!vipHotel && hotelName.trim()) {
        setVipHotel(hotelName.trim());
      }
      setIsMobileSheetOpen(false);
      setIsVipModalOpen(true);
      return;
    }

    const trimmedHotel = hotelName.trim();

    const draft: CheckoutDraft = {
      countrySlug: tour.countrySlug ?? "tunisia",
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
      pickupHotel: trimmedHotel,
      hotelName: trimmedHotel || undefined,
      promoCode: activeDiscount?.code,
      discountAmount: activeDiscount?.amount,
      discountLabel: activeDiscount?.label,
      paymentMode: priceResult.isOnRequest ? "pay-later" : "deposit",
      specialRequests: "",
      locale,
      experienceTierLabel: getExperienceTierLabel(activeVariant.tourType, locale),
      updatedAt: new Date().toISOString(),
    };

    setCheckoutDraft(draft);
    setIsMobileSheetOpen(false);
    router.push(`/${locale}/checkout`);
  };

  const handleVipEnquirySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setVipFormError(null);

    if (!vipFirstName.trim() || !vipLastName.trim()) {
      setVipFormError(
        isPl
          ? "Podaj imię i nazwisko osoby kontaktowej."
          : "Please enter your first and last name.",
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(vipEmail.trim())) {
      setVipFormError(messages.checkout.validation.emailInvalid);
      return;
    }
    if (vipPhone.trim().length < 6) {
      setVipFormError(messages.checkout.validation.phoneRequired);
      return;
    }

    const selectedPickupLoc = pickupOptions.find(
      (loc) => loc.id === selectedPickupId,
    );
    const pickupContext = selectedPickupLoc
      ? `${selectedPickupLoc.name} (${selectedPickupLoc.pickupWindow})`
      : activeOption.cityName;

    try {
      const created = quoteService.submitCustomTripRequest({
        countrySlug: tour.countrySlug ?? "tunisia",
        departureCitySlug: activeOption.citySlug,
        preferredStartDate: selectedDate,
        durationDays: activeOption.schedule.durationDays,
        adults,
        children,
        preferredStyle: "private-standard",
        interests: [tour.category],
        selectedTourSlugs: [tour.slug],
        budgetBand: "comfort",
        pickupHotel: vipHotel.trim() || hotelName.trim() || pickupContext,
        leadTraveller: {
          firstName: vipFirstName.trim(),
          lastName: vipLastName.trim(),
          email: vipEmail.trim(),
          phone: vipPhone.trim(),
          type: "adult",
        },
        notes: `[${activeExperienceTierLabel}] ${tour.title} · ${activeOption.cityName} · ${selectedDate}${
          vipNotes.trim() ? ` · ${vipNotes.trim()}` : ""
        }`,
        locale,
      });
      setVipReceiptRef(created.reference ?? "ADQ-PREVIEW");
    } catch (error) {
      setVipFormError(
        error instanceof Error
          ? error.message
          : isPl
            ? "Nie udało się zapisać zapytania. Sprawdź dane i spróbuj ponownie."
            : "Could not save your VIP request. Please check your details and try again.",
      );
    }
  };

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

  const primaryCtaLabel =
    isVipSelected && effectiveIsOnRequest
      ? bp.requestVipQuote
      : effectiveIsOnRequest
        ? messages.common.requestQuote
        : bp.reserveNow;

  const standardTierDesc = isPl
    ? "Weź udział w wycieczce grupowej i odkrywaj Tunezję razem z innymi podróżnymi."
    : "Join a shared excursion and discover Tunisia together with other travellers.";

  const vipTierDesc = isPl
    ? "Skorzystaj z bardziej indywidualnej formy zwiedzania, dopasowanej do Twoich oczekiwań."
    : "Enjoy a more personal experience with arrangements tailored to your preferences.";

  const renderConfiguratorForm = (options: { inMobileSheet: boolean }) => (
    <div
      className="space-y-4"
      onFocusCapture={
        options.inMobileSheet ? handleSheetFocusCapture : undefined
      }
    >
      {/* Header summary (desktop sidebar; mobile sheet has its own header) */}
      {!options.inMobileSheet && (
        <div className="border-b border-sand pb-4">
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              {isHeaderOnRequest ? (
                <p className="font-serif text-[1.85rem] font-normal text-ink leading-tight">
                  {messages.terminology.priceOnRequest}
                </p>
              ) : (
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol">
                    {messages.pricing.from}
                  </span>
                  <span className="font-serif text-[2rem] font-normal text-ink leading-none">
                    {formatPrice(
                      activeUnitAmount,
                      activeVariant.priceRule.currency,
                      { locale },
                    )}
                  </span>
                  <span className="text-xs text-slate">
                    {getPricingBasisLabel(activeVariant.priceRule.basis, locale)}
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

          <p className="mt-2 text-xs text-slate leading-relaxed">
            {effectiveVipEnquiryMode
              ? isPl
                ? "Indywidualna wycena Wycieczki VIP na zapytanie."
                : "Tailored VIP Experience quote confirmed by our local operator."
              : activeVariant.priceRule.priceNote ||
                (priceResult.isOnRequest
                  ? isPl
                    ? "Wycena potwierdzana przez lokalnego organizatora w Tunezji."
                    : "Quote confirmed by our local Tunisia operator."
                  : isPl
                    ? "Ceny orientacyjne · Ostateczny harmonogram potwierdza organizator."
                    : "Illustrative pricing · Final schedule confirmed by operator.")}
          </p>
        </div>
      )}

      {/* 1. Departure City Selector */}
      <div>
        <label
          htmlFor="booking-city-select"
          className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol"
        >
          {bp.selectDepartureCity}
        </label>
        <div className="relative mt-1.5">
          <select
            id="booking-city-select"
            data-testid="booking-city-select"
            value={activeOption.citySlug}
            onChange={(event) =>
              onChangeCitySlug(event.target.value as DepartureHubSlug)
            }
            className="w-full min-h-[44px] lg:min-h-0 rounded-[2px] border border-sand bg-ivory px-3 py-2.5 lg:py-2 text-base lg:text-sm font-medium text-ink focus:border-petrol focus:outline-none"
          >
            {availableOptions.map((opt) => (
              <option key={opt.citySlug} value={opt.citySlug}>
                {opt.cityName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Standard vs VIP Experience Selector */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol">
            {messages.terminology.standardOrVip}
          </span>
          {!hasNativeVipVariant && (
            <span className="font-mono text-[10px] font-medium text-petrol">
              {isPl ? "VIP na zapytanie" : "VIP on request"}
            </span>
          )}
        </div>

        <div className="mt-1.5 grid grid-cols-1 gap-2">
          {activeOption.variants.map((variant) => {
            const isSelected =
              !effectiveVipEnquiryMode && variant.id === activeVariant.id;
            const sameTypeCount = activeOption.variants.filter(
              (v) => v.tourType === variant.tourType,
            ).length;
            const tierTitle = getExperienceTierLabel(variant.tourType, locale);
            const shortLabel =
              sameTypeCount === 1
                ? tierTitle
                : `${tierTitle} · ${variant.title.split("(")[0].trim()}`;

            const tierDescription =
              variant.tourType === "private" ? vipTierDesc : standardTierDesc;

            const candidateUnitAmount =
              variant.priceRule.basis === "per-person"
                ? variant.priceRule.adultPrice
                : variant.priceRule.flatPrice;

            const unitPrice =
              variant.priceRule.basis === "on-request" ||
              candidateUnitAmount === null ||
              candidateUnitAmount <= 0
                ? messages.terminology.priceOnRequest
                : `${formatPrice(
                    candidateUnitAmount,
                    variant.priceRule.currency,
                    { locale },
                  )} ${getPricingBasisLabel(variant.priceRule.basis, locale)}`;

            return (
              <button
                key={variant.id}
                type="button"
                data-testid={`booking-variant-${variant.id}`}
                data-tour-type={variant.tourType}
                aria-pressed={isSelected}
                onClick={() => handleSelectVariant(variant)}
                className={cn(
                  "min-h-[48px] rounded-[2px] border px-3 py-2.5 text-left transition-colors cursor-pointer",
                  isSelected
                    ? variant.tourType === "private"
                      ? "border-petrol bg-petrol text-ivory"
                      : "border-terracotta bg-ivory ring-1 ring-terracotta text-ink"
                    : "border-sand bg-ivory text-ink/85 hover:border-petrol/40",
                )}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-semibold",
                      isSelected && variant.tourType === "private"
                        ? "text-ivory"
                        : "text-ink",
                    )}
                  >
                    {variant.tourType === "private" && (
                      <Sparkles
                        className={cn(
                          "h-3.5 w-3.5 shrink-0",
                          isSelected ? "text-aqua" : "text-petrol",
                        )}
                        strokeWidth={1.75}
                      />
                    )}
                    <span>{shortLabel}</span>
                  </span>
                  <span
                    className={cn(
                      "font-mono text-[11px] font-semibold shrink-0",
                      isSelected && variant.tourType === "private"
                        ? "text-aqua"
                        : "text-ink",
                    )}
                  >
                    {unitPrice}
                  </span>
                </div>
                <p
                  className={cn(
                    "mt-1 text-[11px] leading-snug",
                    isSelected && variant.tourType === "private"
                      ? "text-ivory/80"
                      : "text-slate",
                  )}
                >
                  {tierDescription}
                </p>
              </button>
            );
          })}

          {!hasNativeVipVariant && (
            <button
              type="button"
              data-testid="booking-variant-vip-enquiry"
              data-tour-type="private"
              aria-pressed={effectiveVipEnquiryMode}
              onClick={handleSelectVipEnquiry}
              className={cn(
                "min-h-[48px] rounded-[2px] border px-3 py-2.5 text-left transition-colors cursor-pointer",
                effectiveVipEnquiryMode
                  ? "border-petrol bg-petrol text-ivory"
                  : "border-sand bg-ivory text-ink/85 hover:border-petrol/40",
              )}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs font-semibold",
                    effectiveVipEnquiryMode ? "text-ivory" : "text-ink",
                  )}
                >
                  <Sparkles
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      effectiveVipEnquiryMode ? "text-aqua" : "text-petrol",
                    )}
                    strokeWidth={1.75}
                  />
                  <span>{messages.terminology.vipExperience}</span>
                </span>
                <span
                  className={cn(
                    "font-mono text-[11px] font-semibold shrink-0",
                    effectiveVipEnquiryMode ? "text-aqua" : "text-petrol",
                  )}
                >
                  {messages.terminology.priceOnRequest}
                </span>
              </div>
              <p
                className={cn(
                  "mt-1 text-[11px] leading-snug",
                  effectiveVipEnquiryMode ? "text-ivory/80" : "text-slate",
                )}
              >
                {vipTierDesc}
              </p>
            </button>
          )}
        </div>

        {/* Dynamic transport & arrangement note for the active tier */}
        <div className="mt-2 flex items-start gap-2 rounded-[2px] border border-sand/80 bg-ivory/85 px-2.5 py-2 text-[11px] text-slate leading-snug">
          <Car
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-petrol"
            strokeWidth={1.75}
          />
          <div className="min-w-0">
            <span className="font-semibold text-ink">
              {activeExperienceTierLabel}:
            </span>{" "}
            <span>{activeTransportNote}</span>
          </div>
        </div>
      </div>

      {/* 3. Travel Date + Canonical Availability Status */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="booking-date-input"
            className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol"
          >
            {bp.selectDate}
          </label>
          {isDemoSeasonFallback && activeOption.availability.seasonStart && (
            <span className="font-mono text-[10px] text-petrol">
              {isPl ? "Sezon" : "Season"} {activeOption.availability.seasonStart}{" "}
              – {activeOption.availability.seasonEnd}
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
              "w-full min-h-[44px] lg:min-h-0 rounded-[2px] border bg-ivory px-3 py-2.5 lg:py-2 text-base lg:text-sm font-medium text-ink focus:outline-none",
              dateValidation.available
                ? "border-sand focus:border-petrol"
                : "border-terracotta bg-terracotta/5",
            )}
          />
        </div>

        {!dateValidation.available ? (
          <div
            role="alert"
            data-testid="booking-availability-error"
            className="mt-2 rounded-[2px] border border-terracotta/50 bg-terracotta/10 p-3 text-xs text-ink"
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
                  <p className="font-normal text-[11px] text-ink/85">
                    {availabilityDetail}
                  </p>
                )}
              </div>
            </div>
            {suggestedDates.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate">
                  {bp.nextAvailableDates}:
                </span>
                {suggestedDates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCustomDate(d)}
                    className="inline-flex min-h-[44px] lg:min-h-0 items-center rounded-[2px] border border-sand bg-ivory px-3 py-2 lg:px-2 lg:py-0.5 font-mono text-xs lg:text-[11px] text-ink hover:border-petrol cursor-pointer"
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
                : "text-petrol",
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
                · {formatDateLocalized(selectedDate, locale)}
              </span>
            </span>
          </p>
        )}
      </div>

      {/* 4. Departure Time Selector */}
      <div>
        <label
          htmlFor="booking-time-select"
          className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol"
        >
          {isPl ? "Godziny wyjazdu i powrotu" : "Departure Schedule"}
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
            className="w-full min-h-[44px] lg:min-h-0 rounded-[2px] border border-sand bg-ivory px-3 py-2.5 lg:py-2 font-mono text-base lg:text-xs text-ink focus:border-petrol focus:outline-none"
          >
            <option value={activeOption.schedule.departureTime}>
              {activeOption.schedule.departureTime} → {returnTimeDisplay} (
              {activeDurationLabel})
            </option>
          </select>
        </div>
      </div>

      {/* 5. Travellers: Adults, Children + Child Ages (44x44 steppers on mobile) */}
      <div className="space-y-3 rounded-[2px] border border-sand bg-ivory p-3.5 lg:p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-medium text-ink">{bp.adults}</div>
            <div className="text-xs lg:text-[11px] text-slate">
              {isPl
                ? `${activeVariant.priceRule.childMaxAge + 1}+ lat`
                : `Age ${activeVariant.priceRule.childMaxAge + 1}+`}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="adults-decrement"
              aria-label={
                isPl ? "Zmniejsz liczbę dorosłych" : "Decrease adults"
              }
              onClick={() => handleAdultsChange(-1)}
              disabled={adults <= 1}
              className="flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-[2px] border border-sand bg-limestone text-ink disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Minus className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
            </button>
            <span
              data-testid="adults-count"
              className="w-7 text-center font-mono text-sm font-semibold text-ink"
            >
              {adults}
            </span>
            <button
              type="button"
              data-testid="adults-increment"
              aria-label={isPl ? "Zwiększ liczbę dorosłych" : "Increase adults"}
              onClick={() => handleAdultsChange(1)}
              disabled={totalGuests >= maxParticipants}
              className="flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-[2px] border border-sand bg-limestone text-ink disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Plus className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-sand/60 pt-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-ink">{bp.children}</div>
            <div className="text-xs lg:text-[11px] text-slate">
              {isPl
                ? `Wiek 0–${activeVariant.priceRule.childMaxAge}`
                : `Ages 0–${activeVariant.priceRule.childMaxAge}`}
              {activeVariant.priceRule.freeUnderAge !== undefined
                ? isPl
                  ? ` · Gratis poniżej ${activeVariant.priceRule.freeUnderAge} lat`
                  : ` · Free under ${activeVariant.priceRule.freeUnderAge}`
                : ""}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="children-decrement"
              aria-label={isPl ? "Zmniejsz liczbę dzieci" : "Decrease children"}
              onClick={() => handleChildrenChange(-1)}
              disabled={children <= 0}
              className="flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-[2px] border border-sand bg-limestone text-ink disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Minus className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
            </button>
            <span
              data-testid="children-count"
              className="w-7 text-center font-mono text-sm font-semibold text-ink"
            >
              {children}
            </span>
            <button
              type="button"
              data-testid="children-increment"
              aria-label={isPl ? "Zwiększ liczbę dzieci" : "Increase children"}
              onClick={() => handleChildrenChange(1)}
              disabled={totalGuests >= maxParticipants}
              className="flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-[2px] border border-sand bg-limestone text-ink disabled:opacity-40 hover:bg-linen-deep cursor-pointer"
            >
              <Plus className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {children > 0 && (
          <div className="border-t border-sand/60 pt-3 space-y-2">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-slate">
              {isPl
                ? "Wiek dzieci (do wyliczenia zniżek)"
                : "Child Ages (for age-tier pricing)"}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {Array.from({ length: children }).map((_, idx) => (
                <label key={idx} className="block text-xs text-slate">
                  <span className="block mb-1">
                    {isPl ? `Dziecko ${idx + 1}` : `Child ${idx + 1}`}
                  </span>
                  <select
                    data-testid={`child-age-${idx}`}
                    value={childAges[idx] ?? 8}
                    onChange={(event) =>
                      handleChildAgeChange(idx, Number(event.target.value))
                    }
                    className="w-full min-h-[44px] lg:min-h-0 rounded-[2px] border border-sand bg-limestone px-2.5 py-2 lg:px-2 lg:py-1 text-base lg:text-xs font-medium text-ink"
                  >
                    {Array.from(
                      { length: activeVariant.priceRule.childMaxAge + 1 },
                      (__, age) => (
                        <option key={age} value={age}>
                          {isPl
                            ? `${age} ${pluralizePl(age, "rok", "lata", "lat")}`
                            : `${age} yrs`}
                        </option>
                      ),
                    )}
                  </select>
                </label>
              ))}
            </div>
          </div>
        )}

        <p className="font-mono text-[11px] text-slate pt-0.5">
          {isPl
            ? `Limit miejsc (${activeExperienceTierLabel}): ${minParticipants}–${maxParticipants} osób`
            : `Capacity (${activeExperienceTierLabel}): ${minParticipants}–${maxParticipants} guests`}
        </p>

        {!effectiveVipEnquiryMode && priceResult.capacityWarning && (
          <p
            role="alert"
            data-testid="booking-capacity-warning"
            className="rounded-[2px] border border-terracotta/40 bg-terracotta/10 px-2.5 py-1.5 text-xs font-medium text-terracotta-hover"
          >
            {priceResult.capacityWarning}
          </p>
        )}
      </div>

      {/* 6. Hotel Name Input & Pickup Location Selector */}
      <div className="space-y-3">
        <div>
          <label
            htmlFor="booking-hotel-input"
            className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol"
          >
            {messages.checkout.hotelLabel}
          </label>
          <div className="relative mt-1.5">
            <Building2
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate/80"
              strokeWidth={1.75}
            />
            <input
              id="booking-hotel-input"
              data-testid="booking-hotel-input"
              type="text"
              value={hotelName}
              onChange={(event) => setHotelName(event.target.value)}
              placeholder={messages.checkout.hotelPlaceholder}
              className="w-full min-h-[44px] lg:min-h-0 rounded-[2px] border border-sand bg-ivory pl-9 pr-3 py-2.5 lg:py-2 text-base lg:text-sm text-ink placeholder:text-slate/60 focus:border-petrol focus:outline-none"
            />
          </div>
        </div>

        {pickupOptions.length > 0 && (
          <div>
            <label
              htmlFor="booking-pickup-select"
              className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol"
            >
              {isPl
                ? `Strefa odbioru (${activeOption.cityName})`
                : `Pickup Location (${activeOption.cityName})`}
            </label>
            <select
              id="booking-pickup-select"
              data-testid="booking-pickup-select"
              value={selectedPickupId}
              onChange={(event) => setCustomPickupId(event.target.value)}
              className="mt-1.5 w-full min-h-[44px] lg:min-h-0 rounded-[2px] border border-sand bg-ivory px-3 py-2.5 lg:py-2 text-base lg:text-sm font-medium text-ink focus:border-petrol focus:outline-none"
            >
              {pickupOptions.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.pickupWindow})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 7. Optional Extras Checkboxes */}
      {tour.optionalExtras.length > 0 && (
        <div>
          <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol">
            {bp.optionalExtras}
          </span>
          <div className="mt-1.5 space-y-2">
            {tour.optionalExtras.map((extra) => {
              const checked = selectedExtraIds.includes(extra.id);
              return (
                <label
                  key={extra.id}
                  className={cn(
                    "flex min-h-[48px] items-start gap-3 rounded-[2px] border p-3 lg:p-2.5 text-xs transition-colors cursor-pointer",
                    checked
                      ? "border-petrol bg-petrol/5"
                      : "border-sand bg-ivory hover:bg-limestone/60",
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
                      <span className="font-semibold text-ink text-[13px] lg:text-xs">
                        {extra.title}
                      </span>
                      <span className="font-mono font-semibold text-ink shrink-0">
                        +{formatPrice(extra.price, extra.currency, { locale })}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs lg:text-[11px] text-slate leading-snug">
                      {extra.description}
                    </p>
                    <span className="mt-1 inline-block rounded-[2px] border border-sand bg-limestone px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-slate">
                      {extra.pricingBasis === "per-person"
                        ? messages.terminology.perPerson
                        : isPl
                          ? "za rezerwację"
                          : "Per booking"}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* 8. Promotional Code / Discount Control */}
      <div className="rounded-[2px] border border-sand bg-ivory p-3.5 lg:p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="booking-promo-input"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol"
          >
            <Tag className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
            <span>{promoMessages.label}</span>
          </label>
          {activeDiscount && (
            <button
              type="button"
              data-testid="booking-promo-remove"
              onClick={handleRemovePromo}
              className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-terracotta-hover hover:text-ink cursor-pointer"
            >
              <X className="h-3 w-3" strokeWidth={2} />
              <span>{promoMessages.removeBtn}</span>
            </button>
          )}
        </div>

        <div className="flex items-stretch gap-2">
          <input
            id="booking-promo-input"
            data-testid="booking-promo-input"
            type="text"
            value={promoInput}
            onChange={(event) => {
              setPromoInput(event.target.value);
              if (promoError) setPromoError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleApplyPromo();
              }
            }}
            placeholder={promoMessages.placeholder}
            aria-invalid={Boolean(displayedPromoError)}
            className="min-w-0 flex-1 min-h-[44px] lg:min-h-[38px] rounded-[2px] border border-sand bg-ivory px-3 py-2 font-mono text-sm lg:text-xs uppercase tracking-[0.06em] text-ink placeholder:normal-case placeholder:tracking-normal placeholder:font-sans placeholder:text-slate/60 focus:border-petrol focus:outline-none"
          />
          <Button
            type="button"
            variant="petrol"
            size="sm"
            data-testid="booking-promo-apply"
            onClick={handleApplyPromo}
            className="shrink-0 min-h-[44px] lg:min-h-[38px] px-3.5"
          >
            {promoMessages.applyBtn}
          </Button>
        </div>

        {activeDiscount && (
          <div className="flex items-center justify-between gap-2 rounded-[2px] border border-olive/35 bg-olive/10 px-2.5 py-1.5 text-xs text-olive">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>
                {promoMessages.appliedNote}:{" "}
                <strong className="font-mono">{activeDiscount.code}</strong>
              </span>
            </span>
            <span className="font-mono text-[11px] font-semibold">
              {activeDiscount.label}
            </span>
          </div>
        )}

        {displayedPromoError && (
          <p
            role="alert"
            data-testid="booking-promo-error"
            className="flex items-start gap-1.5 text-xs text-terracotta-hover leading-snug"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              strokeWidth={1.75}
            />
            <span>{displayedPromoError}</span>
          </p>
        )}

        {!activeDiscount && !displayedPromoError && (
          <p className="text-[11px] text-slate leading-snug">
            {promoMessages.hint}
          </p>
        )}
      </div>

      {/* 9. Itemized Price Breakdown */}
      <div className="rounded-[2px] border border-sand bg-ivory p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-slate">
          <span>{isPl ? "Wybrany format" : "Experience tier"}</span>
          <span className="font-medium text-ink text-right">
            {activeExperienceTierLabel}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-slate">
          <span>{isPl ? "Sposób wyceny" : "Pricing basis"}</span>
          <span className="font-medium text-ink text-right">
            {getPricingBasisLabel(effectiveBasis, locale)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-ink">
          <span>
            {effectiveBasis === "per-person"
              ? isPl
                ? `Cena bazowa (${formatAdultsCount(adults, "pl")}${
                    children > 0
                      ? `, ${formatChildrenCount(priceResult.chargeableChildren, "pl")}`
                      : ""
                  }${
                    priceResult.freeChildren > 0
                      ? `, ${priceResult.freeChildren} gratis`
                      : ""
                  })`
                : `Base (${formatAdultsCount(adults, "en")}${
                    children > 0
                      ? `, ${priceResult.chargeableChildren} child`
                      : ""
                  }${
                    priceResult.freeChildren > 0
                      ? `, ${priceResult.freeChildren} free`
                      : ""
                  })`
              : effectiveBasis === "on-request"
                ? isPl
                  ? "Wycena programu VIP"
                  : "VIP itinerary quote"
                : isPl
                  ? `Stała stawka (${getPricingBasisLabel(effectiveBasis, "pl")})`
                  : `Flat rate (${getPricingBasisLabel(effectiveBasis, "en")})`}
          </span>
          <span
            data-testid="price-base-subtotal"
            className="font-mono font-medium shrink-0"
          >
            {effectiveIsOnRequest ||
            priceResult.baseTotal === null ||
            priceResult.baseTotal <= 0
              ? messages.terminology.priceOnRequest
              : formatPrice(priceResult.baseTotal, priceResult.currency, {
                  locale,
                })}
          </span>
        </div>

        {isFlatRateBasis && (
          <p className="text-[11px] text-slate leading-snug">
            {isPl
              ? `Stała stawka ${getPricingBasisLabel(effectiveBasis, "pl")} (maks. ${maxParticipants} os.) — liczba uczestników nie mnoży ceny bazowej.`
              : `Flat rate ${getPricingBasisLabel(effectiveBasis, "en")} (up to ${maxParticipants} guests) — passenger count does not multiply base price.`}
          </p>
        )}

        {!effectiveVipEnquiryMode && priceResult.extrasTotal > 0 && (
          <div className="flex items-center justify-between gap-2 text-xs text-ink">
            <span>
              {bp.optionalExtras} ({priceResult.extrasBreakdown.length})
            </span>
            <span
              data-testid="price-extras-subtotal"
              className="font-mono font-medium shrink-0"
            >
              {formatPrice(priceResult.extrasTotal, priceResult.currency, {
                locale,
              })}
            </span>
          </div>
        )}

        {activeDiscount && activeDiscount.amount > 0 && (
          <div
            data-testid="booking-discount-row"
            className="flex items-center justify-between gap-2 text-xs font-medium text-olive"
          >
            <span>
              {promoMessages.discountLabel} · {activeDiscount.label}
            </span>
            <span className="font-mono font-semibold shrink-0">
              -
              {formatPrice(activeDiscount.amount, priceResult.currency, {
                showDecimals: activeDiscount.amount % 1 !== 0,
                locale,
              })}
            </span>
          </div>
        )}

        {/* Total row inside body on desktop only (mobile sheet puts it in sticky footer) */}
        {!options.inMobileSheet && (
          <div className="flex items-baseline justify-between gap-2 border-t border-sand pt-2.5">
            <span className="text-sm font-semibold text-ink">
              {bp.totalLabel}
            </span>
            <span
              data-testid="booking-total-price"
              className="font-serif text-[1.6rem] font-normal text-ink text-right leading-none"
            >
              {effectiveIsOnRequest ||
              priceResult.total === null ||
              priceResult.total <= 0
                ? messages.terminology.priceOnRequest
                : formatPrice(priceResult.total, priceResult.currency, {
                    showDecimals: priceResult.total % 1 !== 0,
                    locale,
                  })}
            </span>
          </div>
        )}

        {effectiveIsOnRequest ? (
          <p className="text-xs lg:text-[11px] text-petrol leading-snug">
            {bp.priceOnRequestNote}
          </p>
        ) : (
          priceResult.deposit.amountDueNow !== null && (
            <p className="text-xs lg:text-[11px] text-slate leading-snug">
              {isPl ? (
                <>
                  Możliwość wpłaty zaliczki{" "}
                  {activeVariant.priceRule.depositPercentage}% (
                  <span className="font-mono text-ink">
                    {formatPrice(
                      priceResult.deposit.amountDueNow,
                      priceResult.currency,
                      { showDecimals: true, locale },
                    )}
                  </span>{" "}
                  teraz).
                </>
              ) : (
                <>
                  {activeVariant.priceRule.depositPercentage}% deposit option
                  available at checkout (
                  <span className="font-mono text-ink">
                    {formatPrice(
                      priceResult.deposit.amountDueNow,
                      priceResult.currency,
                      { showDecimals: true, locale },
                    )}
                  </span>{" "}
                  due now).
                </>
              )}
            </p>
          )
        )}
      </div>

      {/* 10. Primary CTA (Desktop sidebar only; mobile sheet has sticky footer CTA) */}
      {!options.inMobileSheet && (
        <Button
          variant="primary"
          size="lg"
          data-testid="booking-submit-btn"
          disabled={!canSubmitBooking}
          onClick={handleProceedToCheckout}
          className="w-full"
        >
          {primaryCtaLabel}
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
          aria-label={
            isPl
              ? "Konfigurator rezerwacji wycieczki"
              : "Excursion booking configurator"
          }
          data-testid="desktop-booking-module"
          className="lg:sticky lg:top-24 rounded-[2px] border border-sand border-t-2 border-t-petrol bg-limestone/85 p-5 sm:p-6"
        >
          {renderConfiguratorForm({ inMobileSheet: false })}
        </aside>
      )}

      {/* Mobile / Tablet Persistent Bottom Bar (< 1024px) */}
      {!isDesktop && (
        <div
          data-testid="mobile-booking-bar"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-sand bg-ivory/96 backdrop-blur-sm px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(4,42,48,0.08)]"
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                {isHeaderOnRequest ? (
                  <span className="font-serif text-lg font-normal text-ink leading-tight">
                    {messages.terminology.priceOnRequest}
                  </span>
                ) : (
                  <>
                    <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-petrol">
                      {messages.pricing.from}
                    </span>
                    <span className="font-serif text-xl font-normal text-ink leading-tight">
                      {formatPrice(
                        activeUnitAmount,
                        activeVariant.priceRule.currency,
                        { locale },
                      )}
                    </span>
                    <span className="text-xs text-slate">
                      {getPricingBasisLabel(
                        activeVariant.priceRule.basis,
                        locale,
                      )}
                    </span>
                  </>
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate truncate">
                <MapPin
                  className="h-3 w-3 shrink-0 text-petrol"
                  strokeWidth={1.75}
                />
                <span className="truncate">
                  {isPl
                    ? `Z: ${activeOption.cityName}`
                    : `From ${activeOption.cityName}`}{" "}
                  · {effectiveAvailabilityLabel}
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
              {effectiveIsOnRequest
                ? isVipSelected
                  ? bp.requestVipQuote
                  : messages.common.requestQuote
                : bp.checkAvailability}
            </Button>
          </div>
        </div>
      )}

      {/* Accessible Mobile Bottom Sheet */}
      {!isDesktop && (
        <BottomSheet
          isOpen={isMobileSheetOpen}
          onClose={() => setIsMobileSheetOpen(false)}
          title={tour.title}
          description={
            isPl
              ? `Skonfiguruj wyjazd z: ${activeOption.cityName}`
              : `Configure departure from ${activeOption.cityName}`
          }
          closeLabel={
            isPl
              ? "Zamknij konfigurator rezerwacji"
              : "Close booking configurator"
          }
          dataTestId="mobile-booking-sheet"
          className="bg-limestone"
          footer={
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-petrol">
                  {bp.totalLabel}
                </div>
                <div
                  data-testid="booking-total-price"
                  className="font-serif text-2xl font-normal text-ink leading-tight truncate"
                >
                  {effectiveIsOnRequest ||
                  priceResult.total === null ||
                  priceResult.total <= 0
                    ? messages.terminology.priceOnRequest
                    : formatPrice(priceResult.total, priceResult.currency, {
                        showDecimals: priceResult.total % 1 !== 0,
                        locale,
                      })}
                </div>
                <div className="text-[11px] text-slate truncate">
                  {adults}
                  {isPl ? " dor." : "A"}
                  {children > 0
                    ? isPl
                      ? ` + ${children} dz.`
                      : ` + ${children}C`
                    : ""}{" "}
                  · {activeExperienceTierLabel}
                  {activeDiscount ? ` · -${activeDiscount.percentage}%` : ""}
                </div>
              </div>

              <Button
                variant="primary"
                size="md"
                data-testid="booking-submit-btn"
                disabled={!canSubmitBooking}
                onClick={handleProceedToCheckout}
                className="shrink-0 min-h-[44px] px-4 sm:px-5"
              >
                {primaryCtaLabel}
              </Button>
            </div>
          }
        >
          {renderConfiguratorForm({ inMobileSheet: true })}
        </BottomSheet>
      )}

      {/* Dedicated VIP Experience Request Modal (for tours/cities without fixed VIP pricing) */}
      <Modal
        isOpen={isVipModalOpen}
        onClose={() => setIsVipModalOpen(false)}
        title={bp.requestVipQuote}
        description={
          isPl
            ? `${tour.title} · Z: ${activeOption.cityName} · ${formatDateLocalized(selectedDate, "pl")}`
            : `${tour.title} · From ${activeOption.cityName} · ${formatDateLocalized(selectedDate, "en")}`
        }
        dataTestId="vip-request-modal"
        size="md"
      >
        {vipReceiptRef ? (
          <div
            data-testid="vip-request-confirmation"
            className="space-y-4 rounded-[2px] border border-olive/40 bg-limestone/70 p-4"
          >
            <div className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-olive" strokeWidth={2} />
              <div>
                <h3 className="font-serif text-lg font-normal text-ink">
                  {isPl
                    ? "Zapisano zapytanie o wycieczkę VIP (podgląd)"
                    : "VIP Experience Request Recorded (Preview)"}
                </h3>
                <p className="mt-1 text-xs text-slate leading-relaxed">
                  {isPl
                    ? "Twoje zgłoszenie zostało zapisane lokalnie w tej przeglądarce z oznaczeniem Wycieczka VIP. Żadna płatność nie została pobrana."
                    : "Your enquiry has been saved locally in this browser with VIP Experience selected. No payment has been charged."}
                </p>
              </div>
            </div>
            <div className="rounded-[2px] border border-sand bg-ivory px-3 py-2 text-xs">
              <span className="text-slate">
                {isPl ? "Numer zgłoszenia:" : "Reference:"}{" "}
              </span>
              <span className="font-mono font-semibold text-ink">
                {vipReceiptRef}
              </span>
            </div>
            <Button
              type="button"
              variant="primary"
              onClick={() => setIsVipModalOpen(false)}
              className="w-full"
            >
              {messages.common.close}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleVipEnquirySubmit} className="space-y-3.5">
            <div className="rounded-[2px] border border-petrol/25 bg-limestone/60 px-3 py-2.5 text-xs text-ink/85 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{activeExperienceTierLabel}</span>
                <span className="font-mono text-petrol font-semibold">
                  {messages.terminology.priceOnRequest}
                </span>
              </div>
              <p className="text-slate">
                {formatAdultsCount(adults, locale)}
                {children > 0 ? `, ${formatChildrenCount(children, locale)}` : ""}{" "}
                · {activeOption.cityName}
              </p>
            </div>

            {vipFormError && (
              <p
                role="alert"
                className="rounded-[2px] border border-terracotta/50 bg-terracotta/10 px-3 py-2 text-xs font-medium text-terracotta-hover"
              >
                {vipFormError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-ink">
                <span className="block mb-1">{messages.checkout.firstName}</span>
                <input
                  type="text"
                  required
                  value={vipFirstName}
                  onChange={(e) => setVipFirstName(e.target.value)}
                  className="w-full min-h-[44px] rounded-[2px] border border-sand bg-ivory px-3 py-2 text-sm text-ink focus:border-petrol focus:outline-none"
                />
              </label>
              <label className="block text-xs font-medium text-ink">
                <span className="block mb-1">{messages.checkout.lastName}</span>
                <input
                  type="text"
                  required
                  value={vipLastName}
                  onChange={(e) => setVipLastName(e.target.value)}
                  className="w-full min-h-[44px] rounded-[2px] border border-sand bg-ivory px-3 py-2 text-sm text-ink focus:border-petrol focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-ink">
                <span className="block mb-1">{messages.checkout.email}</span>
                <input
                  type="email"
                  required
                  value={vipEmail}
                  onChange={(e) => setVipEmail(e.target.value)}
                  className="w-full min-h-[44px] rounded-[2px] border border-sand bg-ivory px-3 py-2 text-sm text-ink focus:border-petrol focus:outline-none"
                />
              </label>
              <label className="block text-xs font-medium text-ink">
                <span className="block mb-1">{messages.checkout.phone}</span>
                <input
                  type="tel"
                  required
                  value={vipPhone}
                  onChange={(e) => setVipPhone(e.target.value)}
                  className="w-full min-h-[44px] rounded-[2px] border border-sand bg-ivory px-3 py-2 text-sm text-ink focus:border-petrol focus:outline-none"
                />
              </label>
            </div>

            <label className="block text-xs font-medium text-ink">
              <span className="block mb-1">{messages.checkout.hotelLabel}</span>
              <input
                type="text"
                value={vipHotel}
                onChange={(e) => setVipHotel(e.target.value)}
                placeholder={messages.checkout.hotelPlaceholder}
                className="w-full min-h-[44px] rounded-[2px] border border-sand bg-ivory px-3 py-2 text-sm text-ink focus:border-petrol focus:outline-none"
              />
            </label>

            <label className="block text-xs font-medium text-ink">
              <span className="block mb-1">
                {messages.checkout.specialRequestsLabel}
              </span>
              <textarea
                rows={3}
                value={vipNotes}
                onChange={(e) => setVipNotes(e.target.value)}
                placeholder={
                  isPl
                    ? "Preferowana godzina odbioru, język obsługi lub dodatkowe oczekiwania"
                    : "Preferred pickup time, guide language, or itinerary preferences"
                }
                className="w-full rounded-[2px] border border-sand bg-ivory px-3 py-2 text-sm text-ink focus:border-petrol focus:outline-none"
              />
            </label>

            <Button type="submit" variant="primary" size="lg" className="w-full">
              {bp.requestVipQuote}
            </Button>
          </form>
        )}
      </Modal>
    </>
  );
}

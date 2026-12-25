"use client";

import { quoteUnitLabel } from "@/lib/quotePrice";

import { useToday } from "@/lib/useToday";
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus } from "lucide-react";
import { ContactFields, useContact } from "@/components/journeys/ContactFields";
import { formatActiveDuration } from "@/components/tour-detail/tourDetailFormat";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { DepartureRuleNote } from "@/components/ui/DepartureRuleNote";
import { useHistorySheet } from "@/lib/useHistorySheet";
import { Button } from "@/components/ui/Button";
import { InclusionList } from "@/components/ui/InclusionList";
import { Modal } from "@/components/ui/Modal";
import { SaveButton } from "@/components/ui/SaveButton";
import { useLocale } from "@/context/LocaleContext";
import { useLocaleSwitchCarry } from "@/lib/useLocaleSwitchCarry";
import { BookingCalendar, BookingDateButton } from "@/components/tour-detail/BookingCalendar";
import { HotelPickupPicker } from "@/components/pickup/HotelPickupPicker";
import {
  describePickupSelection,
  pickupFromQuery,
  pickupSessionsFor,
  type PickupSelection,
} from "@/lib/hotelPickup";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { BOOKING_HASH, bookingChoiceQuery } from "@/components/checkout/checkoutSession";
import {
  getNextAvailableDates,
  getSeasonSuitability,
  isDateAvailableForTour,
  type AvailabilityStatus,
} from "@/lib/availability";
import { campNightOf } from "@/lib/campSeason";
import { formatPrice } from "@/lib/currency";
import {
  formatAdultsCount,
  formatChildrenCount,
  formatDateLocalized,
  formatReturnDayOffset,
  localizeAvailabilityResult,
} from "@/lib/i18n/formatting";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import { calculateBookingPrice } from "@/lib/pricing";
import { quoteService } from "@/lib/services/quoteService";
import {
  getExperienceTierLabel,
} from "@/lib/terminology";
import { priceStatusLabel } from "@/lib/i18n/packages";
import { cn, parseIsoDate, toIsoDateString } from "@/lib/utils";
import type {
  CheckoutDraft,
  DepartureHubSlug,
  PickupLocation,
  Tour,
  TourDepartureOption,
  TourVariant,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export interface StickyBookingModuleProps {
  tour: Tour;
  activeCitySlug: DepartureHubSlug;
  onChangeCitySlug: (citySlug: DepartureHubSlug) => void;
  pickupLocationsByCity: Record<string, PickupLocation[]>;
  onVariantChange?: (variant: TourVariant) => void;
  /** In the VIP section: the excursion holds VIP packages only and checkout stays VIP. */
  vip?: boolean;
}

const labelClass = "block text-[15px] text-slate";

function subscribeDesktopQuery(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", listener);
  return () => mq.removeEventListener("change", listener);
}

const noSubscription = () => () => {};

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
  vip: vipOnly = false,
}: StickyBookingModuleProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const bp = messages.tourDetail.bookingPanel;
  const copy = getPageCopy(locale).booking;

  const { checkoutDraft, setCheckoutDraft } = useTravelPreferences();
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
  const [adults, setAdults] = useState<number>(() =>
    Math.max(2, activeOption.variants[0]?.priceRule.minParticipants ?? 1),
  );
  const [children, setChildren] = useState<number>(0);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [pickup, setPickup] = useState<PickupSelection>({});
  // An excursion leaves from the guest's own hotel. Where the operator has a
  // timetable, the time follows from the hotel (and, on Djerba, from morning or
  // afternoon); everywhere else the guide confirms it.
  const needsPickupSession = pickupSessionsFor(tour.slug, activeOption.citySlug).filter((s) => s.session !== null).length > 1;
  const pickupIncomplete = needsPickupSession && !pickup.session;
  const [askedSession, setAskedSession] = useState(false);
  const mobileSheet = useHistorySheet("tourBooking");
  // "Change" at the checkout comes back here, to the choice itself.
  const openSheet = mobileSheet.open;
  useEffect(() => {
    if (window.location.hash === BOOKING_HASH && !getDesktopSnapshot()) openSheet();
  }, [openSheet]);

  // Party, date, tier and hotel chosen earlier (hero, catalogue) arrive in the URL.
  const search = useSyncExternalStore(
    noSubscription,
    () => window.location.search,
    () => "",
  );
  // A hotel chosen for one town never carries over to another town's list.
  const [pickupCity, setPickupCity] = useState(activeOption.citySlug);
  if (pickupCity !== activeOption.citySlug) {
    setPickupCity(activeOption.citySlug);
    setPickup(pickupFromQuery(search, activeOption.citySlug));
  }
  const [seenSearch, setSeenSearch] = useState("");
  if (search !== seenSearch) {
    setSeenSearch(search);
    const params = new URLSearchParams(search);
    const limit = activeOption.variants[0]?.priceRule.maxParticipants ?? 12;
    const count = (key: string, min: number) => {
      const raw = params.get(key);
      return raw && /^\d{1,2}$/.test(raw)
        ? Math.min(limit, Math.max(min, Number(raw)))
        : null;
    };
    const urlAdults = count("adults", 1);
    if (urlAdults !== null) setAdults(urlAdults);
    const urlChildren = count("children", 0);
    if (urlChildren !== null) {
      setChildren(Math.min(urlChildren, limit - (urlAdults ?? adults)));
    }
    const urlDate = params.get("date");
    if (urlDate && parseIsoDate(urlDate)) setCustomDate(urlDate);
    setPickup(pickupFromQuery(search, activeOption.citySlug));
    const tier = params.get("tier");
    if (!vipOnly && (tier === "vip" || tier === "standard")) {
      const type = tier === "vip" ? "private" : "group";
      const variant = activeOption.variants.find((option) => option.tourType === type);
      setSelectedVariantId(variant?.id ?? "");
      setSelectedVariantType(type);
    }
    // An excursion with several options (camp or hotel) names the exact one.
    const named = activeOption.variants.find((option) => option.id === params.get("option"));
    if (named) {
      setSelectedVariantId(named.id);
      setSelectedVariantType(named.tourType);
    }
  }

  // Choices made here go with the page when the language changes.
  const defaultAdults = Math.max(2, activeOption.variants[0]?.priceRule.minParticipants ?? 1);
  const defaultTier = activeOption.variants[0]?.tourType ?? "group";
  const chosenHotelText = pickup.hotelText?.trim() ?? "";
  useLocaleSwitchCarry({
    // The hotel counts only for the town it was chosen in, so the town goes with it.
    city: pickup.hotelId || pickup.session || chosenHotelText ? activeOption.citySlug : null,
    hotel: pickup.hotelId ?? "",
    hotelName: pickup.hotelId ? "" : chosenHotelText,
    session: pickup.session ?? "",
    date: customDate,
    adults: adults !== defaultAdults ? String(adults) : null,
    children: children > 0 ? String(children) : null,
    tier:
      !vipOnly && selectedVariantType !== defaultTier
        ? selectedVariantType === "private"
          ? "vip"
          : "standard"
        : null,
  });

  // Dedicated VIP Experience Request modal state (when a tour/city has no fixed VIP variant)
  const [isVipModalOpen, setIsVipModalOpen] = useState(false);
  const vipContact = useContact("vip");
  const [vipHotel, setVipHotel] = useState("");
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

  // With a camp or a hotel to choose from, only the camp keeps the camp season.
  const datedTour = useMemo(() => campNightOf(tour, activeVariant.option), [tour, activeVariant.option]);

  // The page is prerendered, possibly days earlier: the default date and its
  // availability wait for the browser's today, so server and client agree.
  const today = useToday();
  const selectedDate = useMemo(
    () => customDate ?? (today ? getDefaultDateForOption(datedTour, activeOption) : ""),
    [customDate, today, datedTour, activeOption],
  );

  const pickupOptions = useMemo(() => {
    const allCityPickups = pickupLocationsByCity[activeOption.citySlug] ?? [];
    if (activeOption.pickupLocationIds.length === 0) return allCityPickups;
    const filtered = allCityPickups.filter((loc) =>
      activeOption.pickupLocationIds.includes(loc.id),
    );
    return filtered.length > 0 ? filtered : allCityPickups;
  }, [pickupLocationsByCity, activeOption]);

  const selectedPickupId = pickupOptions.length === 1 ? pickupOptions[0].id : undefined;

  const { referenceDate, isDemoSeasonFallback } = useMemo(
    // `today` only re-runs this once the browser's date is known.
    () => (today ? getEffectiveReferenceDate(activeOption) : { referenceDate: new Date(0), isDemoSeasonFallback: false }),
    [activeOption, today],
  );

  const dateValidation = useMemo(() => {
    const raw = isDateAvailableForTour(
      datedTour,
      selectedDate,
      activeOption.citySlug,
      referenceDate,
    );
    return localizeAvailabilityResult(raw, locale, selectedDate);
  }, [datedTour, selectedDate, activeOption.citySlug, referenceDate, locale]);

  const selectedMonth = parseIsoDate(selectedDate)?.getMonth();
  const heatCaution =
    selectedMonth !== undefined &&
    getSeasonSuitability(tour, selectedMonth + 1, activeOption.citySlug) ===
      "heat-caution";

  // Every day it leaves on in the next year: the calendar shows them by month.
  const departureDates = useMemo(
    () => (today ? getNextAvailableDates(datedTour, activeOption.citySlug, 400, referenceDate) : []),
    [today, datedTour, activeOption.citySlug, referenceDate],
  );
  const suggestedDates = departureDates.slice(0, 3);

  const priceResult = useMemo(
    () =>
      calculateBookingPrice({
        priceRule: activeVariant.priceRule,
        adults,
        children,
        paymentMode: "deposit",
        tourDurationHours: activeOption.schedule.durationHours,
        tourDurationDays: activeOption.schedule.durationDays,
        locale,
      }),
    [
      activeVariant.priceRule,
      adults,
      children,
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

  // Header unit price strictly reflects the currently selected Standard or VIP tier
  const activeUnitAmount = useMemo(() => {
    if (effectiveVipEnquiryMode || activeVariant.priceRule.basis === "on-request") {
      return null;
    }
    const amt = activeVariant.priceRule.adultPrice;
    return amt !== null && amt > 0 ? amt : null;
  }, [effectiveVipEnquiryMode, activeVariant]);

  const isHeaderOnRequest =
    effectiveIsOnRequest || activeUnitAmount === null || activeUnitAmount <= 0;

  const activeExperienceTierLabel = effectiveVipEnquiryMode
    ? messages.terminology.vipExperience
    : getExperienceTierLabel(activeVariant.tourType, locale);

  const isVipSelected =
    effectiveVipEnquiryMode || activeVariant.tourType === "private";

  const handleSelectVariant = (variant: TourVariant) => {
    setIsVipEnquiryMode(false);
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
    } else if (nextTotal < nextMin) {
      setAdults(nextMin - children);
    }
  };

  const handleSelectVipEnquiry = () => {
    setIsVipEnquiryMode(true);
    setSelectedVariantType("private");
    if (adults + children > 12) {
      setAdults(2);
      setChildren(0);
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
      return next;
    });
  };

  const handleProceedToCheckout = () => {
    if (!canSubmitBooking) return;
    if (pickupIncomplete) {
      // Show what is missing and take the guest there.
      setAskedSession(true);
      window.requestAnimationFrame(() => {
        const choice = [
          ...document.querySelectorAll<HTMLElement>("[data-testid='booking-session-morning']"),
        ].find((el) => el.offsetParent !== null);
        choice?.focus({ preventScroll: true });
        choice?.closest("[data-testid='booking-pickup-section']")?.scrollIntoView({ block: "nearest" });
      });
      return;
    }

    if (effectiveVipEnquiryMode) {
      setVipFormError(null);
      setVipReceiptRef(null);
      const vipHotelSeed = describePickupSelection(tour.slug, activeOption.citySlug, pickup).hotel;
      if (!vipHotel && vipHotelSeed) {
        setVipHotel(vipHotelSeed);
      }
      mobileSheet.close();
      setIsVipModalOpen(true);
      return;
    }

    const described = describePickupSelection(tour.slug, activeOption.citySlug, pickup);
    const trimmedHotel = described.hotel.trim();

    // Changing the trip keeps what the guest already told us at the checkout.
    const earlier = checkoutDraft?.tourSlug === tour.slug ? checkoutDraft : null;
    const keptHotel =
      !trimmedHotel && earlier?.departureCitySlug === activeOption.citySlug
        ? earlier.pickupHotel
        : trimmedHotel;

    const draft: CheckoutDraft = {
      countrySlug: tour.countrySlug ?? "tunisia",
      tourSlug: tour.slug,
      departureCitySlug: activeOption.citySlug,
      variantId: activeVariant.id,
      date: selectedDate,
      adults,
      children,
      infants: 0,
      childAges: [],
      pickupLocationId: selectedPickupId,
      pickupHotel: keptHotel,
      hotelName: keptHotel || undefined,
      pickupHotelId: pickup.hotelId,
      pickupSession: pickup.session,
      pickupTime: described.time ?? undefined,
      pickupTimeStatus: described.time ? "scheduled" : "guide-confirmed",
      promoCode: earlier?.promoCode,
      paymentMode: priceResult.isOnRequest ? "pay-later" : "deposit",
      guidingLanguage: earlier?.guidingLanguage,
      specialRequests: earlier?.specialRequests ?? "",
      locale,
      vipOnly: vipOnly || undefined,
      experienceTierLabel: getExperienceTierLabel(activeVariant.tourType, locale),
      updatedAt: new Date().toISOString(),
    };

    setCheckoutDraft(draft);
    // The choice goes into this page's address, so Back from the checkout finds
    // it again; on a phone the sheet stays open in the history.
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}?${bookingChoiceQuery(draft, activeVariant)}`,
    );
    router.push(`/${locale}/checkout`);
  };

  const handleVipEnquirySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setVipFormError(null);

    if (!vipContact.validate()) return;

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
        pickupHotel: vipHotel.trim() || chosenHotelText || activeOption.cityName,
        leadTraveller: vipContact.lead,
        notes: `[${activeExperienceTierLabel}] ${tour.title} · ${activeOption.cityName} · ${selectedDate}${vipContact.values.notes.trim() ? ` · ${vipContact.values.notes.trim()}` : ""}`,
        locale,
      });
      setVipReceiptRef(created.reference ?? "DYQ-PREVIEW");
    } catch (error) {
      setVipFormError(
        error instanceof Error
          ? error.message
          : tx(locale, "Could not save your VIP request. Please check your details and try again.", "Nie udało się zapisać zapytania. Sprawdź dane i spróbuj ponownie."),
      );
    }
  };

  const primaryCtaLabel =
    isVipSelected && effectiveIsOnRequest
      ? bp.requestVipQuote
      : effectiveIsOnRequest
        ? messages.common.requestQuote
        : bp.reserveNow;

  const vipTierDesc = tx(locale, "Enjoy a more personal experience with arrangements tailored to your preferences.", "Skorzystaj z bardziej indywidualnej formy zwiedzania, dopasowanej do Twoich oczekiwań.");

  const money = (amount: number) =>
    formatPrice(amount, priceResult.currency, {
      showDecimals: amount % 1 !== 0,
      locale,
    });
  const onRequestLabel = messages.terminology.priceOnRequest;
  const totalLabel =
    effectiveIsOnRequest || priceResult.total === null || priceResult.total <= 0
      ? onRequestLabel
      : money(priceResult.total);

  const tiers = [
    ...activeOption.variants.map((variant) => {
      const sameType = activeOption.variants.filter(
        (v) => v.tourType === variant.tourType,
      ).length;
      const tier = getExperienceTierLabel(variant.tourType, locale);
      const amount = variant.priceRule.adultPrice;
      return {
        key: variant.id,
        testId: `booking-variant-${variant.id}`,
        tourType: variant.tourType,
        title: sameType > 1 || variant.option ? `${tier}: ${variant.title}` : tier,
        price:
          variant.priceRule.basis === "per-person" && amount && amount > 0
            ? money(amount)
            : variant.priceRule.quotePrice ? money(variant.priceRule.quotePrice.amount) : null,
        note:
          variant.option === "camp" && !tour.campNight
            ? tx(locale, "December to March", "Od grudnia do marca")
            : null,
        quotePrice: variant.priceRule.quotePrice,
        selected: !effectiveVipEnquiryMode && variant.id === activeVariant.id,
        select: () => handleSelectVariant(variant),
      };
    }),
    ...(hasNativeVipVariant
      ? []
      : [
          {
            key: "vip-enquiry",
            note: null,
            quotePrice: undefined,
            testId: "booking-variant-vip-enquiry",
            tourType: "private" as const,
            title: messages.terminology.vipExperience,
            price: null,
            selected: effectiveVipEnquiryMode,
            select: handleSelectVipEnquiry,
          },
        ]),
  ];

  const stepper = (
    kind: "adults" | "children",
    label: string,
    note: string,
    value: number,
    change: (delta: number) => void,
    min: number,
    actions: [string, string],
  ) => (
    <div className="flex items-center justify-between gap-3 py-1">
      <div>
        <p className="text-lg font-bold leading-tight">{label}</p>
        <p className="text-[13px] text-slate">{note}</p>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          data-testid={`${kind}-decrement`}
          aria-label={actions[0]}
          onClick={() => change(-1)}
          disabled={value <= min}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-ink/25 hover:border-ink disabled:cursor-default disabled:opacity-35"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span
          data-testid={`${kind}-count`}
          aria-live="polite"
          className="w-10 text-center text-xl font-extrabold tabular-nums"
        >
          {value}
        </span>
        <button
          type="button"
          data-testid={`${kind}-increment`}
          aria-label={actions[1]}
          onClick={() => change(1)}
          disabled={totalGuests >= maxParticipants}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-ink/25 hover:border-ink disabled:cursor-default disabled:opacity-35"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  const rule = activeVariant.priceRule;

  const status = !today ? (
    <p className="min-h-[1.5rem]" aria-hidden />
  ) : dateValidation.available ? (
    <p data-testid="booking-time-select" aria-label={copy.runs} className="text-[13px] tabular-nums text-slate">
      <span
        data-testid="booking-availability-status"
        data-availability-status={effectiveAvailabilityStatus}
        className="font-bold text-olive"
      >
        {effectiveAvailabilityLabel}
      </span>
      {" · "}
      {/^\d/.test(activeOption.schedule.departureTime) &&
        `${activeOption.schedule.departureTime} → ${formatReturnDayOffset(activeOption.schedule.returnTime, locale)} · `}
      {activeDurationLabel}
    </p>
  ) : (
    <div
      role="alert"
      data-testid="booking-availability-error"
      className="border-l-4 border-terracotta pl-3 text-[15px]"
    >
      <p
        data-testid="booking-availability-status"
        data-availability-status={effectiveAvailabilityStatus}
        className="font-bold text-accent"
      >
        {effectiveAvailabilityLabel}
      </p>
      {availabilityDetail && <p>{availabilityDetail}</p>}
      {suggestedDates.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4">
          <span className="text-slate">{bp.nextAvailableDates}:</span>
          {suggestedDates.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setCustomDate(d)}
              className="min-h-11 cursor-pointer font-bold underline decoration-terracotta decoration-2 underline-offset-4"
            >
              {formatDateLocalized(d, locale)}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const hasPriceRows =
    children > 0 &&
    !effectiveIsOnRequest &&
    priceResult.adultUnitPrice !== null &&
    priceResult.childUnitPrice !== null;

  /** What the total is made of, once children pay a different price. */
  const priceRows = hasPriceRows ? (
    <dl className="space-y-1 border-t border-ink/15 pt-3 text-[15px]">
      <div className="flex items-baseline justify-between gap-4">
        <dt>{`${copy.adults}, ${adults} × ${money(priceResult.adultUnitPrice ?? 0)}`}</dt>
        <dd data-testid="price-adult-subtotal" className="shrink-0 font-semibold tabular-nums">
          {money(priceResult.adultSubtotal ?? 0)}
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <dt>{`${copy.children} ${copy.childDiscount}, ${priceResult.chargeableChildren} × ${money(priceResult.childUnitPrice ?? 0)}`}</dt>
        <dd data-testid="price-child-subtotal" className="shrink-0 font-semibold tabular-nums">
          {money(priceResult.childSubtotal ?? 0)}
        </dd>
      </div>
    </dl>
  ) : null;

  const closeCalendar = () => {
    setCalendarOpen(false);
    document.querySelector<HTMLButtonElement>("[data-testid='booking-date-button']")?.focus({ preventScroll: true });
  };

  /** Town, hotel, date, option, party: all a guest has to choose here. The rest is asked once, at the checkout. */
  const renderConfiguratorForm = (inSheet: boolean) => (
    <div className={cn("space-y-2", inSheet && "pb-1")}>
      {!inSheet && (
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[1.6rem] leading-none">{copy.title}</h2>
          <SaveButton
            slug={tour.slug}
            itemType="tour"
            itemTitle={tour.title}
            variant="ghost"
            className="-mr-2 -mt-2"
          />
        </div>
      )}

      <div className="space-y-2">
        <div className="relative grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label htmlFor="booking-city-select" className={labelClass}>
              {copy.from}
            </label>
            <select
              id="booking-city-select"
              data-testid="booking-city-select"
              value={activeOption.citySlug}
              onChange={(event) =>
                onChangeCitySlug(event.target.value as DepartureHubSlug)
              }
              className="field mt-1 cursor-pointer"
            >
              {availableOptions.map((opt) => (
                <option key={opt.citySlug} value={opt.citySlug}>
                  {opt.cityName}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <p className={labelClass} aria-hidden>
              {copy.date}
            </p>
            <BookingDateButton
              locale={locale}
              label={copy.date}
              value={selectedDate}
              invalid={Boolean(today) && !dateValidation.available}
              open={calendarOpen}
              onToggle={() => setCalendarOpen((open) => !open)}
            />
          </div>
          {calendarOpen && today && (
            <div className={inSheet ? "col-span-2" : "contents"}>
              <BookingCalendar
                locale={locale}
                dates={departureDates}
                value={selectedDate}
                durationDays={activeOption.schedule.durationDays}
                inSheet={inSheet}
                onSelect={(iso) => {
                  setCustomDate(iso);
                  closeCalendar();
                }}
                onClose={closeCalendar}
              />
            </div>
          )}
        </div>
        {status}
        {today && dateValidation.available && heatCaution && (
          <p data-testid="booking-heat-notice" className="text-[13px] font-medium text-accent">
            {messages.availability.suitability.heatCaution}
          </p>
        )}
        {today && isDemoSeasonFallback && activeOption.availability.seasonStart && (
          <p className="text-[13px] text-slate">
            {copy.season}:{" "}
            {formatDateLocalized(activeOption.availability.seasonStart, locale)}
            {" – "}
            {formatDateLocalized(activeOption.availability.seasonEnd ?? "", locale)}
          </p>
        )}
      </div>

      {/* The hotel the guest leaves from; it can also wait until the checkout. */}
      <div data-testid="booking-pickup-section">
        {askedSession && pickupIncomplete && (
          <p role="alert" className="mb-2 font-semibold text-accent" data-testid="booking-pickup-incomplete">
            {tx(locale, "Choose morning or afternoon to continue.", "Wybierz rano lub po południu, aby kontynuować.")}
          </p>
        )}
        <HotelPickupPicker key={`${activeOption.citySlug}${seenSearch}`} tourSlug={tour.slug} city={activeOption.citySlug} value={pickup} onChange={setPickup} testId="booking" />
      </div>

      <fieldset>
        <legend className="sr-only">{copy.travellers}</legend>
        {stepper(
          "adults",
          copy.adults,
          fill(copy.agesFrom, { age: rule.childMaxAge + 1 }),
          adults,
          handleAdultsChange,
          1,
          [tx(locale, "Decrease adults", "Zmniejsz liczbę dorosłych"), tx(locale, "Increase adults", "Zwiększ liczbę dorosłych")],
        )}
        {stepper(
          "children",
          copy.children,
          fill(copy.agesTo, { age: rule.childMaxAge }),
          children,
          handleChildrenChange,
          0,
          [tx(locale, "Decrease children", "Zmniejsz liczbę dzieci"), tx(locale, "Increase children", "Zwiększ liczbę dzieci")],
        )}
        {!effectiveVipEnquiryMode && priceResult.capacityWarning ? (
          <p
            role="alert"
            data-testid="booking-capacity-warning"
            className="mt-1 font-semibold text-accent"
          >
            {priceResult.capacityWarning}
          </p>
        ) : (
          totalGuests >= maxParticipants && (
            <p className="mt-1 text-[13px] text-slate">
              {fill(copy.capacity, { min: minParticipants, max: maxParticipants })}
            </p>
          )
        )}
      </fieldset>

      {/* Standard or VIP */}
      <fieldset>
        <legend className={vipOnly ? cn(labelClass, "mb-1.5") : "sr-only"}>
          {vipOnly ? tx(locale, "Your VIP package", "Twój pakiet VIP") : copy.option}
        </legend>
        <div className={cn("grid gap-2", tiers.length > 1 && "grid-cols-2")}>
          {tiers.map((tier) => {
            const vip = tier.tourType === "private";
            return (
              <button
                key={tier.key}
                type="button"
                data-testid={tier.testId}
                data-tour-type={tier.tourType}
                aria-pressed={tier.selected}
                onClick={tier.select}
                className={cn(
                  "flex min-h-14 min-w-0 cursor-pointer flex-col justify-start rounded-2xl border-2 px-3.5 py-1.5 text-left transition-colors",
                  tier.selected
                    ? vip
                      ? "border-petrol bg-petrol text-ivory"
                      : "border-ink bg-ivory"
                    : "border-ink/15 hover:border-ink/50",
                )}
              >
                <span className="text-[15px] font-bold leading-tight">
                  {tier.title}
                  {tier.note && <span className="block text-[13px] font-medium opacity-80">{tier.note}</span>}
                </span>
                <span className="mt-0.5 leading-tight">
                  <span className={cn("font-extrabold tracking-[-0.03em]", tier.price ? "text-xl" : "text-[15px]")}>
                    {tier.price ?? onRequestLabel}
                  </span>
                  {tier.price && (
                    <span className="ml-1 text-[13px] opacity-80">
                      {tier.quotePrice ? quoteUnitLabel(tier.quotePrice, locale) : messages.terminology.perPerson}
                    </span>
                  )}
                </span>
                <InclusionList
                  slug={tour.slug}
                  tier={vip ? "vip" : "standard"}
                  locale={locale}
                  line
                  icons={tiers.length === 1}
                  dark={vip && tier.selected}
                  className="mt-1"
                />
              </button>
            );
          })}
        </div>
        {isVipSelected && (
          <p className="mt-2 text-[13px] leading-snug text-slate">{vipTierDesc}</p>
        )}
        <DepartureRuleNote
          trips={[{ tier: isVipSelected ? "vip" : "standard", durationDays: activeOption.schedule.durationDays }]}
          locale={locale}
          className="mt-2 text-[13px] leading-snug text-slate"
        />
        {!effectiveVipEnquiryMode && priceStatusLabel(activeVariant.priceRule.priceStatus, locale) && (
          <p data-testid="booking-price-status" className="mt-1 text-[13px] text-slate">
            {priceStatusLabel(activeVariant.priceRule.priceStatus, locale)}
          </p>
        )}
      </fieldset>

      {priceRows}

      {!inSheet && (
        <div className="border-t border-ink/15 pt-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-lg font-bold">{bp.totalLabel}</span>
            <span
              data-testid="booking-total-price"
              aria-live="polite"
              className={cn(
                "text-right font-extrabold leading-none tracking-[-0.05em]",
                effectiveIsOnRequest ? "text-2xl" : "text-[2.2rem]",
              )}
            >
              {totalLabel}
            </span>
          </div>
          <Button
            size="lg"
            data-testid="booking-submit-btn"
            disabled={!canSubmitBooking}
            onClick={handleProceedToCheckout}
            className="mt-3 w-full"
          >
            {primaryCtaLabel}
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* The server cannot know the screen: below lg the card stays hidden until the bar takes over, so nothing jumps. */}
      {isDesktop && (
        <aside
          id="book"
          aria-label={copy.title}
          data-testid="desktop-booking-module"
          className="scroll-mt-28 max-lg:hidden rounded-[1.75rem] bg-linen px-6 py-5"
        >
          {renderConfiguratorForm(false)}
        </aside>
      )}

      {!isDesktop && (
        <div
          data-action-bar
          data-testid="mobile-booking-bar"
          className="fixed inset-x-3 bottom-[calc(var(--bar-bottom)+max(0.5rem,var(--bar-safe)))] z-30 mx-auto max-w-xl rounded-[1.25rem] bg-paper px-3.5 py-2.5 shadow-[0_12px_34px_-12px_rgba(4,42,48,0.45)] ring-1 ring-sand lg:hidden"
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <p className="min-w-0 leading-tight">
              <span
                className={cn(
                  "font-extrabold tracking-[-0.04em]",
                  isHeaderOnRequest ? "text-lg" : "text-2xl",
                )}
              >
                {isHeaderOnRequest || activeUnitAmount === null
                  ? !effectiveVipEnquiryMode && rule.quotePrice ? money(rule.quotePrice.amount) : onRequestLabel
                  : money(activeUnitAmount)}
              </span>
              <span className="block truncate text-[13px] text-slate">
                {!isHeaderOnRequest && `${messages.terminology.perPerson}, `}
                {isHeaderOnRequest && !effectiveVipEnquiryMode && rule.quotePrice && `${quoteUnitLabel(rule.quotePrice, locale)}, `}
                {activeOption.cityName}
              </span>
            </p>
            <Button
              data-testid="mobile-booking-open-btn"
              onClick={mobileSheet.open}
              className="shrink-0"
            >
              {copy.configure}
            </Button>
          </div>
        </div>
      )}

      {!isDesktop && (
        <BottomSheet
          isOpen={mobileSheet.isOpen}
          onClose={mobileSheet.close}
          title={tour.title}
          closeLabel={messages.common.close}
          dataTestId="mobile-booking-sheet"
          className="bg-linen"
          footer={
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p
                  data-testid="booking-total-price"
                  aria-live="polite"
                  className={cn(
                    "font-extrabold leading-tight tracking-[-0.04em]",
                    effectiveIsOnRequest ? "text-lg" : "text-2xl",
                  )}
                >
                  {totalLabel}
                </p>
                <p className="truncate text-[13px] text-slate">
                  {formatAdultsCount(adults, locale)}
                  {children > 0 && `, ${formatChildrenCount(children, locale)}`}
                </p>
              </div>
              <Button
                data-testid="booking-submit-btn"
                disabled={!canSubmitBooking}
                onClick={handleProceedToCheckout}
                className="shrink-0"
              >
                {primaryCtaLabel}
              </Button>
            </div>
          }
        >
          {renderConfiguratorForm(true)}
        </BottomSheet>
      )}

      {/* VIP enquiry, for departures without a fixed VIP price */}
      <Modal
        isOpen={isVipModalOpen}
        onClose={() => setIsVipModalOpen(false)}
        title={bp.requestVipQuote}
        description={`${tour.title}, ${activeOption.cityName}, ${formatDateLocalized(selectedDate, locale)}`}
        dataTestId="vip-request-modal"
        size="md"
      >
        {vipReceiptRef ? (
          <div data-testid="vip-request-confirmation">
            <Check className="h-9 w-9 text-olive" strokeWidth={2.5} />
            <h3 className="mt-3 text-2xl">
              {tx(locale, "VIP request saved", "Zapytanie VIP zapisane")}
            </h3>
            <p className="mt-2 text-slate">
              {tx(locale, "It is saved in this browser. No payment has been taken.", "Zapisaliśmy je w tej przeglądarce. Nie pobraliśmy żadnej płatności.")}
            </p>
            <p className="mt-4 text-lg">
              {tx(locale, "Reference", "Numer")}:{" "}
              <strong className="tabular-nums">{vipReceiptRef}</strong>
            </p>
            <Button
              onClick={() => setIsVipModalOpen(false)}
              className="mt-6 w-full"
            >
              {messages.common.close}
            </Button>
          </div>
        ) : (
          <form noValidate onSubmit={handleVipEnquirySubmit} className="space-y-5">
            <p className="text-[15px] text-slate">
              {formatAdultsCount(adults, locale)}
              {children > 0 && `, ${formatChildrenCount(children, locale)}`},{" "}
              {onRequestLabel.toLowerCase()}
            </p>
            {vipFormError && (
              <p role="alert" className="font-semibold text-accent">
                {vipFormError}
              </p>
            )}
            <ContactFields contact={vipContact} />
            <label className={labelClass}>
              {copy.hotel}
              <input
                type="text"
                value={vipHotel}
                onChange={(event) => setVipHotel(event.target.value)}
                className="field mt-1.5"
              />
            </label>
            <Button type="submit" size="lg" className="w-full">
              {bp.requestVipQuote}
            </Button>
          </form>
        )}
      </Modal>
    </>
  );
}

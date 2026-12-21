"use client";

import { quoteUnitLabel } from "@/lib/quotePrice";

import { useToday } from "@/lib/useToday";
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus } from "lucide-react";
import { formatGuideLanguages } from "@/components/about/GuideCard";
import {
  formatActiveDuration,
  getCancellationSummary,
} from "@/components/tour-detail/tourDetailFormat";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { DayLine } from "@/components/ui/DayLine";
import { SaveButton } from "@/components/ui/SaveButton";
import { useLocale } from "@/context/LocaleContext";
import { useLocaleSwitchCarry } from "@/lib/useLocaleSwitchCarry";
import { pickupWindowText } from "@/lib/pickupTime";
import { HotelPickupPicker } from "@/components/pickup/HotelPickupPicker";
import {
  describePickupSelection,
  hasPickupSchedule,
  pickupFromQuery,
  pickupSessionsFor,
  type PickupSelection,
} from "@/lib/hotelPickup";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { saveCheckoutProgress } from "@/components/checkout/checkoutSession";
import {
  getNextAvailableDates,
  getSeasonSuitability,
  isDateAvailableForTour,
  type AvailabilityStatus,
} from "@/lib/availability";
import { formatPrice } from "@/lib/currency";
import {
  formatAdultsCount,
  formatChildrenCount,
  formatDateLocalized,
  formatReturnDayOffset,
  localizeAvailabilityResult,
} from "@/lib/i18n/formatting";
import { getSiteCopy } from "@/lib/i18n/site";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import { calculateBookingPrice, validatePromoCode } from "@/lib/pricing";
import { quoteService } from "@/lib/services/quoteService";
import {
  getExperienceTierLabel,
} from "@/lib/terminology";
import { priceStatusLabel } from "@/lib/i18n/packages";
import { cn, parseIsoDate, toIsoDateString } from "@/lib/utils";
import type {
  CheckoutDraft,
  DepartureHubSlug,
  GuideLanguage,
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
}

/** Languages the team guides in. A preference, confirmed after booking. */
const TEAM_LANGUAGES: GuideLanguage[] = ["pl", "en", "de", "fr", "bs", "sr"];

const fieldClass =
  "field";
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
}: StickyBookingModuleProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const bp = messages.tourDetail.bookingPanel;
  const promoMessages = messages.checkout.promo;
  const copy = getPageCopy(locale).booking;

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
  const [adults, setAdults] = useState<number>(() =>
    Math.max(2, activeOption.variants[0]?.priceRule.minParticipants ?? 1),
  );
  const [children, setChildren] = useState<number>(0);
  const [childAges, setChildAges] = useState<number[]>([]);
  const [customPickupId, setCustomPickupId] = useState<string>("");
  const [hotelName, setHotelName] = useState<string>("");
  const [pickup, setPickup] = useState<PickupSelection>({});
  // Excursions with an operator timetable for this town pick a hotel from the
  // list instead of typing one; the time follows from the hotel (and, on
  // Djerba, morning or afternoon).
  const hasHotelSchedule = hasPickupSchedule(tour.slug, activeOption.citySlug);
  const needsPickupSession = pickupSessionsFor(tour.slug, activeOption.citySlug).filter((s) => s.session !== null).length > 1;
  const pickupIncomplete = hasHotelSchedule && needsPickupSession && !pickup.session;
  const [guidingLanguage, setGuidingLanguage] = useState<GuideLanguage | "">(
    "",
  );
  const [specialRequests, setSpecialRequests] = useState<string>("");
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  // Promotional code state
  const [promoInput, setPromoInput] = useState<string>("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string>("");
  const [promoError, setPromoError] = useState<string | null>(null);

  // Party, date, tier and hotel chosen earlier (hero, catalogue, price list) arrive in the URL.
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
      const fitting = Math.min(urlChildren, limit - (urlAdults ?? adults));
      setChildren(fitting);
      setChildAges(Array(fitting).fill(8));
    }
    const urlDate = params.get("date");
    if (urlDate && parseIsoDate(urlDate)) setCustomDate(urlDate);
    const urlHotelName = params.get("hotelName")?.slice(0, 120) ?? "";
    if (urlHotelName) setHotelName(urlHotelName);
    setPickup(pickupFromQuery(search, activeOption.citySlug));
    const tier = params.get("tier");
    if (tier === "vip" || tier === "standard") {
      const type = tier === "vip" ? "private" : "group";
      const variant = activeOption.variants.find((option) => option.tourType === type);
      setSelectedVariantId(variant?.id ?? "");
      setSelectedVariantType(type);
    }
  }

  // Choices made here go with the page when the language changes.
  const defaultAdults = Math.max(2, activeOption.variants[0]?.priceRule.minParticipants ?? 1);
  const defaultTier = activeOption.variants[0]?.tourType ?? "group";
  const chosenHotelText = (hasHotelSchedule ? pickup.hotelText : hotelName)?.trim() ?? "";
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
      selectedVariantType !== defaultTier
        ? selectedVariantType === "private"
          ? "vip"
          : "standard"
        : null,
  });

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

  // The page is prerendered, possibly days earlier: the default date and its
  // availability wait for the browser's today, so server and client agree.
  const today = useToday();
  const selectedDate = useMemo(
    () => customDate ?? (today ? getDefaultDateForOption(tour, activeOption) : ""),
    [customDate, today, tour, activeOption],
  );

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
    // `today` only re-runs this once the browser's date is known.
    () => (today ? getEffectiveReferenceDate(activeOption) : { referenceDate: new Date(0), isDemoSeasonFallback: false }),
    [activeOption, today],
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

  const selectedMonth = parseIsoDate(selectedDate)?.getMonth();
  const heatCaution =
    selectedMonth !== undefined &&
    getSeasonSuitability(tour, selectedMonth + 1, activeOption.citySlug) ===
      "heat-caution";

  const suggestedDates = useMemo(
    () =>
      getNextAvailableDates(tour, activeOption.citySlug, 3, referenceDate),
    [tour, activeOption.citySlug, referenceDate],
  );

  const priceResult = useMemo(
    () =>
      calculateBookingPrice({
        priceRule: activeVariant.priceRule,
        adults,
        children,
        childAges,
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
      !priceResult.belowMinimumParticipants &&
      !pickupIncomplete;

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

  const cancellationSummary = useMemo(
    () => getCancellationSummary(tour, locale),
    [tour, locale],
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

  const transportNote = effectiveVipEnquiryMode
    ? null
    : activeVariant.vehicleLabel;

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
    const subtotalBeforeDiscount = priceResult.baseTotal;

    const validation = validatePromoCode(promoInput, {
      isOnRequest: effectiveIsOnRequest,
      subtotal: subtotalBeforeDiscount,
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

  const handleProceedToCheckout = () => {
    if (!canSubmitBooking) return;

    if (effectiveVipEnquiryMode) {
      setVipFormError(null);
      setVipReceiptRef(null);
      const vipHotelSeed = hasHotelSchedule
        ? describePickupSelection(tour.slug, activeOption.citySlug, pickup).hotel
        : hotelName.trim();
      if (!vipHotel && vipHotelSeed) {
        setVipHotel(vipHotelSeed);
      }
      if (!vipNotes && specialRequests.trim()) {
        setVipNotes(specialRequests.trim());
      }
      setIsMobileSheetOpen(false);
      setIsVipModalOpen(true);
      return;
    }

    const described = hasHotelSchedule
      ? describePickupSelection(tour.slug, activeOption.citySlug, pickup)
      : null;
    const trimmedHotel = described ? described.hotel.trim() : hotelName.trim();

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
      pickupLocationId: selectedPickupId || undefined,
      pickupHotel: trimmedHotel,
      hotelName: trimmedHotel || undefined,
      ...(hasHotelSchedule
        ? {
            pickupHotelId: pickup.hotelId,
            pickupSession: pickup.session,
            pickupTime: described?.time ?? undefined,
            pickupTimeStatus: described?.time ? ("scheduled" as const) : ("guide-confirmed" as const),
          }
        : {}),
      promoCode: activeDiscount?.code,
      discountAmount: activeDiscount?.amount,
      discountLabel: activeDiscount?.label,
      paymentMode: priceResult.isOnRequest ? "pay-later" : "deposit",
      guidingLanguage: guidingLanguage || undefined,
      specialRequests: specialRequests.trim(),
      locale,
      experienceTierLabel: getExperienceTierLabel(activeVariant.tourType, locale),
      updatedAt: new Date().toISOString(),
    };

    setCheckoutDraft(draft);
    // Town, date, tier and travellers were all chosen on this page, so the
    // checkout opens on the guest's details; the review stays one tap back.
    saveCheckoutProgress({ tourSlug: tour.slug, step: 2, maxReachableStep: 2 });
    setIsMobileSheetOpen(false);
    router.push(`/${locale}/checkout`);
  };

  const handleVipEnquirySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setVipFormError(null);

    if (!vipFirstName.trim() || !vipLastName.trim()) {
      setVipFormError(
        tx(locale, "Please enter your first and last name.", "Podaj imię i nazwisko osoby kontaktowej."),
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
      ? `${selectedPickupLoc.name} (${pickupWindowText(selectedPickupLoc.pickupWindow, activeOption.schedule.departureTime, locale)})`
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
          guidingLanguage
            ? ` · ${copy.language}: ${formatGuideLanguages([guidingLanguage], locale)}`
            : ""
        }${vipNotes.trim() ? ` · ${vipNotes.trim()}` : ""}`,
        locale,
      });
      setVipReceiptRef(created.reference ?? "ADQ-PREVIEW");
    } catch (error) {
      setVipFormError(
        error instanceof Error
          ? error.message
          : tx(locale, "Could not save your VIP request. Please check your details and try again.", "Nie udało się zapisać zapytania. Sprawdź dane i spróbuj ponownie."),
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

  const standardTierDesc = tx(locale, "Join a shared excursion and discover Tunisia together with other travellers.", "Weź udział w wycieczce grupowej i odkrywaj Tunezję razem z innymi podróżnymi.");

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
    <div className="flex items-center justify-between gap-3 py-2">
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

  const priceRow = (
    label: string,
    amount: string,
    testId?: string,
    className?: string,
  ) => (
    <div className={cn("flex items-baseline justify-between gap-4", className)}>
      <dt>{label}</dt>
      <dd data-testid={testId} className="shrink-0 font-semibold tabular-nums">
        {amount}
      </dd>
    </div>
  );

  const rule = activeVariant.priceRule;

  const renderConfiguratorForm = (inSheet: boolean) => (
    <div
      className="space-y-7"
      onFocusCapture={inSheet ? handleSheetFocusCapture : undefined}
    >
      {!inSheet && (
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[1.75rem] leading-none">{copy.title}</h2>
          <SaveButton
            slug={tour.slug}
            itemType="tour"
            itemTitle={tour.title}
            variant="ghost"
            className="-mr-2 -mt-2"
          />
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div>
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
            className={cn(fieldClass, "cursor-pointer")}
          >
            {availableOptions.map((opt) => (
              <option key={opt.citySlug} value={opt.citySlug}>
                {opt.cityName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="booking-date-input" className={labelClass}>
            {copy.date}
          </label>
          <input
            id="booking-date-input"
            data-testid="booking-date-input"
            type="date"
            value={selectedDate}
            suppressHydrationWarning
            onChange={(event) => setCustomDate(event.target.value)}
            className={cn(
              fieldClass,
              !dateValidation.available && "border-terracotta",
            )}
          />
        </div>
      </div>

      <div className="!mt-4">
        {!today ? (
          <p className="min-h-[1.5rem]" aria-hidden />
        ) : dateValidation.available ? (
          <p className="text-[15px]">
            <span
              data-testid="booking-availability-status"
              data-availability-status={effectiveAvailabilityStatus}
              className="font-bold text-olive"
            >
              {effectiveAvailabilityLabel}
            </span>
            , {formatDateLocalized(selectedDate, locale)}
          </p>
        ) : (
          <div
            role="alert"
            data-testid="booking-availability-error"
            className="border-l-4 border-terracotta pl-4"
          >
            <p
              data-testid="booking-availability-status"
              data-availability-status={effectiveAvailabilityStatus}
              className="font-bold text-accent"
            >
              {effectiveAvailabilityLabel}
            </p>
            {availabilityDetail && (
              <p className="text-[15px]">{availabilityDetail}</p>
            )}
            {suggestedDates.length > 0 && (
              <div className="mt-1 flex flex-wrap items-center gap-x-4">
                <span className="text-[15px] text-slate">
                  {bp.nextAvailableDates}:
                </span>
                {suggestedDates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCustomDate(d)}
                    className="min-h-11 cursor-pointer text-[15px] font-bold underline decoration-terracotta decoration-2 underline-offset-4"
                  >
                    {formatDateLocalized(d, locale)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {today && dateValidation.available && heatCaution && (
          <p
            data-testid="booking-heat-notice"
            className="mt-2 border-l-4 border-terracotta pl-3 text-[15px]"
          >
            {messages.availability.suitability.heatCaution}
          </p>
        )}
        {today && isDemoSeasonFallback && activeOption.availability.seasonStart && (
          <p className="mt-1 text-[13px] text-slate">
            {copy.season}:{" "}
            {formatDateLocalized(activeOption.availability.seasonStart, locale)}
            {" – "}
            {formatDateLocalized(
              activeOption.availability.seasonEnd ?? "",
              locale,
            )}
          </p>
        )}
        <div
          data-testid="booking-time-select"
          className="mt-4"
          aria-label={copy.runs}
        >
          <p className="mb-2 flex justify-between gap-3 text-[15px] font-semibold tabular-nums">
            <span>
              {activeOption.schedule.departureTime} →{" "}
              {formatReturnDayOffset(activeOption.schedule.returnTime, locale)}
            </span>
            <span className="text-right font-medium text-slate">
              {activeDurationLabel}
            </span>
          </p>
          <DayLine
            departure={activeOption.schedule.departureTime}
            back={activeOption.schedule.returnTime}
            days={activeOption.schedule.durationDays}
            locale={locale}
            showTimes={false}
          />
        </div>
      </div>

      {/* Standard or VIP */}
      <fieldset>
        <legend className={labelClass}>{copy.option}</legend>
        <div className="mt-2 grid gap-2">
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
                  "grid cursor-pointer grid-cols-[1fr_auto] gap-x-4 gap-y-1 rounded-2xl border-2 p-4 text-left transition-colors",
                  tier.selected
                    ? vip
                      ? "border-petrol bg-petrol text-ivory"
                      : "border-ink bg-ivory"
                    : "border-ink/15 hover:border-ink/50",
                )}
              >
                <span className="text-lg font-extrabold leading-tight tracking-[-0.02em]">
                  {tier.title}
                </span>
                <span className="text-right">
                  <span
                    className={cn(
                      "block font-extrabold leading-tight tracking-[-0.03em]",
                      tier.price ? "text-xl" : "text-[15px]",
                    )}
                  >
                    {tier.price ?? onRequestLabel}
                  </span>
                  {tier.price && (
                    <span className="block text-[13px] opacity-80">
                      {tier.quotePrice ? quoteUnitLabel(tier.quotePrice, locale) : messages.terminology.perPerson}
                    </span>
                  )}
                </span>
                {tier.selected && (
                  <span className="col-span-2 text-[15px] leading-snug opacity-90">
                    {vip ? vipTierDesc : standardTierDesc}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {transportNote && (
          <p className="mt-2 text-[13px] text-slate">{transportNote}</p>
        )}
        {!effectiveVipEnquiryMode && priceStatusLabel(activeVariant.priceRule.priceStatus, locale) && (
          <p data-testid="booking-price-status" className="mt-2 text-[13px] text-slate">
            {priceStatusLabel(activeVariant.priceRule.priceStatus, locale)}
          </p>
        )}
      </fieldset>

      {/* Travellers */}
      <fieldset>
        <legend className={labelClass}>{copy.travellers}</legend>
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
        {children > 0 && (
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3">
            {Array.from({ length: children }, (_, idx) => (
              <label key={idx} className={labelClass}>
                {fill(copy.childAge, { n: idx + 1 })}
                <select
                  data-testid={`child-age-${idx}`}
                  value={childAges[idx] ?? 8}
                  onChange={(event) =>
                    handleChildAgeChange(idx, Number(event.target.value))
                  }
                  className={cn(fieldClass, "cursor-pointer")}
                >
                  {Array.from({ length: rule.childMaxAge + 1 }, (_, age) => (
                    <option key={age} value={age}>
                      {age}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
        {!effectiveVipEnquiryMode && priceResult.capacityWarning ? (
          <p
            role="alert"
            data-testid="booking-capacity-warning"
            className="mt-2 font-semibold text-accent"
          >
            {priceResult.capacityWarning}
          </p>
        ) : (
          totalGuests >= maxParticipants && (
            <p className="mt-2 text-[15px] text-slate">
              {fill(copy.capacity, {
                min: minParticipants,
                max: maxParticipants,
              })}
            </p>
          )
        )}
      </fieldset>

      {hasHotelSchedule && (
        <div className="border-t border-ink/15 py-5" data-testid="booking-pickup-section">
          <HotelPickupPicker key={`${activeOption.citySlug}${seenSearch}`} tourSlug={tour.slug} city={activeOption.citySlug} value={pickup} onChange={setPickup} testId="booking" />
          {pickupIncomplete && (
            <p className="mt-2 text-[13px] text-slate" data-testid="booking-pickup-incomplete">
              {tx(locale, "Choose morning or afternoon to continue.", "Wybierz rano lub po południu, aby kontynuować.")}
            </p>
          )}
        </div>
      )}

      {/* Everything that can wait */}
      <details className="group border-y border-ink/15 [&[open]]:pb-5">
        <summary
          data-testid="booking-more-toggle"
          className="flex min-h-12 cursor-pointer list-none items-center justify-between font-bold [&::-webkit-details-marker]:hidden"
        >
          {copy.more}
          <Plus className="h-4 w-4 text-accent transition-transform group-open:rotate-45" />
        </summary>
        <div className="space-y-5 pt-2">
          {!hasHotelSchedule && (
          <label className={labelClass}>
            {copy.hotel}
            <input
              id="booking-hotel-input"
              data-testid="booking-hotel-input"
              type="text"
              value={hotelName}
              onChange={(event) => setHotelName(event.target.value)}
              placeholder={messages.checkout.hotelPlaceholder}
              className={fieldClass}
            />
          </label>
          )}
          {!hasHotelSchedule && pickupOptions.length > 0 && (
            <label className={labelClass}>
              {copy.pickup}
              <select
                id="booking-pickup-select"
                data-testid="booking-pickup-select"
                value={selectedPickupId}
                onChange={(event) => setCustomPickupId(event.target.value)}
                className={cn(fieldClass, "cursor-pointer")}
              >
                {pickupOptions.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} (
                    {pickupWindowText(
                      loc.pickupWindow,
                      activeOption.schedule.departureTime,
                      locale,
                    )}
                    )
                  </option>
                ))}
              </select>
            </label>
          )}
          <div>
            <label htmlFor="booking-language-select" className={labelClass}>
              {copy.language}
            </label>
            <select
              id="booking-language-select"
              data-testid="booking-language-select"
              value={guidingLanguage}
              onChange={(event) =>
                setGuidingLanguage(event.target.value as GuideLanguage | "")
              }
              className={cn(fieldClass, "cursor-pointer")}
            >
              <option value="">{copy.noPreference}</option>
              {TEAM_LANGUAGES.map((code) => (
                <option key={code} value={code}>
                  {formatGuideLanguages([code], locale)}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[13px] text-slate">{copy.languageNote}</p>
          </div>
          <label className={labelClass}>
            {copy.requests}
            <textarea
              data-testid="booking-requests-input"
              rows={2}
              maxLength={600}
              value={specialRequests}
              onChange={(event) => setSpecialRequests(event.target.value)}
              placeholder={copy.requestsHint}
              className={cn(fieldClass, "h-auto py-3")}
            />
          </label>
        </div>
      </details>

      {/* Code */}
      <div className="!mt-5">
        <label htmlFor="booking-promo-input" className={labelClass}>
          {copy.promo}
        </label>
        <div className="flex items-end gap-3">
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
            className={fieldClass}
          />
          <Button
            variant="outline"
            size="sm"
            data-testid="booking-promo-apply"
            onClick={handleApplyPromo}
            className="min-h-11 shrink-0 border-ink/25"
          >
            {promoMessages.applyBtn}
          </Button>
        </div>
        {activeDiscount && (
          <p className="mt-2 flex items-center justify-between gap-3 text-[15px] font-semibold text-olive">
            <span>
              {promoMessages.appliedNote}: {activeDiscount.code}
            </span>
            <button
              type="button"
              data-testid="booking-promo-remove"
              onClick={handleRemovePromo}
              className="min-h-11 cursor-pointer text-ink underline underline-offset-4"
            >
              {promoMessages.removeBtn}
            </button>
          </p>
        )}
        {displayedPromoError && (
          <p
            role="alert"
            data-testid="booking-promo-error"
            className="mt-2 text-[15px] font-semibold text-accent"
          >
            {displayedPromoError}
          </p>
        )}
        {!activeDiscount && !displayedPromoError && (
          <p className="mt-2 text-[13px] text-slate">{promoMessages.hint}</p>
        )}
      </div>

      {/* Price */}
      <div className="border-t border-ink/15 pt-5">
        <dl className="space-y-1.5">
          {effectiveIsOnRequest ||
          priceResult.adultUnitPrice === null ||
          priceResult.adultSubtotal === null ||
          priceResult.baseTotal === null ? (
            priceRow(copy.quote, onRequestLabel, "price-base-subtotal")
          ) : (
            <>
              {children > 0 ? (
                <>
                  {priceRow(
                    `${copy.adults}, ${adults} × ${money(priceResult.adultUnitPrice)}`,
                    money(priceResult.adultSubtotal),
                    "price-adult-subtotal",
                  )}
                  {priceResult.chargeableChildren > 0 &&
                    priceResult.childUnitPrice !== null &&
                    priceRow(
                      `${copy.children} ${copy.childDiscount}, ${priceResult.chargeableChildren} × ${money(priceResult.childUnitPrice ?? 0)}`,
                      money(priceResult.childSubtotal ?? 0),
                      "price-child-subtotal",
                    )}
                  {priceResult.freeChildren > 0 &&
                    priceRow(
                      `${copy.children}, ${priceResult.freeChildren}`,
                      copy.free,
                    )}
                  {priceResult.childRatePending &&
                    priceRow(
                      `${copy.children}, ${children}`,
                      tx(locale, "rate with your quote", "cena w wycenie"),
                      "price-child-pending",
                    )}
                  <span data-testid="price-base-subtotal" className="sr-only">
                    {money(priceResult.baseTotal)}
                  </span>
                </>
              ) : (
                priceRow(
                  `${copy.adults}, ${adults} × ${money(priceResult.adultUnitPrice)}`,
                  money(priceResult.baseTotal),
                  "price-base-subtotal",
                )
              )}
              {activeDiscount && activeDiscount.amount > 0 && (
                <div data-testid="booking-discount-row">
                  {priceRow(
                    activeDiscount.label,
                    `−${money(activeDiscount.amount)}`,
                    undefined,
                    "text-olive",
                  )}
                </div>
              )}
            </>
          )}
        </dl>

        {!inSheet && (
          <>
            <div className="mt-4 flex items-end justify-between gap-4">
              <span className="text-lg font-bold">{bp.totalLabel}</span>
              <span
                data-testid="booking-total-price"
                aria-live="polite"
                className={cn(
                  "text-right font-extrabold leading-none tracking-[-0.05em]",
                  effectiveIsOnRequest ? "text-2xl" : "text-[2.6rem]",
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
              className="mt-5 w-full"
            >
              {primaryCtaLabel}
            </Button>
          </>
        )}
        <p className="mt-4 text-[13px] leading-relaxed text-slate">
          {effectiveIsOnRequest
            ? `${bp.priceOnRequestNote} `
            : priceResult.deposit.amountDueNow !== null &&
              `${fill(copy.deposit, {
                pct: rule.depositPercentage,
                amount: formatPrice(
                  priceResult.deposit.amountDueNow,
                  priceResult.currency,
                  { showDecimals: true, locale },
                ),
              })} `}
          {getSiteCopy(locale).demo.terms} {cancellationSummary} {copy.demo}
        </p>
      </div>
    </div>
  );

  const vipField = (
    label: string,
    type: string,
    value: string,
    onChange: (value: string) => void,
    required = true,
  ) => (
    <label className={labelClass}>
      {label}
      <input
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={fieldClass}
      />
    </label>
  );

  return (
    <>
      {isDesktop && (
        <aside
          id="book"
          aria-label={copy.title}
          data-testid="desktop-booking-module"
          className="scroll-mt-28 rounded-[1.75rem] bg-linen p-6 xl:p-8"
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
              onClick={() => setIsMobileSheetOpen(true)}
              className="shrink-0"
            >
              {copy.configure}
            </Button>
          </div>
        </div>
      )}

      {!isDesktop && (
        <BottomSheet
          isOpen={isMobileSheetOpen}
          onClose={() => setIsMobileSheetOpen(false)}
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
          <form onSubmit={handleVipEnquirySubmit} className="space-y-5">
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
            <div className="grid gap-5 sm:grid-cols-2">
              {vipField(
                messages.checkout.firstName,
                "text",
                vipFirstName,
                setVipFirstName,
              )}
              {vipField(
                messages.checkout.lastName,
                "text",
                vipLastName,
                setVipLastName,
              )}
              {vipField(messages.checkout.email, "email", vipEmail, setVipEmail)}
              {vipField(messages.checkout.phone, "tel", vipPhone, setVipPhone)}
            </div>
            {vipField(copy.hotel, "text", vipHotel, setVipHotel, false)}
            <label className={labelClass}>
              {copy.requests}
              <textarea
                rows={3}
                value={vipNotes}
                onChange={(event) => setVipNotes(event.target.value)}
                placeholder={copy.requestsHint}
                className={cn(fieldClass, "h-auto py-3")}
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

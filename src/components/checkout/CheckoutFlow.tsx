"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldErrors } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  Users,
  X,
} from "lucide-react";
import { formatGuideLanguages } from "@/components/about/GuideCard";
import {
  clearCheckoutCustomer,
  clearCheckoutProgress,
  createCheckoutContactSchema,
  createCheckoutPickupSchema,
  getSavedCheckoutCustomer,
  getSavedCheckoutCustomerDraft,
  getSavedCheckoutProgress,
  getSavedCheckoutTravellers,
  resolvePickupLocationsForOption,
  resolveTourAndSelection,
  saveCheckoutCustomer,
  saveCheckoutCustomerDraft,
  saveCheckoutProgress,
  saveCheckoutTravellers,
  type CheckoutContactInfo,
  type CheckoutCustomerInfo,
  type CheckoutPageStep,
  type CheckoutPickupInfo,
} from "@/components/checkout/checkoutSession";
import { CheckoutStepper } from "@/components/checkout/CheckoutStepper";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { VerificationBadge } from "@/components/ui/VerificationBadge";
import { getCategoryMeta, getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  getNextAvailableDates,
  isDateAvailableForTour,
} from "@/lib/availability";
import {
  CHECKOUT_GUIDE_LANGUAGES,
  getCheckoutCopy,
} from "@/lib/i18n/checkoutCopy";
import {
  formatDateLocalized,
  formatDurationLocalized,
  formatPartySummary,
  formatPriceEur,
  localizeAvailabilityResult,
} from "@/lib/i18n/formatting";
import { calculateBookingPrice, validatePromoCode } from "@/lib/pricing";
import { bookingService } from "@/lib/services/bookingService";
import {
  getExperienceTierLabel,
  getOptionTierBadgeLabel,
  getPaymentModeLabel,
  getPricingBasisLabel,
} from "@/lib/terminology";
import { cn } from "@/lib/utils";
import type {
  CheckoutDraft,
  DepartureCity,
  DepartureHubSlug,
  GuideLanguage,
  PickupLocation,
  Tour,
  Traveller,
} from "@/types/domain";

export interface CheckoutFlowProps {
  tours: Tour[];
  departureCities: DepartureCity[];
  pickupLocations: PickupLocation[];
}

interface QuickDemoPreset {
  tourSlug: string;
  citySlug: DepartureHubSlug;
  variantPreference: "group" | "private";
  label: string;
  note: string;
}

interface AdditionalGuestEntry {
  firstName: string;
  lastName: string;
  type: "adult" | "child" | "infant";
  age?: number;
  notes?: string;
}

const CONTACT_FIELD_ORDER: (keyof CheckoutContactInfo)[] = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "whatsapp",
  "nationality",
];

const PICKUP_FIELD_ORDER: (keyof CheckoutPickupInfo)[] = [
  "pickupHotel",
  "leadTravellerNotes",
  "specialRequests",
];

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollPageToTop() {
  if (typeof window === "undefined") return;
  window.scrollTo({
    top: 0,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
}

export function CheckoutFlow({
  tours,
  departureCities,
  pickupLocations,
}: CheckoutFlowProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const mc = messages.checkout;
  const copy = getCheckoutCopy(locale).checkout;
  const router = useRouter();
  const {
    checkoutDraft,
    setCheckoutDraft,
    setPreferredDepartureCity,
    isHydrated,
  } = useTravelPreferences();

  const quickDemoPresets: QuickDemoPreset[] = useMemo(
    () =>
      isPl
        ? [
            {
              tourSlug: "el-jem-kairouan-monastir-heritage",
              citySlug: "monastir",
              variantPreference: "group",
              label: "Dziedzictwo Sahelu · Standard",
              note: "Wyjazd z Monastiru · Cena za osobę · Zaliczka 30%",
            },
            {
              tourSlug: "two-day-sahara-express",
              citySlug: "monastir",
              variantPreference: "group",
              label: "2-dniowy Sahara Express",
              note: "Wyjazd z Monastiru · Nocleg na pustyni · Dodatki opcjonalne",
            },
            {
              tourSlug: "tunis-medina-carthage-sidi-bou-said",
              citySlug: "hammamet",
              variantPreference: "private",
              label: "Tunis i Kartagina · Opcja VIP",
              note: "Wyjazd z Hammametu · Cena VIP za osobę",
            },
            {
              tourSlug: "two-day-private-desert-camp-starlight",
              citySlug: "monastir",
              variantPreference: "private",
              label: "Obóz VIP na pustyni · Na zapytanie",
              note: "Zapytanie o wycenę indywidualną · Bez opłat",
            },
          ]
        : [
            {
              tourSlug: "el-jem-kairouan-monastir-heritage",
              citySlug: "monastir",
              variantPreference: "group",
              label: "Sahel Heritage · Standard",
              note: "Monastir departure · Per-person pricing · 30% deposit eligible",
            },
            {
              tourSlug: "two-day-sahara-express",
              citySlug: "monastir",
              variantPreference: "group",
              label: "2-Day Sahara Express",
              note: "Monastir departure · Overnight desert camp · Optional extras",
            },
            {
              tourSlug: "tunis-medina-carthage-sidi-bou-said",
              citySlug: "hammamet",
              variantPreference: "private",
              label: "Tunis & Carthage · VIP Option",
              note: "Hammamet departure · VIP price per person",
            },
            {
              tourSlug: "two-day-private-desert-camp-starlight",
              citySlug: "monastir",
              variantPreference: "private",
              label: "VIP Desert Camp · On Request",
              note: "Tailored confirmation request · Zero card charge",
            },
          ],
    [isPl],
  );

  const [stepOverride, setStepOverride] = useState<CheckoutPageStep | null>(
    null,
  );
  const [maxReachableOverride, setMaxReachableOverride] =
    useState<CheckoutPageStep | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [promoInputOverride, setPromoInputOverride] = useState<string | null>(
    null,
  );
  const [promoError, setPromoError] = useState<string | null>(null);

  const [savedCustomerOverride, setSavedCustomerOverride] =
    useState<CheckoutCustomerInfo | null>(null);
  const [additionalGuestsOverride, setAdditionalGuests] = useState<
    AdditionalGuestEntry[] | null
  >(null);
  const [leadNotesStep3Override, setLeadNotesStep3Override] = useState<string | null>(
    null,
  );

  const leadNotesStep3 = useMemo(() => {
    if (leadNotesStep3Override !== null) return leadNotesStep3Override;
    if (!isHydrated) return "";
    return (
      getSavedCheckoutCustomerDraft()?.leadTravellerNotes ??
      getSavedCheckoutCustomer()?.leadTravellerNotes ??
      ""
    );
  }, [leadNotesStep3Override, isHydrated]);

  const additionalGuests = useMemo<AdditionalGuestEntry[]>(() => {
    if (additionalGuestsOverride !== null) return additionalGuestsOverride;
    if (!isHydrated || !checkoutDraft) return [];
    const stored =
      checkoutDraft.travellers && checkoutDraft.travellers.length > 0
        ? checkoutDraft.travellers
        : getSavedCheckoutTravellers();
    return stored.length > 1
      ? stored.slice(1).map((t) => ({
          firstName: t.firstName ?? "",
          lastName: t.lastName ?? "",
          type: t.type ?? "adult",
          age: t.age,
          notes: t.dietaryOrAccessibilityNotes ?? "",
        }))
      : [];
  }, [additionalGuestsOverride, isHydrated, checkoutDraft]);

  const restoredForSlugRef = useRef<string | null>(null);
  const contactFormRef = useRef<HTMLFormElement | null>(null);
  const pickupFormRef = useRef<HTMLFormElement | null>(null);
  const termsCheckboxRef = useRef<HTMLInputElement | null>(null);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const contactSchema = useMemo(
    () => createCheckoutContactSchema(locale),
    [locale],
  );
  const pickupSchema = useMemo(
    () => createCheckoutPickupSchema(locale),
    [locale],
  );

  const savedCustomer = useMemo(() => {
    if (savedCustomerOverride) return savedCustomerOverride;
    if (!isHydrated) return null;
    return getSavedCheckoutCustomer();
  }, [savedCustomerOverride, isHydrated]);

  const savedContactDraft = useMemo(() => {
    if (!isHydrated) return null;
    const draft = getSavedCheckoutCustomerDraft();
    if (!draft?.firstName || !draft?.lastName || !draft?.email || !draft?.phone)
      return null;
    return {
      firstName: draft.firstName,
      lastName: draft.lastName,
      email: draft.email,
      phone: draft.phone,
      whatsapp: draft.whatsapp ?? "",
      nationality: draft.nationality ?? "",
    };
  }, [isHydrated]);

  const persistedProgress = useMemo(() => {
    if (!isHydrated || !checkoutDraft) return null;
    return getSavedCheckoutProgress(checkoutDraft.tourSlug);
  }, [isHydrated, checkoutDraft]);

  const hasContactReady = Boolean(savedCustomer || savedContactDraft);
  const hasPickupReady = Boolean(
    savedCustomer?.pickupHotel || checkoutDraft?.pickupHotel?.trim(),
  );

  const step: CheckoutPageStep = useMemo(() => {
    if (stepOverride !== null) return stepOverride;
    if (!persistedProgress) return 1;
    if (persistedProgress.step >= 3 && !hasContactReady) return 2;
    if (persistedProgress.step === 5 && !hasPickupReady) return 4;
    return persistedProgress.step;
  }, [stepOverride, persistedProgress, hasContactReady, hasPickupReady]);

  const maxReachableStep: CheckoutPageStep = useMemo(() => {
    if (maxReachableOverride !== null) return maxReachableOverride;
    if (!persistedProgress) return 1;
    if (persistedProgress.maxReachableStep >= 3 && !hasContactReady) return 2;
    if (persistedProgress.maxReachableStep === 5 && !hasPickupReady) return 4;
    return persistedProgress.maxReachableStep;
  }, [maxReachableOverride, persistedProgress, hasContactReady, hasPickupReady]);

  const setStep = (next: CheckoutPageStep) => setStepOverride(next);
  const setMaxReachableStep = (
    next: CheckoutPageStep | ((prev: CheckoutPageStep) => CheckoutPageStep),
  ) => {
    setMaxReachableOverride((prev) => {
      const current = prev ?? maxReachableStep;
      return typeof next === "function" ? next(current) : next;
    });
  };

  const resolved = useMemo(() => {
    if (!checkoutDraft) return null;
    return resolveTourAndSelection(
      tours,
      checkoutDraft.tourSlug,
      checkoutDraft.departureCitySlug,
      checkoutDraft.variantId,
    );
  }, [tours, checkoutDraft]);

  const availablePickups = useMemo(() => {
    if (!resolved) return [];
    return resolvePickupLocationsForOption(
      pickupLocations,
      resolved.departureOption.citySlug,
      resolved.departureOption.pickupLocationIds,
    );
  }, [pickupLocations, resolved]);

  const selectedPickupLocation = useMemo(() => {
    if (!checkoutDraft || availablePickups.length === 0) return undefined;
    return (
      availablePickups.find((loc) => loc.id === checkoutDraft.pickupLocationId) ??
      availablePickups[0]
    );
  }, [availablePickups, checkoutDraft]);

  const dateValidation = useMemo(() => {
    if (!resolved || !checkoutDraft) {
      return {
        available: false,
        reason: mc.validation.dateRequired,
      };
    }
    const raw = isDateAvailableForTour(
      resolved.tour,
      checkoutDraft.date,
      resolved.departureOption.citySlug,
    );
    return localizeAvailabilityResult(raw, locale, checkoutDraft.date);
  }, [resolved, checkoutDraft, locale, mc.validation.dateRequired]);

  const nextAvailableDates = useMemo(() => {
    if (!resolved) return [];
    return getNextAvailableDates(
      resolved.tour,
      resolved.departureOption.citySlug,
      4,
    );
  }, [resolved]);

  const selectedExtras = useMemo(() => {
    if (!resolved || !checkoutDraft) return [];
    return resolved.tour.optionalExtras.filter((extra) =>
      checkoutDraft.selectedExtraIds.includes(extra.id),
    );
  }, [resolved, checkoutDraft]);

  const pricing = useMemo(() => {
    if (!resolved || !checkoutDraft) return null;
    return calculateBookingPrice({
      priceRule: resolved.variant.priceRule,
      adults: checkoutDraft.adults,
      children: checkoutDraft.children,
      infants: checkoutDraft.infants,
      childAges: checkoutDraft.childAges,
      selectedExtras,
      paymentMode: checkoutDraft.paymentMode,
      promoCode: checkoutDraft.promoCode,
      tourDurationHours: resolved.departureOption.schedule.durationHours,
      tourDurationDays: resolved.departureOption.schedule.durationDays,
      locale,
    });
  }, [resolved, checkoutDraft, selectedExtras, locale]);

  const promoInput = promoInputOverride ?? checkoutDraft?.promoCode ?? "";

  // Contact form (Step 2)
  const {
    register: registerContact,
    handleSubmit: handleContactFormSubmit,
    reset: resetContactForm,
    getValues: getContactValues,
    formState: { errors: contactErrors },
  } = useForm<CheckoutContactInfo>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      whatsapp: "",
      nationality: "",
    },
  });

  // Pickup form (Step 4)
  const {
    register: registerPickup,
    handleSubmit: handlePickupFormSubmit,
    reset: resetPickupForm,
    setValue: setPickupField,
    getValues: getPickupValues,
    formState: { errors: pickupErrors },
  } = useForm<CheckoutPickupInfo>({
    resolver: zodResolver(pickupSchema),
    defaultValues: {
      pickupHotel: "",
      leadTravellerNotes: "",
      specialRequests: "",
    },
  });

  // Hydrate contact, pickup, and travellers on initial draft load
  useEffect(() => {
    if (!isHydrated || !checkoutDraft) return;
    if (restoredForSlugRef.current === checkoutDraft.tourSlug) return;
    restoredForSlugRef.current = checkoutDraft.tourSlug;

    const validatedCustomer = getSavedCheckoutCustomer();
    const customerDraft = getSavedCheckoutCustomerDraft();
    const source = customerDraft ?? validatedCustomer;

    if (source) {
      resetContactForm({
        firstName: source.firstName ?? "",
        lastName: source.lastName ?? "",
        email: source.email ?? "",
        phone: source.phone ?? "",
        whatsapp: source.whatsapp ?? "",
        nationality: source.nationality ?? "",
      });
    }

    const initialHotel =
      source?.pickupHotel ||
      checkoutDraft.hotelName ||
      checkoutDraft.pickupHotel ||
      "";
    const initialNotes = source?.leadTravellerNotes ?? "";
    const initialSpecial =
      source?.specialRequests || checkoutDraft.specialRequests || "";

    if (initialHotel || initialNotes || initialSpecial) {
      resetPickupForm({
        pickupHotel: initialHotel,
        leadTravellerNotes: initialNotes,
        specialRequests: initialSpecial,
      });
    }
  }, [isHydrated, checkoutDraft, resetContactForm, resetPickupForm]);

  // Keep additional guest rows synced to party count (total - 1 lead guest)
  const expectedAdditionalCount = checkoutDraft
    ? Math.max(
        0,
        checkoutDraft.adults - 1 + checkoutDraft.children + checkoutDraft.infants,
      )
    : 0;

  const syncedAdditionalGuests = useMemo(() => {
    if (!checkoutDraft) return [];
    const targetTypes: { type: "adult" | "child" | "infant"; age?: number }[] =
      [];
    for (let i = 1; i < checkoutDraft.adults; i += 1) {
      targetTypes.push({ type: "adult" });
    }
    for (let i = 0; i < checkoutDraft.children; i += 1) {
      targetTypes.push({
        type: "child",
        age: checkoutDraft.childAges[i] ?? 8,
      });
    }
    for (let i = 0; i < checkoutDraft.infants; i += 1) {
      targetTypes.push({ type: "infant", age: 1 });
    }
    return targetTypes.map((meta, idx) => {
      const existing = additionalGuests[idx];
      return {
        firstName: existing?.firstName ?? "",
        lastName: existing?.lastName ?? "",
        type: meta.type,
        age: meta.age,
        notes: existing?.notes ?? "",
      };
    });
  }, [checkoutDraft, additionalGuests]);

  useEffect(() => {
    if (!isHydrated || !checkoutDraft) return;
    saveCheckoutProgress({
      step,
      maxReachableStep,
      tourSlug: checkoutDraft.tourSlug,
    });
  }, [isHydrated, checkoutDraft, step, maxReachableStep]);

  const persistSessionDraft = () => {
    const c = getContactValues();
    const p = getPickupValues();
    const combined = { ...c, ...p };
    const hasAnyValue = Object.values(combined).some(
      (v) => typeof v === "string" && v.length > 0,
    );
    if (hasAnyValue) {
      saveCheckoutCustomerDraft(combined);
    }
  };

  const updateDraft = (patch: Partial<CheckoutDraft>) => {
    if (!checkoutDraft) return;
    setCheckoutDraft({
      ...checkoutDraft,
      ...patch,
      locale,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleLoadQuickDemo = (preset: QuickDemoPreset) => {
    const tour = tours.find((t) => t.slug === preset.tourSlug);
    if (!tour) return;

    const option =
      tour.departureOptions.find(
        (opt) => opt.citySlug === preset.citySlug && opt.isAvailable,
      ) ?? tour.departureOptions.find((opt) => opt.isAvailable);
    if (!option) return;

    const variant =
      option.variants.find((v) => v.tourType === preset.variantPreference) ??
      option.variants[0];
    if (!variant) return;

    const dates = getNextAvailableDates(tour, option.citySlug, 1);
    const defaultDate = dates[0] ?? new Date().toISOString().slice(0, 10);
    const pickups = resolvePickupLocationsForOption(
      pickupLocations,
      option.citySlug,
      option.pickupLocationIds,
    );

    const newDraft: CheckoutDraft = {
      countrySlug: tour.countrySlug ?? "tunisia",
      tourSlug: tour.slug,
      departureCitySlug: option.citySlug,
      variantId: variant.id,
      date: defaultDate,
      adults: Math.max(2, variant.priceRule.minParticipants),
      children: 0,
      infants: 0,
      childAges: [],
      selectedExtraIds: [],
      pickupLocationId: pickups[0]?.id,
      pickupHotel: "",
      hotelName: "",
      paymentMode:
        variant.priceRule.basis === "on-request"
          ? "pay-later"
          : variant.priceRule.depositPercentage > 0 &&
              variant.priceRule.depositPercentage < 100
            ? "deposit"
            : "full",
      specialRequests: "",
      locale,
      experienceTierLabel: getExperienceTierLabel(variant.tourType, locale),
      updatedAt: new Date().toISOString(),
    };

    clearCheckoutProgress();
    restoredForSlugRef.current = tour.slug;
    setPreferredDepartureCity(option.citySlug);
    setCheckoutDraft(newDraft);
    setStep(1);
    setMaxReachableStep(1);
  };

  const handleDepartureCityChange = (citySlug: DepartureHubSlug) => {
    if (!resolved || !checkoutDraft) return;
    const nextOption = resolved.tour.departureOptions.find(
      (opt) => opt.citySlug === citySlug && opt.isAvailable,
    );
    if (!nextOption) return;

    const matchingVariant =
      nextOption.variants.find(
        (v) => v.tourType === resolved.variant.tourType,
      ) ?? nextOption.variants[0];
    const nextPickups = resolvePickupLocationsForOption(
      pickupLocations,
      citySlug,
      nextOption.pickupLocationIds,
    );

    const isCurrentDateOk = isDateAvailableForTour(
      resolved.tour,
      checkoutDraft.date,
      citySlug,
    ).available;
    const nextValidDate = isCurrentDateOk
      ? checkoutDraft.date
      : (getNextAvailableDates(resolved.tour, citySlug, 1)[0] ??
        checkoutDraft.date);

    setPreferredDepartureCity(citySlug);
    updateDraft({
      departureCitySlug: citySlug,
      variantId: matchingVariant.id,
      experienceTierLabel: getExperienceTierLabel(
        matchingVariant.tourType,
        locale,
      ),
      pickupLocationId: nextPickups[0]?.id,
      date: nextValidDate,
      paymentMode:
        matchingVariant.priceRule.basis === "on-request"
          ? "pay-later"
          : checkoutDraft.paymentMode,
    });
  };

  const handleVariantChange = (variantId: string) => {
    if (!resolved || !checkoutDraft) return;
    const nextVariant = resolved.departureOption.variants.find(
      (v) => v.id === variantId,
    );
    if (!nextVariant) return;

    updateDraft({
      variantId,
      experienceTierLabel: getExperienceTierLabel(nextVariant.tourType, locale),
      paymentMode:
        nextVariant.priceRule.basis === "on-request"
          ? "pay-later"
          : checkoutDraft.paymentMode,
    });
  };

  const handleAdultsChange = (delta: number) => {
    if (!checkoutDraft || !resolved) return;
    const maxP = resolved.variant.priceRule.maxParticipants;
    const nextAdults = Math.max(1, checkoutDraft.adults + delta);
    const total = nextAdults + checkoutDraft.children + checkoutDraft.infants;
    if (delta > 0 && total > maxP) return;
    updateDraft({ adults: nextAdults });
  };

  const handleChildrenChange = (delta: number) => {
    if (!checkoutDraft || !resolved) return;
    const maxP = resolved.variant.priceRule.maxParticipants;
    const nextChildren = Math.max(0, checkoutDraft.children + delta);
    const total = checkoutDraft.adults + nextChildren + checkoutDraft.infants;
    if (delta > 0 && total > maxP) return;

    const nextAges = [...checkoutDraft.childAges];
    while (nextAges.length < nextChildren) {
      nextAges.push(8);
    }
    if (nextAges.length > nextChildren) {
      nextAges.length = nextChildren;
    }

    updateDraft({
      children: nextChildren,
      childAges: nextAges,
    });
  };

  const handleChildAgeChange = (index: number, age: number) => {
    if (!checkoutDraft) return;
    const nextAges = [...checkoutDraft.childAges];
    nextAges[index] = age;
    updateDraft({ childAges: nextAges });
  };

  const handleInfantsChange = (delta: number) => {
    if (!checkoutDraft || !resolved) return;
    const maxP = resolved.variant.priceRule.maxParticipants;
    const nextInfants = Math.max(0, checkoutDraft.infants + delta);
    const total = checkoutDraft.adults + checkoutDraft.children + nextInfants;
    if (delta > 0 && total > maxP) return;
    updateDraft({ infants: nextInfants });
  };

  const handleToggleExtra = (extraId: string) => {
    if (!checkoutDraft) return;
    const exists = checkoutDraft.selectedExtraIds.includes(extraId);
    const nextIds = exists
      ? checkoutDraft.selectedExtraIds.filter((id) => id !== extraId)
      : [...checkoutDraft.selectedExtraIds, extraId];
    updateDraft({ selectedExtraIds: nextIds });
  };

  const handleContinueFromStep1 = () => {
    if (!resolved || !checkoutDraft || !pricing) return;
    if (!dateValidation.available) return;
    if (pricing.capacityExceeded || pricing.belowMinimumParticipants) return;

    const draftHotel =
      checkoutDraft.hotelName?.trim() || checkoutDraft.pickupHotel.trim();
    if (draftHotel.length > 0 && !getPickupValues().pickupHotel) {
      setPickupField("pickupHotel", draftHotel, { shouldValidate: false });
    }
    if (
      checkoutDraft.specialRequests.trim().length > 0 &&
      !getPickupValues().specialRequests
    ) {
      setPickupField("specialRequests", checkoutDraft.specialRequests.trim(), {
        shouldValidate: false,
      });
    }

    setStep(2);
    setMaxReachableStep((prev) => (prev < 2 ? 2 : prev));
    scrollPageToTop();
  };

  const handleAutofillDemoCustomer = () => {
    const sampleHotel =
      checkoutDraft?.hotelName?.trim() ||
      checkoutDraft?.pickupHotel.trim() ||
      "Iberostar Selection Kuriat Palace, Skanes";

    const sample: CheckoutCustomerInfo = isPl
      ? {
          firstName: "Marek",
          lastName: "Kowalski",
          email: "marek.kowalski@example.test",
          phone: "+48 500 120 340",
          whatsapp: "+48 500 120 340",
          nationality: "Polska",
          pickupHotel: sampleHotel,
          leadTravellerNotes: "Brak ograniczeń ruchowych.",
          specialRequests:
            checkoutDraft?.specialRequests.trim() ||
            "Preferowany przewodnik mówiący po polsku lub angielsku.",
        }
      : {
          firstName: "Claire",
          lastName: "Bennett",
          email: "claire.bennett@example.test",
          phone: "+44 7700 900112",
          whatsapp: "+44 7700 900112",
          nationality: "United Kingdom",
          pickupHotel: sampleHotel,
          leadTravellerNotes: "No mobility restrictions.",
          specialRequests:
            checkoutDraft?.specialRequests.trim() ||
            "Prefer English-speaking guide.",
        };

    resetContactForm({
      firstName: sample.firstName,
      lastName: sample.lastName,
      email: sample.email,
      phone: sample.phone,
      whatsapp: sample.whatsapp,
      nationality: sample.nationality,
    });
    resetPickupForm({
      pickupHotel: sample.pickupHotel,
      leadTravellerNotes: sample.leadTravellerNotes,
      specialRequests: sample.specialRequests,
    });
    setLeadNotesStep3Override(sample.leadTravellerNotes ?? "");
    saveCheckoutCustomerDraft(sample);
  };

  const handleContactInvalid = (errors: FieldErrors<CheckoutContactInfo>) => {
    const firstInvalidKey = CONTACT_FIELD_ORDER.find((field) =>
      Boolean(errors[field]),
    );
    if (!firstInvalidKey) return;
    const el = document.getElementById(firstInvalidKey);
    if (el) {
      el.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center",
      });
      el.focus({ preventScroll: true });
    }
  };

  const handleContactSubmit = handleContactFormSubmit((data) => {
    const pickupVals = getPickupValues();
    saveCheckoutCustomerDraft({
      ...data,
      ...pickupVals,
    });
    setStep(3);
    setMaxReachableStep((prev) => (prev < 3 ? 3 : prev));
    scrollPageToTop();
  }, handleContactInvalid);

  const buildTravellersList = (): Traveller[] => {
    const c = getContactValues();
    const lead: Traveller = {
      firstName: c.firstName.trim() || savedCustomer?.firstName || "Guest",
      lastName: c.lastName.trim() || savedCustomer?.lastName || "Lead",
      type: "adult",
      dietaryOrAccessibilityNotes: leadNotesStep3.trim() || undefined,
    };

    const extras: Traveller[] = syncedAdditionalGuests.map((guest, idx) => {
      const defaultFirst =
        guest.type === "child"
          ? isPl
            ? `Dziecko ${idx + 1}`
            : `Child ${idx + 1}`
          : guest.type === "infant"
            ? isPl
              ? `Niemowlę ${idx + 1}`
              : `Infant ${idx + 1}`
            : isPl
              ? `Uczestnik ${idx + 2}`
              : `Guest ${idx + 2}`;
      return {
        firstName: guest.firstName.trim() || defaultFirst,
        lastName:
          guest.lastName.trim() ||
          c.lastName.trim() ||
          savedCustomer?.lastName ||
          (isPl ? "Towarzysz" : "Party"),
        type: guest.type,
        age: guest.age,
        dietaryOrAccessibilityNotes: guest.notes?.trim() || undefined,
      };
    });

    return [lead, ...extras];
  };

  const handleContinueFromStep3 = () => {
    const travellersList = buildTravellersList();
    saveCheckoutTravellers(travellersList);
    setPickupField("leadTravellerNotes", leadNotesStep3.trim(), {
      shouldValidate: false,
    });
    if (checkoutDraft) {
      updateDraft({ travellers: travellersList });
    }
    persistSessionDraft();
    setStep(4);
    setMaxReachableStep((prev) => (prev < 4 ? 4 : prev));
    scrollPageToTop();
  };

  const handlePickupInvalid = (errors: FieldErrors<CheckoutPickupInfo>) => {
    const firstInvalidKey = PICKUP_FIELD_ORDER.find((field) =>
      Boolean(errors[field]),
    );
    if (!firstInvalidKey) return;
    const el = document.getElementById(firstInvalidKey);
    if (el) {
      el.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center",
      });
      el.focus({ preventScroll: true });
    }
  };

  const handlePickupSubmit = handlePickupFormSubmit((pickupData) => {
    const contactVals = getContactValues();
    const combined: CheckoutCustomerInfo = {
      firstName: contactVals.firstName.trim(),
      lastName: contactVals.lastName.trim(),
      email: contactVals.email.trim(),
      phone: contactVals.phone.trim(),
      whatsapp: contactVals.whatsapp?.trim() || "",
      nationality: contactVals.nationality.trim(),
      pickupHotel: pickupData.pickupHotel.trim(),
      leadTravellerNotes:
        leadNotesStep3.trim() || pickupData.leadTravellerNotes?.trim() || "",
      specialRequests: pickupData.specialRequests?.trim() || "",
    };

    saveCheckoutCustomer(combined);
    setSavedCustomerOverride(combined);

    if (checkoutDraft) {
      updateDraft({
        pickupHotel: combined.pickupHotel,
        hotelName: combined.pickupHotel,
        specialRequests: combined.specialRequests ?? "",
        pickupLocationId:
          checkoutDraft.pickupLocationId ?? selectedPickupLocation?.id,
      });
    }

    setStep(5);
    setMaxReachableStep(5);
    scrollPageToTop();
  }, handlePickupInvalid);

  const handleApplyPromo = () => {
    if (!resolved || !checkoutDraft || !pricing) return;
    setPromoError(null);
    const basePlusExtras =
      pricing.baseTotal !== null
        ? pricing.baseTotal + pricing.extrasTotal
        : null;
    const result = validatePromoCode(promoInput, {
      isOnRequest: pricing.isOnRequest,
      basePlusExtrasTotal: basePlusExtras,
      tourDurationHours: resolved.departureOption.schedule.durationHours,
      tourDurationDays: resolved.departureOption.schedule.durationDays,
      locale,
    });

    if (!result.valid) {
      setPromoError(result.reason ?? mc.promo.invalidUnknown);
      return;
    }

    setPromoInputOverride(result.code);
    updateDraft({
      promoCode: result.code,
      discountAmount: result.discountAmount,
      discountLabel: result.label ?? undefined,
    });
  };

  const handleRemovePromo = () => {
    setPromoError(null);
    setPromoInputOverride("");
    updateDraft({
      promoCode: undefined,
      discountAmount: undefined,
      discountLabel: undefined,
    });
  };

  const handleStep5Proceed = () => {
    setTermsError(null);
    setSubmitError(null);

    if (!termsAccepted) {
      setTermsError(
        isPl
          ? "Potwierdź zapoznanie się z podsumowaniem rezerwacji i warunkami trybu podglądu przed przejściem dalej."
          : "Please confirm that you have reviewed the booking summary and demo terms before continuing.",
      );
      if (termsCheckboxRef.current) {
        termsCheckboxRef.current.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "center",
        });
        termsCheckboxRef.current.focus({ preventScroll: true });
      }
      return;
    }

    if (!resolved || !checkoutDraft || !pricing) return;

    const customer = savedCustomer ?? getSavedCheckoutCustomer();
    if (!customer) {
      setStep(2);
      return;
    }

    if (pricing.isOnRequest) {
      setIsSubmitting(true);
      try {
        const travellersList = buildTravellersList();
        const booking = bookingService.createBooking({
          countrySlug:
            checkoutDraft.countrySlug ?? resolved.tour.countrySlug ?? "tunisia",
          tour: resolved.tour,
          departureCitySlug: resolved.departureOption.citySlug,
          variantId: resolved.variant.id,
          date: checkoutDraft.date,
          adults: checkoutDraft.adults,
          children: checkoutDraft.children,
          infants: checkoutDraft.infants,
          childAges: checkoutDraft.childAges,
          selectedExtraIds: checkoutDraft.selectedExtraIds,
          pickupLocationId:
            checkoutDraft.pickupLocationId ?? selectedPickupLocation?.id,
          pickupHotel: customer.pickupHotel,
          hotelName: customer.pickupHotel,
          leadTraveller: {
            firstName: customer.firstName,
            lastName: customer.lastName,
            email: customer.email,
            phone: customer.phone,
            whatsapp: customer.whatsapp || undefined,
            nationality: customer.nationality,
            type: "adult",
            dietaryOrAccessibilityNotes:
              customer.leadTravellerNotes || undefined,
          },
          travellers: travellersList,
          promoCode: checkoutDraft.promoCode,
          paymentMode: "pay-later",
          specialRequests: customer.specialRequests || undefined,
          guidingLanguage: checkoutDraft.guidingLanguage,
          locale,
          experienceTierLabel: getExperienceTierLabel(
            resolved.variant.tourType,
            locale,
          ),
        });

        setCheckoutDraft(null);
        clearCheckoutCustomer();
        router.push(`/${locale}/booking/confirmation/${booking.reference}`);
      } catch (err) {
        setSubmitError(
          err instanceof Error
            ? err.message
            : isPl
              ? "Nie udało się zapisać zapytania o potwierdzenie."
              : "Unable to create your confirmation request.",
        );
        setIsSubmitting(false);
      }
      return;
    }

    router.push(`/${locale}/checkout/payment`);
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-14 w-full border-b border-sand bg-linen/50 animate-pulse" />
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 h-96 rounded-xl border border-sand bg-linen/40 animate-pulse" />
          <div className="lg:col-span-4 h-72 rounded-xl border border-sand bg-linen/40 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!checkoutDraft || !resolved || !pricing) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <EmptyState
          title={mc.noDraftTitle}
          description={mc.noDraftBody}
          actionLabel={mc.browseToursBtn}
          actionHref={`/${locale}/tours`}
          secondaryAction={
            <LocaleLink
              href="/booking/manage"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              {messages.booking.manage.lookupBtn}
            </LocaleLink>
          }
        />

        <section
          aria-labelledby="quick-demo-drafts-heading"
          className="border-t border-sand pt-8 space-y-6"
        >
          <div className="border-b border-sand pb-4">
            <p className="tabular-nums text-[13px] text-petrol">
              {isPl ? "Pomocnik podglądu" : "Preview Helper"}
            </p>
            <h2
              id="quick-demo-drafts-heading"
              className="mt-1 font-display text-xl sm:text-2xl text-ink"
            >
              {isPl
                ? "Rozpocznij rezerwację od przykładowej wycieczki"
                : "Start Checkout with a Sample Excursion"}
            </h2>
            <p className="mt-1 text-sm text-slate">
              {isPl
                ? "Wybierz dowolny przykład, aby wypełnić szkic rezerwacji najbliższym dostępnym terminem i przetestować kalkulację cen."
                : "Select any preset to populate your booking draft with the next valid departure date and inspect illustrative pricing rules."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {quickDemoPresets.map((preset) => (
              <button
                key={`${preset.tourSlug}-${preset.variantPreference}`}
                type="button"
                data-testid={`quick-demo-${preset.tourSlug}`}
                onClick={() => handleLoadQuickDemo(preset)}
                className="group flex flex-col justify-between rounded-xl border border-sand bg-linen/45 p-5 text-left transition-colors hover:border-terracotta hover:bg-ivory cursor-pointer"
              >
                <div>
                  <span className="tabular-nums text-[13px] text-accent">
                    {preset.label}
                  </span>
                  <p className="mt-1.5 font-display text-lg text-ink group-hover:text-accent">
                    {tours.find((t) => t.slug === preset.tourSlug)?.title ??
                      preset.tourSlug}
                  </p>
                  <p className="mt-1.5 text-xs text-slate leading-relaxed">
                    {preset.note}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 tabular-nums text-[13px] font-semibold text-petrol">
                  {isPl ? "Wczytaj do rezerwacji" : "Load into Checkout"}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const { tour, departureOption, variant } = resolved;
  const coverImage =
    tour.images.find((img) => img.isPrimary) ?? tour.images[0] ?? null;
  const hubMeta =
    getDepartureHubMeta(departureOption.citySlug, locale) ??
    departureCities.find((c) => c.slug === departureOption.citySlug);
  const categoryMeta = getCategoryMeta(tour.category, locale);
  const depositEligible =
    !pricing.isOnRequest &&
    variant.priceRule.depositPercentage > 0 &&
    variant.priceRule.depositPercentage < 100;

  const isStep1Blocked =
    !dateValidation.available ||
    pricing.capacityExceeded ||
    pricing.belowMinimumParticipants;

  const totalDisplayLabel = pricing.isOnRequest
    ? messages.terminology.priceOnRequest
    : formatPriceEur(pricing.total, locale);
  const dueNowDisplayLabel = pricing.isOnRequest
    ? messages.terminology.priceOnRequest
    : formatPriceEur(pricing.deposit.amountDueNow, locale);

  const experienceTierLabel = getExperienceTierLabel(variant.tourType, locale);
  const currentContact = getContactValues();
  const childRateUnconfirmed =
    pricing.chargeableChildren > 0 &&
    !pricing.isOnRequest &&
    (variant.priceRule.childPrice === null ||
      variant.priceRule.childPrice === undefined);
  const guidingLanguageLabel = checkoutDraft.guidingLanguage
    ? formatGuideLanguages([checkoutDraft.guidingLanguage], locale)
    : null;

  const renderPriceBreakdown = (withTestIds: boolean) => (
    <>
      <dl className="space-y-2.5 text-sm">
        <div className="flex items-start justify-between gap-3">
          <dt className="text-slate min-w-0">
            <span className="block font-medium text-ink">{variant.title}</span>
            <span className="block tabular-nums text-[13px] text-petrol">
              {experienceTierLabel}
            </span>
            <span className="text-xs text-slate">
              {getPricingBasisLabel(pricing.basis, locale)} ·{" "}
              {formatPartySummary(
                pricing.adults,
                pricing.children,
                pricing.infants,
                locale,
              )}
            </span>
          </dt>
          <dd
            data-testid={withTestIds ? "checkout-base-total" : undefined}
            className="tabular-nums font-semibold text-ink shrink-0"
          >
            {pricing.isOnRequest
              ? messages.tourCard.onRequest
              : formatPriceEur(pricing.baseTotal, locale)}
          </dd>
        </div>

        {!pricing.isOnRequest && pricing.adultUnitPrice !== null && (
          <div className="space-y-1.5 border-t border-sand/70 pt-2.5 text-xs">
            <div
              data-testid={withTestIds ? "checkout-adults-subtotal" : undefined}
              className="flex items-center justify-between gap-2 text-slate"
            >
              <dt>
                {copy.adultsSubtotal} ({pricing.adults} ×{" "}
                {formatPriceEur(pricing.adultUnitPrice, locale)})
              </dt>
              <dd className="tabular-nums font-medium text-ink shrink-0">
                {formatPriceEur(pricing.adultSubtotal, locale)}
              </dd>
            </div>

            {pricing.chargeableChildren > 0 && pricing.childUnitPrice !== null && (
              <div
                data-testid={
                  withTestIds ? "checkout-children-subtotal" : undefined
                }
                className="flex items-center justify-between gap-2 text-slate"
              >
                <dt>
                  {copy.childrenSubtotal} ({pricing.chargeableChildren} ×{" "}
                  {formatPriceEur(pricing.childUnitPrice, locale)})
                </dt>
                <dd className="tabular-nums font-medium text-ink shrink-0">
                  {formatPriceEur(pricing.childSubtotal, locale)}
                </dd>
              </div>
            )}

            {childRateUnconfirmed && (
              <p
                data-testid={
                  withTestIds ? "checkout-child-rate-note" : undefined
                }
                className="rounded-lg border border-sand bg-ivory px-2.5 py-2 text-[12px] leading-relaxed text-slate"
              >
                {copy.childRateToBeConfirmed}
              </p>
            )}
          </div>
        )}

        {guidingLanguageLabel && (
          <div
            data-testid={withTestIds ? "checkout-guiding-language-row" : undefined}
            className="flex items-center justify-between gap-2 border-t border-sand/70 pt-2.5 text-xs text-slate"
          >
            <dt>{copy.guidingLanguageSummaryLabel}</dt>
            <dd className="font-medium text-ink text-right">
              {guidingLanguageLabel}
            </dd>
          </div>
        )}

        {pricing.freeChildren > 0 && (
          <div className="flex items-center justify-between gap-2 text-xs text-olive">
            <dt>
              {isPl
                ? `Bezpłatny udział dzieci (poniżej ${variant.priceRule.freeUnderAge} lat)`
                : `Free child allowance (under ${variant.priceRule.freeUnderAge} yrs)`}
            </dt>
            <dd className="tabular-nums shrink-0">
              {isPl
                ? `${pricing.freeChildren} gratis`
                : `${pricing.freeChildren} free`}
            </dd>
          </div>
        )}

        {pricing.extrasBreakdown.length > 0 && (
          <div className="border-t border-sand/70 pt-2.5 space-y-2">
            <dt className="tabular-nums text-[13px] text-slate">
              {messages.tourDetail.optionalExtrasTitle}
            </dt>
            {pricing.extrasBreakdown.map((extra) => (
              <div
                key={extra.extraId}
                className="flex items-start justify-between gap-2 text-xs"
              >
                <span className="text-ink min-w-0">
                  {extra.title}{" "}
                  <span className="text-slate">
                    ({extra.quantity} × {formatPriceEur(extra.unitPrice, locale)})
                  </span>
                </span>
                <span className="tabular-nums font-medium text-ink shrink-0">
                  {formatPriceEur(extra.lineTotal, locale)}
                </span>
              </div>
            ))}
          </div>
        )}

        {pricing.discount && (
          <div
            data-testid={withTestIds ? "checkout-discount-row" : undefined}
            className="flex items-center justify-between gap-2 border-t border-sand/70 pt-2.5 text-xs font-semibold text-olive"
          >
            <dt className="inline-flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>
                {mc.promo.discountLabel} ({pricing.discount.code} · −
                {pricing.discount.percentage}%)
              </span>
            </dt>
            <dd className="tabular-nums shrink-0">
              −{formatPriceEur(pricing.discount.amount, locale)}
            </dd>
          </div>
        )}

        <div className="border-t border-sand pt-3 flex items-baseline justify-between gap-3">
          <dt className="font-display text-lg text-ink">
            {messages.tourDetail.bookingPanel.totalLabel}
          </dt>
          <dd
            data-testid={withTestIds ? "checkout-total-price" : undefined}
            className="font-display text-xl text-ink shrink-0"
          >
            {totalDisplayLabel}
          </dd>
        </div>

        {!pricing.isOnRequest && (
          <div className="rounded-xl border border-sand bg-ivory p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate">
                {messages.booking.voucher.paymentMode}
              </span>
              <span className="font-semibold text-ink text-right">
                {getPaymentModeLabel(
                  pricing.deposit.mode,
                  locale,
                  pricing.deposit.depositPercentage,
                )}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate">
                {messages.booking.voucher.simulatedAmount}
              </span>
              <span
                data-testid={withTestIds ? "checkout-due-now" : undefined}
                className="tabular-nums font-semibold text-accent shrink-0"
              >
                {dueNowDisplayLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate">
                {messages.pricing.remainingBalance}
              </span>
              <span className="tabular-nums text-ink shrink-0">
                {formatPriceEur(pricing.deposit.amountRemaining, locale)}
              </span>
            </div>
          </div>
        )}
      </dl>

      <div className="border-t border-sand pt-3.5 text-xs text-slate space-y-1.5">
        <p className="flex items-center gap-1.5 text-ink font-medium">
          <Users
            className="h-3.5 w-3.5 text-petrol shrink-0"
            strokeWidth={1.75}
          />
          {pricing.isOnRequest
            ? isPl
              ? "Zapytanie o wycenę (na zapytanie)"
              : "Demo quote request (on request)"
            : departureOption.availability.instantConfirmation
              ? isPl
                ? "Podgląd potwierdzenia rezerwacji"
                : "Demo confirmation preview"
              : isPl
                ? "Zgłoszenie do potwierdzenia organizatora"
                : "Demo confirmation request"}
        </p>
        <p className="flex items-start gap-1.5 leading-relaxed">
          <Info
            className="h-3.5 w-3.5 text-petrol shrink-0 mt-0.5"
            strokeWidth={1.75}
          />
          <span>{messages.booking.voucher.descConfirmed}</span>
        </p>
        <p className="flex items-center gap-1.5 text-olive">
          <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          {isPl
            ? "W komplecie podgląd vouchera adaymore do wydruku i pobrania."
            : "Printable adaymore demo voucher included."}
        </p>
      </div>
    </>
  );

  return (
    <div className="bg-ivory">
      {/* Editorial adaymore Header */}
      <header className="border-b border-sand bg-ivory">
        <div className="page-shell pb-8 pt-6 sm:pb-10 sm:pt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LocaleLink
              href={`/tours/${tour.slug}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-petrol hover:text-accent transition-colors"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {copy.backToExcursion}
            </LocaleLink>
            <Badge tone="linen">{copy.demoBadge}</Badge>
          </div>
          <h1 className="mt-3 type-display-page max-w-4xl text-ink">
            <SplitTitle parts={copy.title} />
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate sm:text-lg">
            {copy.subtitle}
          </p>
        </div>
      </header>

      {/* 7-Step Progress Strip */}
      <div className="border-b border-sand bg-linen/55">
        <div className="page-shell py-4 sm:py-5">
          <CheckoutStepper
            currentStep={step}
            maxReachableStep={maxReachableStep}
            onStepSelect={(target) => {
              setStep(target);
              scrollPageToTop();
            }}
          />
        </div>
      </div>

      <div className="has-mobile-bar page-shell pt-6 pb-28 sm:pt-8 lg:pb-14">
        {/* Collapsible Booking Summary (Mobile & Tablet < lg) */}
        <div className="mb-5 lg:hidden rounded-xl border border-sand bg-linen">
          <button
            type="button"
            data-testid="mobile-summary-toggle"
            aria-expanded={mobileSummaryOpen}
            aria-controls="mobile-checkout-summary-panel"
            onClick={() => setMobileSummaryOpen((open) => !open)}
            className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold text-ink">
                {mobileSummaryOpen
                  ? isPl
                    ? "Ukryj podsumowanie"
                    : "Hide summary"
                  : isPl
                    ? "Pokaż podsumowanie"
                    : "Show summary"}
              </span>
              <span className="text-slate" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums text-sm font-semibold text-accent truncate">
                {totalDisplayLabel}
              </span>
            </span>
            {mobileSummaryOpen ? (
              <ChevronUp
                className="h-4 w-4 text-slate shrink-0"
                strokeWidth={1.75}
              />
            ) : (
              <ChevronDown
                className="h-4 w-4 text-slate shrink-0"
                strokeWidth={1.75}
              />
            )}
          </button>

          {mobileSummaryOpen && (
            <div
              id="mobile-checkout-summary-panel"
              data-testid="mobile-summary-panel"
              className="border-t border-sand px-4 py-4 space-y-4"
            >
              <div className="border-b border-sand/70 pb-2.5">
                <p className="tabular-nums text-[13px] text-petrol">
                  {mc.summaryTitle}
                </p>
                <p className="mt-0.5 font-display text-lg text-ink">
                  {tour.title}
                </p>
              </div>
              {renderPriceBreakdown(false)}
            </div>
          )}
        </div>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Active Step */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* ==============================================================
                STEP 1: BOOKING REVIEW
                ============================================================== */}
            {step === 1 && (
              <section
                data-testid="checkout-step-1"
                aria-labelledby="step1-heading"
                className="space-y-6"
              >
                {/* Excursion Overview Banner */}
                <div className="overflow-hidden rounded-xl border border-sand bg-ivory">
                  <div className="grid grid-cols-1 sm:grid-cols-12">
                    <div className="relative aspect-[16/10] sm:aspect-auto sm:col-span-4 bg-linen">
                      {coverImage ? (
                        <Image
                          src={coverImage.src}
                          alt={coverImage.alt}
                          fill
                          sizes="(max-width: 640px) 100vw, 280px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full min-h-[160px] items-center justify-center tabular-nums text-xs text-slate">
                          {tour.destinationRegion}
                        </div>
                      )}
                    </div>
                    <div className="p-5 sm:col-span-8 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="linen">
                          {categoryMeta?.shortName ?? tour.category}
                        </Badge>
                        <Badge
                          tone={
                            variant.tourType === "private"
                              ? "petrol"
                              : "mediterranean"
                          }
                        >
                          {experienceTierLabel}
                        </Badge>
                        <VerificationBadge
                          confirmationStatus={tour.confirmationStatus}
                          status={tour.verificationStatus}
                          compact
                        />
                      </div>
                      <h2
                        id="step1-heading"
                        className="font-display text-xl sm:text-[1.32rem] leading-tight text-ink"
                      >
                        {tour.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate">
                        <span className="inline-flex items-center gap-1.5 tabular-nums text-ink">
                          <Clock
                            className="h-3.5 w-3.5 text-accent"
                            strokeWidth={1.75}
                          />
                          {formatDurationLocalized(
                            departureOption.schedule.durationHours,
                            departureOption.schedule.durationDays,
                            locale,
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums text-ink">
                          <Calendar
                            className="h-3.5 w-3.5 text-petrol"
                            strokeWidth={1.75}
                          />
                          {departureOption.schedule.departureTime} –{" "}
                          {departureOption.schedule.returnTime}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin
                            className="h-3.5 w-3.5 text-petrol"
                            strokeWidth={1.75}
                          />
                          {hubMeta?.name ?? departureOption.cityName}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Inline Configuration Controls */}
                <div className="rounded-xl border border-sand bg-linen/45 p-5 sm:p-7 space-y-6">
                  <div className="border-b border-sand pb-4">
                    <p className="tabular-nums text-[13px] text-petrol">
                      01 · {mc.stepper.steps7.step1.replace(/^01\s*/, "")}
                    </p>
                    <h3 className="mt-1 font-display text-xl text-ink">
                      {isPl
                        ? "Sprawdź i dostosuj szczegóły wycieczki"
                        : "Review & Adjust Excursion Details"}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate">
                      {isPl
                        ? "Dostosuj miasto wyjazdu, datę, wariant (Standard lub VIP), liczbę uczestników oraz dodatki opcjonalne."
                        : "Adjust departure city, travel date, Standard vs VIP variant, traveller count, and optional extras."}
                    </p>
                  </div>

                  {/* Departure City & Date */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label
                        htmlFor="checkout-city"
                        className="block tabular-nums text-[13px] text-slate mb-1.5"
                      >
                        {messages.tourDetail.bookingPanel.selectDepartureCity}
                      </label>
                      <select
                        id="checkout-city"
                        data-testid="checkout-city-select"
                        value={departureOption.citySlug}
                        onChange={(e) =>
                          handleDepartureCityChange(
                            e.target.value as DepartureHubSlug,
                          )
                        }
                        className="w-full min-h-[44px] rounded-xl border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink focus:border-petrol"
                      >
                        {tour.departureOptions
                          .filter((opt) => opt.isAvailable)
                          .map((opt) => (
                            <option key={opt.citySlug} value={opt.citySlug}>
                              {getDepartureHubMeta(opt.citySlug, locale)
                                ?.name ?? opt.cityName}{" "}
                              ({opt.schedule.departureTime})
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor="checkout-date"
                        className="block tabular-nums text-[13px] text-slate mb-1.5"
                      >
                        {messages.tourDetail.bookingPanel.selectDate}
                      </label>
                      <input
                        id="checkout-date"
                        data-testid="checkout-date-input"
                        type="date"
                        min={todayIso}
                        value={checkoutDraft.date}
                        aria-invalid={!dateValidation.available}
                        aria-describedby={
                          !dateValidation.available
                            ? "checkout-date-error-msg"
                            : undefined
                        }
                        onChange={(e) => updateDraft({ date: e.target.value })}
                        className="w-full min-w-0 max-w-full min-h-[44px] rounded-xl border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm tabular-nums text-ink focus:border-petrol"
                      />
                    </div>
                  </div>

                  {/* Date validation alert */}
                  {!dateValidation.available && (
                    <div
                      id="checkout-date-error-msg"
                      role="alert"
                      data-testid="checkout-date-error"
                      className="rounded-xl border border-terracotta/50 bg-terracotta/10 p-3.5 text-xs text-ink space-y-2"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle
                          className="h-4 w-4 text-accent shrink-0 mt-0.5"
                          strokeWidth={1.75}
                        />
                        <div>
                          <p className="font-semibold text-accent">
                            {messages.availability.unavailable}
                          </p>
                          <p className="mt-0.5 text-ink/85">
                            {dateValidation.reason}
                          </p>
                        </div>
                      </div>
                      {nextAvailableDates.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-xs font-medium text-slate">
                            {
                              messages.tourDetail.bookingPanel
                                .nextAvailableDates
                            }
                            :
                          </span>
                          {nextAvailableDates.map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => updateDraft({ date: d })}
                              className="inline-flex min-h-[44px] sm:min-h-[32px] items-center rounded-lg border border-sand bg-ivory px-3 py-2 sm:px-2.5 sm:py-1 tabular-nums text-xs text-ink hover:border-terracotta cursor-pointer"
                            >
                              {formatDateLocalized(d, locale)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tour Variant (Standard vs VIP) */}
                  <div>
                    <span className="block tabular-nums text-[13px] text-slate mb-2">
                      {messages.tourDetail.bookingPanel.selectOption}
                    </span>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {departureOption.variants.map((v) => {
                        const active = v.id === variant.id;
                        const rule = v.priceRule;
                        const priceSummary =
                          rule.basis === "per-person" &&
                          rule.adultPrice &&
                          rule.adultPrice > 0
                            ? `${formatPriceEur(rule.adultPrice, locale)} ${messages.terminology.perPerson}`
                            : messages.terminology.priceOnRequest;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            data-testid={`checkout-variant-${v.tourType}`}
                            onClick={() => handleVariantChange(v.id)}
                            className={cn(
                              "rounded-xl border p-4 text-left transition-colors cursor-pointer",
                              active
                                ? "border-petrol bg-ivory ring-1 ring-petrol/20"
                                : "border-sand bg-ivory/65 hover:bg-ivory",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="tabular-nums text-[13px] text-petrol">
                                {getOptionTierBadgeLabel(v.tourType, locale)}
                              </span>
                              <span className="tabular-nums text-xs font-semibold text-ink">
                                {priceSummary}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm font-semibold text-ink">
                              {v.title}
                            </p>
                            {v.vehicleLabel && (
                              <p className="mt-0.5 text-xs text-slate">
                                {v.vehicleLabel} ·{" "}
                                {isPl
                                  ? `Do ${rule.maxParticipants} os.`
                                  : `Up to ${rule.maxParticipants} guests`}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Travellers Steppers */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="tabular-nums text-[13px] text-slate">
                        {mc.travellersSectionTitle} (
                        {pricing.totalParticipants} {isPl ? "z" : "of"}{" "}
                        {variant.priceRule.minParticipants}–
                        {variant.priceRule.maxParticipants}{" "}
                        {isPl ? "miejsc" : "allowed"})
                      </span>
                      {variant.priceRule.freeUnderAge !== undefined &&
                        pricing.basis === "per-person" && (
                          <span className="text-xs text-olive font-medium">
                            {isPl
                              ? `Dzieci poniżej ${variant.priceRule.freeUnderAge} lat bezpłatnie`
                              : `Children under ${variant.priceRule.freeUnderAge} travel free`}
                          </span>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {/* Adults */}
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-sand bg-ivory px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">
                            {mc.adultLabel}
                          </p>
                          <p className="text-xs text-slate">
                            {isPl
                              ? `Wiek ${variant.priceRule.childMaxAge + 1}+`
                              : `Age ${variant.priceRule.childMaxAge + 1}+`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            aria-label={
                              isPl
                                ? "Zmniejsz liczbę dorosłych"
                                : "Decrease adults"
                            }
                            onClick={() => handleAdultsChange(-1)}
                            disabled={checkoutDraft.adults <= 1}
                            className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-sand bg-linen text-ink disabled:opacity-40 cursor-pointer touch-manipulation"
                          >
                            <Minus className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <span
                            data-testid="checkout-adults-count"
                            className="w-7 text-center tabular-nums text-sm font-semibold"
                          >
                            {checkoutDraft.adults}
                          </span>
                          <button
                            type="button"
                            aria-label={
                              isPl
                                ? "Zwiększ liczbę dorosłych"
                                : "Increase adults"
                            }
                            data-testid="checkout-adults-plus"
                            onClick={() => handleAdultsChange(1)}
                            disabled={
                              pricing.totalParticipants >=
                              variant.priceRule.maxParticipants
                            }
                            className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-sand bg-linen text-ink disabled:opacity-40 cursor-pointer touch-manipulation"
                          >
                            <Plus className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>

                      {/* Children */}
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-sand bg-ivory px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">
                            {mc.childLabel}
                          </p>
                          <p className="text-xs text-slate">
                            {isPl
                              ? `Wiek 0–${variant.priceRule.childMaxAge}`
                              : `Ages 0–${variant.priceRule.childMaxAge}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            aria-label={
                              isPl
                                ? "Zmniejsz liczbę dzieci"
                                : "Decrease children"
                            }
                            onClick={() => handleChildrenChange(-1)}
                            disabled={checkoutDraft.children <= 0}
                            className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-sand bg-linen text-ink disabled:opacity-40 cursor-pointer touch-manipulation"
                          >
                            <Minus className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <span
                            data-testid="checkout-children-count"
                            className="w-7 text-center tabular-nums text-sm font-semibold"
                          >
                            {checkoutDraft.children}
                          </span>
                          <button
                            type="button"
                            aria-label={
                              isPl
                                ? "Zwiększ liczbę dzieci"
                                : "Increase children"
                            }
                            data-testid="checkout-children-plus"
                            onClick={() => handleChildrenChange(1)}
                            disabled={
                              pricing.totalParticipants >=
                              variant.priceRule.maxParticipants
                            }
                            className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-sand bg-linen text-ink disabled:opacity-40 cursor-pointer touch-manipulation"
                          >
                            <Plus className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>

                      {/* Infants */}
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-sand bg-ivory px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">
                            {mc.infantLabel}
                          </p>
                          <p className="text-xs text-slate">
                            {isPl ? "Poniżej 2 lat" : "Under 2 (lap/seat)"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            aria-label={
                              isPl
                                ? "Zmniejsz liczbę niemowląt"
                                : "Decrease infants"
                            }
                            onClick={() => handleInfantsChange(-1)}
                            disabled={checkoutDraft.infants <= 0}
                            className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-sand bg-linen text-ink disabled:opacity-40 cursor-pointer touch-manipulation"
                          >
                            <Minus className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <span className="w-7 text-center tabular-nums text-sm font-semibold">
                            {checkoutDraft.infants}
                          </span>
                          <button
                            type="button"
                            aria-label={
                              isPl
                                ? "Zwiększ liczbę niemowląt"
                                : "Increase infants"
                            }
                            onClick={() => handleInfantsChange(1)}
                            disabled={
                              pricing.totalParticipants >=
                              variant.priceRule.maxParticipants
                            }
                            className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-sand bg-linen text-ink disabled:opacity-40 cursor-pointer touch-manipulation"
                          >
                            <Plus className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Child ages selector */}
                    {checkoutDraft.children > 0 && (
                      <div className="rounded-xl border border-sand bg-ivory p-3.5">
                        <p className="text-xs font-medium text-ink mb-2">
                          {isPl
                            ? "Podaj wiek dzieci do poprawnej kalkulacji ceny:"
                            : "Specify child age(s) for accurate pricing:"}
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {Array.from({ length: checkoutDraft.children }).map(
                            (_, idx) => {
                              const age = checkoutDraft.childAges[idx] ?? 8;
                              return (
                                <label
                                  key={idx}
                                  className="flex items-center gap-2 text-xs text-slate"
                                >
                                  <span>
                                    {isPl
                                      ? `Dziecko ${idx + 1}:`
                                      : `Child ${idx + 1}:`}
                                  </span>
                                  <select
                                    value={age}
                                    onChange={(e) =>
                                      handleChildAgeChange(
                                        idx,
                                        Number(e.target.value),
                                      )
                                    }
                                    className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-sand bg-linen px-2.5 py-1.5 tabular-nums text-base sm:text-xs text-ink"
                                  >
                                    {Array.from(
                                      {
                                        length:
                                          variant.priceRule.childMaxAge + 1,
                                      },
                                      (__, a) => (
                                        <option key={a} value={a}>
                                          {isPl ? `${a} lat` : `${a} yrs`}
                                        </option>
                                      ),
                                    )}
                                  </select>
                                </label>
                              );
                            },
                          )}
                        </div>
                      </div>
                    )}

                    {checkoutDraft.children > 0 &&
                      !pricing.isOnRequest &&
                      (variant.priceRule.childPrice === null ||
                        variant.priceRule.childPrice === undefined) && (
                        <p className="rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-xs leading-relaxed text-slate">
                          {copy.childRateToBeConfirmed}
                        </p>
                      )}

                    {pricing.capacityWarning && (
                      <p
                        role="alert"
                        className="flex items-center gap-2 rounded-xl border border-terracotta/50 bg-terracotta/10 px-3 py-2 text-xs font-medium text-accent"
                      >
                        <AlertCircle
                          className="h-4 w-4 shrink-0"
                          strokeWidth={1.75}
                        />
                        {pricing.capacityWarning}
                      </p>
                    )}
                  </div>

                  {/* Guiding Language Preference */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-guiding-language"
                      className="block tabular-nums text-[13px] text-slate"
                    >
                      {copy.guidingLanguageLabel}
                    </label>
                    <select
                      id="checkout-guiding-language"
                      data-testid="checkout-guiding-language"
                      value={checkoutDraft.guidingLanguage ?? ""}
                      onChange={(e) =>
                        updateDraft({
                          guidingLanguage:
                            (e.target.value as GuideLanguage) || undefined,
                        })
                      }
                      className="w-full sm:max-w-xs min-h-[44px] rounded-xl border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink focus:border-petrol"
                    >
                      <option value="">{copy.guidingLanguageNone}</option>
                      {CHECKOUT_GUIDE_LANGUAGES.map((code) => (
                        <option key={code} value={code}>
                          {formatGuideLanguages([code], locale)}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-slate">
                      {copy.guidingLanguageNote}
                    </p>
                  </div>

                  {/* Optional Extras */}
                  {tour.optionalExtras.length > 0 && (
                    <div>
                      <span className="block tabular-nums text-[13px] text-slate mb-2">
                        {messages.tourDetail.optionalExtrasTitle}
                      </span>
                      <div className="space-y-2.5">
                        {tour.optionalExtras.map((extra) => {
                          const checked =
                            checkoutDraft.selectedExtraIds.includes(extra.id);
                          return (
                            <label
                              key={extra.id}
                              className={cn(
                                "flex min-h-[48px] items-start justify-between gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors",
                                checked
                                  ? "border-petrol bg-ivory"
                                  : "border-sand bg-ivory/65 hover:bg-ivory",
                              )}
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => handleToggleExtra(extra.id)}
                                  className="mt-0.5 h-5 w-5 shrink-0 accent-terracotta rounded-lg"
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-ink">
                                    {extra.title}
                                  </p>
                                  <p className="mt-0.5 text-xs text-slate leading-relaxed">
                                    {extra.description}
                                  </p>
                                </div>
                              </div>
                              <div className="shrink-0 text-right">
                                <span className="tabular-nums text-sm font-semibold text-ink">
                                  +{formatPriceEur(extra.price, locale)}
                                </span>
                                <span className="block text-[13px] text-slate">
                                  {extra.pricingBasis === "per-person"
                                    ? messages.pricing.perPerson
                                    : isPl
                                      ? "za rezerwację"
                                      : "per booking"}
                                </span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-3 border-t border-sand pt-5">
                    <Button
                      variant="primary"
                      size="lg"
                      data-testid="checkout-continue-step2"
                      disabled={isStep1Blocked}
                      onClick={handleContinueFromStep1}
                      className="w-full sm:w-auto min-h-[44px] whitespace-normal text-center"
                    >
                      {isPl
                        ? "Przejdź do danych kontaktowych"
                        : "Continue to Customer Information"}
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                      />
                    </Button>
                  </div>
                </div>
              </section>
            )}

            {/* ==============================================================
                STEP 2: CUSTOMER INFORMATION (CONTACT)
                ============================================================== */}
            {step === 2 && (
              <section
                data-testid="checkout-step-2"
                aria-labelledby="step2-heading"
                className="rounded-xl border border-sand bg-linen/45 p-5 sm:p-7 space-y-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
                  <div>
                    <p className="tabular-nums text-[13px] text-petrol">
                      02 · {mc.stepper.steps7.step2.replace(/^02\s*/, "")}
                    </p>
                    <h2
                      id="step2-heading"
                      className="mt-1 font-display text-xl text-ink"
                    >
                      {mc.contactSectionTitle}
                    </h2>
                    <p className="mt-1 text-xs text-slate">
                      {isPl
                        ? "Dane kontaktowe służą wyłącznie do wystawienia podglądu vouchera adaymore w tej przeglądarce."
                        : "Used strictly to issue your local adaymore preview voucher. No personal details are transmitted externally."}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    data-testid="autofill-demo-guest"
                    onClick={handleAutofillDemoCustomer}
                    className="min-h-[44px] sm:min-h-[36px]"
                  >
                    {isPl
                      ? "Wypełnij przykładowe dane"
                      : "Autofill demo guest"}
                  </Button>
                </div>

                <form
                  ref={contactFormRef}
                  onSubmit={handleContactSubmit}
                  onChange={persistSessionDraft}
                  noValidate
                  className="space-y-5"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="firstName"
                        className="block tabular-nums text-[13px] text-ink mb-1.5"
                      >
                        {mc.firstName} *
                      </label>
                      <input
                        id="firstName"
                        data-testid="input-first-name"
                        type="text"
                        inputMode="text"
                        autoComplete="given-name"
                        enterKeyHint="next"
                        aria-invalid={Boolean(contactErrors.firstName)}
                        aria-describedby={
                          contactErrors.firstName
                            ? "firstName-error"
                            : undefined
                        }
                        {...registerContact("firstName")}
                        className={cn(
                          "w-full min-h-[44px] rounded-xl border bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink",
                          contactErrors.firstName
                            ? "border-terracotta"
                            : "border-sand",
                        )}
                      />
                      {contactErrors.firstName && (
                        <p
                          id="firstName-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-accent"
                        >
                          {contactErrors.firstName.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="lastName"
                        className="block tabular-nums text-[13px] text-ink mb-1.5"
                      >
                        {mc.lastName} *
                      </label>
                      <input
                        id="lastName"
                        data-testid="input-last-name"
                        type="text"
                        inputMode="text"
                        autoComplete="family-name"
                        enterKeyHint="next"
                        aria-invalid={Boolean(contactErrors.lastName)}
                        aria-describedby={
                          contactErrors.lastName ? "lastName-error" : undefined
                        }
                        {...registerContact("lastName")}
                        className={cn(
                          "w-full min-h-[44px] rounded-xl border bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink",
                          contactErrors.lastName
                            ? "border-terracotta"
                            : "border-sand",
                        )}
                      />
                      {contactErrors.lastName && (
                        <p
                          id="lastName-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-accent"
                        >
                          {contactErrors.lastName.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="email"
                        className="block tabular-nums text-[13px] text-ink mb-1.5"
                      >
                        {mc.email} *
                      </label>
                      <input
                        id="email"
                        data-testid="input-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        enterKeyHint="next"
                        placeholder={
                          isPl
                            ? "podrozny@example.test"
                            : "traveller@example.test"
                        }
                        aria-invalid={Boolean(contactErrors.email)}
                        aria-describedby={
                          contactErrors.email ? "email-error" : undefined
                        }
                        {...registerContact("email")}
                        className={cn(
                          "w-full min-h-[44px] rounded-xl border bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink",
                          contactErrors.email
                            ? "border-terracotta"
                            : "border-sand",
                        )}
                      />
                      {contactErrors.email && (
                        <p
                          id="email-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-accent"
                        >
                          {contactErrors.email.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="phone"
                        className="block tabular-nums text-[13px] text-ink mb-1.5"
                      >
                        {mc.phone} *
                      </label>
                      <input
                        id="phone"
                        data-testid="input-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        enterKeyHint="next"
                        placeholder={
                          isPl ? "+48 500 120 340" : "+44 7700 900112"
                        }
                        aria-invalid={Boolean(contactErrors.phone)}
                        aria-describedby={
                          contactErrors.phone ? "phone-error" : undefined
                        }
                        {...registerContact("phone")}
                        className={cn(
                          "w-full min-h-[44px] rounded-xl border bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink",
                          contactErrors.phone
                            ? "border-terracotta"
                            : "border-sand",
                        )}
                      />
                      {contactErrors.phone && (
                        <p
                          id="phone-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-accent"
                        >
                          {contactErrors.phone.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="whatsapp"
                        className="block tabular-nums text-[13px] text-ink mb-1.5"
                      >
                        {mc.whatsapp}
                      </label>
                      <input
                        id="whatsapp"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        enterKeyHint="next"
                        placeholder={
                          isPl
                            ? "Opcjonalnie (tryb podglądu)"
                            : "Optional (preview mode only)"
                        }
                        {...registerContact("whatsapp")}
                        className="w-full min-h-[44px] rounded-xl border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="nationality"
                        className="block tabular-nums text-[13px] text-ink mb-1.5"
                      >
                        {mc.nationality} *
                      </label>
                      <input
                        id="nationality"
                        data-testid="input-nationality"
                        type="text"
                        inputMode="text"
                        autoComplete="country-name"
                        enterKeyHint="done"
                        placeholder={
                          isPl
                            ? "np. Polska, Wielka Brytania, Francja"
                            : "e.g. United Kingdom, Poland, France"
                        }
                        aria-invalid={Boolean(contactErrors.nationality)}
                        aria-describedby={
                          contactErrors.nationality
                            ? "nationality-error"
                            : undefined
                        }
                        {...registerContact("nationality")}
                        className={cn(
                          "w-full min-h-[44px] rounded-xl border bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink",
                          contactErrors.nationality
                            ? "border-terracotta"
                            : "border-sand",
                        )}
                      />
                      {contactErrors.nationality && (
                        <p
                          id="nationality-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-accent"
                        >
                          {contactErrors.nationality.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 border-t border-sand pt-5">
                    <Button
                      variant="outline"
                      size="md"
                      onClick={() => {
                        setStep(1);
                        scrollPageToTop();
                      }}
                      className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                    >
                      <ArrowLeft
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                      />
                      {isPl
                        ? "Wróć do przeglądu wycieczki"
                        : "Back to Booking Review"}
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      data-testid="checkout-continue-step3"
                      className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                    >
                      {isPl
                        ? "Przejdź do listy uczestników"
                        : "Continue to Traveller Details"}
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                      />
                    </Button>
                  </div>
                </form>
              </section>
            )}

            {/* ==============================================================
                STEP 3: TRAVELLER INFORMATION
                ============================================================== */}
            {step === 3 && (
              <section
                data-testid="checkout-step-3"
                aria-labelledby="step3-heading"
                className="rounded-xl border border-sand bg-linen/45 p-5 sm:p-7 space-y-6"
              >
                <div className="border-b border-sand pb-4">
                  <p className="tabular-nums text-[13px] text-petrol">
                    03 · {mc.stepper.steps7.step3.replace(/^03\s*/, "")}
                  </p>
                  <h2
                    id="step3-heading"
                    className="mt-1 font-display text-xl text-ink"
                  >
                    {isPl
                      ? "Uczestnicy wycieczki"
                      : "Traveller Information"}
                  </h2>
                  <p className="mt-1 text-xs text-slate">
                    {isPl
                      ? "Dane głównego uczestnika zostały pobrane automatycznie z Kroku 2. Opcjonalnie wpisz imiona pozostałych gości lub uwagi."
                      : "Lead traveller details are prefilled from Step 2. Optionally add companion names or mobility/dietary notes."}
                  </p>
                </div>

                {/* Prefilled Lead Traveller */}
                <div className="rounded-xl border border-petrol/25 bg-ivory p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="tabular-nums text-[13px] text-petrol">
                      {isPl
                        ? "Główny uczestnik (z Kroku 2)"
                        : "Lead Traveller (Prefilled)"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStep(2);
                        scrollPageToTop();
                      }}
                      className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                    >
                      {messages.common.edit}
                    </button>
                  </div>
                  <p className="font-display text-lg text-ink">
                    {currentContact.firstName} {currentContact.lastName}
                  </p>
                  <div>
                    <label
                      htmlFor="step3-lead-notes"
                      className="block tabular-nums text-[13px] text-slate mb-1.5"
                    >
                      {isPl
                        ? "Uwagi o diecie lub dostępności (opcjonalnie)"
                        : "Dietary or mobility notes (optional)"}
                    </label>
                    <input
                      id="step3-lead-notes"
                      type="text"
                      value={leadNotesStep3}
                      onChange={(e) => setLeadNotesStep3Override(e.target.value)}
                      placeholder={
                        isPl
                          ? "np. posiłek wegetariański, wózek dziecięcy"
                          : "e.g. vegetarian meal, folding stroller"
                      }
                      className="w-full min-h-[44px] rounded-xl border border-sand bg-linen/40 px-3 py-2 text-base sm:text-sm text-ink"
                    />
                  </div>
                </div>

                {/* Additional Companions (when party > 1) */}
                {expectedAdditionalCount > 0 ? (
                  <div className="space-y-3">
                    <p className="tabular-nums text-[13px] text-slate">
                      {isPl
                        ? `Dodatkowi uczestnicy (${expectedAdditionalCount}) — imiona opcjonalne`
                        : `Additional Travellers (${expectedAdditionalCount}) — names optional`}
                    </p>
                    <div className="space-y-3">
                      {syncedAdditionalGuests.map((guest, idx) => {
                        const roleLabel =
                          guest.type === "child"
                            ? isPl
                              ? `Dziecko (${guest.age ?? 8} lat)`
                              : `Child (${guest.age ?? 8} yrs)`
                            : guest.type === "infant"
                              ? isPl
                                ? "Niemowlę (<2 lata)"
                                : "Infant (<2 yrs)"
                              : isPl
                                ? `Dorosły ${idx + 2}`
                                : `Adult ${idx + 2}`;
                        return (
                          <div
                            key={idx}
                            className="rounded-xl border border-sand bg-ivory p-4 space-y-3"
                          >
                            <span className="tabular-nums text-[13px] text-petrol">
                              {roleLabel}
                            </span>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <input
                                type="text"
                                aria-label={`${roleLabel} ${mc.firstName}`}
                                placeholder={`${mc.firstName} (${isPl ? "opcjonalnie" : "optional"})`}
                                value={guest.firstName}
                                onChange={(e) => {
                                  const next = [...syncedAdditionalGuests];
                                  next[idx] = {
                                    ...next[idx],
                                    firstName: e.target.value,
                                  };
                                  setAdditionalGuests(next);
                                }}
                                className="w-full min-h-[44px] rounded-xl border border-sand bg-linen/30 px-3 py-2 text-base sm:text-sm text-ink"
                              />
                              <input
                                type="text"
                                aria-label={`${roleLabel} ${mc.lastName}`}
                                placeholder={`${mc.lastName} (${isPl ? "opcjonalnie" : "optional"})`}
                                value={guest.lastName}
                                onChange={(e) => {
                                  const next = [...syncedAdditionalGuests];
                                  next[idx] = {
                                    ...next[idx],
                                    lastName: e.target.value,
                                  };
                                  setAdditionalGuests(next);
                                }}
                                className="w-full min-h-[44px] rounded-xl border border-sand bg-linen/30 px-3 py-2 text-base sm:text-sm text-ink"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-sand bg-ivory p-4 text-xs text-slate">
                    {isPl
                      ? "Rezerwacja obejmuje jednego dorosłego uczestnika. Przejdź dalej, aby podać dane odbioru z hotelu."
                      : "Your party currently includes 1 adult traveller. Continue to confirm hotel pickup details."}
                  </p>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 border-t border-sand pt-5">
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => {
                      setStep(2);
                      scrollPageToTop();
                    }}
                    className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                  >
                    <ArrowLeft
                      className="h-4 w-4 shrink-0"
                      strokeWidth={1.75}
                    />
                    {isPl
                      ? "Wróć do danych kontaktowych"
                      : "Back to Customer Info"}
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    data-testid="checkout-continue-step4"
                    onClick={handleContinueFromStep3}
                    className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                  >
                    {isPl
                      ? "Przejdź do odbioru i hotelu"
                      : "Continue to Pickup & Hotel"}
                    <ArrowRight
                      className="h-4 w-4 shrink-0"
                      strokeWidth={1.75}
                    />
                  </Button>
                </div>
              </section>
            )}

            {/* ==============================================================
                STEP 4: PICKUP & HOTEL DETAILS
                ============================================================== */}
            {step === 4 && (
              <section
                data-testid="checkout-step-4"
                aria-labelledby="step4-heading"
                className="rounded-xl border border-sand bg-linen/45 p-5 sm:p-7 space-y-6"
              >
                <div className="border-b border-sand pb-4">
                  <p className="tabular-nums text-[13px] text-petrol">
                    04 · {mc.stepper.steps7.step4.replace(/^04\s*/, "")}
                  </p>
                  <h2
                    id="step4-heading"
                    className="mt-1 font-display text-xl text-ink"
                  >
                    {mc.pickupSectionTitle}
                  </h2>
                  <p className="mt-1 text-xs text-slate">
                    {isPl
                      ? `Wybierz strefę odbioru w mieście ${hubMeta?.name ?? departureOption.cityName} oraz wpisz nazwę hotelu lub apartamentu.`
                      : `Choose your pickup zone in ${hubMeta?.name ?? departureOption.cityName} and provide your hotel or residence name.`}
                  </p>
                </div>

                <form
                  ref={pickupFormRef}
                  onSubmit={handlePickupSubmit}
                  onChange={persistSessionDraft}
                  noValidate
                  className="space-y-5"
                >
                  <div>
                    <label
                      htmlFor="checkout-pickup-zone"
                      className="block tabular-nums text-[13px] text-ink mb-1.5"
                    >
                      {mc.pickupZoneLabel} (
                      {hubMeta?.name ?? departureOption.cityName})
                    </label>
                    <select
                      id="checkout-pickup-zone"
                      data-testid="checkout-pickup-zone"
                      value={selectedPickupLocation?.id ?? ""}
                      onChange={(e) =>
                        updateDraft({ pickupLocationId: e.target.value })
                      }
                      className="w-full min-h-[44px] rounded-xl border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink focus:border-petrol"
                    >
                      {availablePickups.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.pickupWindow})
                        </option>
                      ))}
                    </select>
                    {selectedPickupLocation?.notes && (
                      <p className="mt-1.5 text-xs text-slate">
                        {selectedPickupLocation.notes}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="pickupHotel"
                      className="block tabular-nums text-[13px] text-ink mb-1.5"
                    >
                      {mc.hotelLabel} ({hubMeta?.name ?? departureOption.cityName})
                      *
                    </label>
                    <input
                      id="pickupHotel"
                      data-testid="input-pickup-hotel"
                      type="text"
                      inputMode="text"
                      autoComplete="street-address"
                      enterKeyHint="next"
                      placeholder={mc.hotelPlaceholder}
                      aria-invalid={Boolean(pickupErrors.pickupHotel)}
                      aria-describedby={
                        pickupErrors.pickupHotel
                          ? "pickupHotel-error"
                          : undefined
                      }
                      {...registerPickup("pickupHotel")}
                      className={cn(
                        "w-full min-h-[44px] rounded-xl border bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink",
                        pickupErrors.pickupHotel
                          ? "border-terracotta"
                          : "border-sand",
                      )}
                    />
                    {pickupErrors.pickupHotel && (
                      <p
                        id="pickupHotel-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-accent"
                      >
                        {pickupErrors.pickupHotel.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="specialRequests"
                      className="block tabular-nums text-[13px] text-ink mb-1.5"
                    >
                      {mc.specialRequestsLabel}
                    </label>
                    <textarea
                      id="specialRequests"
                      rows={3}
                      enterKeyHint="done"
                      placeholder={mc.specialRequestsPlaceholder}
                      aria-invalid={Boolean(pickupErrors.specialRequests)}
                      {...registerPickup("specialRequests")}
                      className="w-full rounded-xl border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-ink"
                    />
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 border-t border-sand pt-5">
                    <Button
                      variant="outline"
                      size="md"
                      onClick={() => {
                        setStep(3);
                        scrollPageToTop();
                      }}
                      className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                    >
                      <ArrowLeft
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                      />
                      {isPl ? "Wróć do uczestników" : "Back to Travellers"}
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      data-testid="checkout-continue-step5"
                      className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                    >
                      {isPl
                        ? "Przejdź do podsumowania i warunków"
                        : "Continue to Price Breakdown & Terms"}
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                      />
                    </Button>
                  </div>
                </form>
              </section>
            )}

            {/* ==============================================================
                STEP 5: PRICE BREAKDOWN, PROMO CODE & CONDITIONS
                ============================================================== */}
            {step === 5 && (
              <section
                data-testid="checkout-step-5"
                aria-labelledby="step5-heading"
                className="space-y-6"
              >
                <div className="rounded-xl border border-sand bg-linen/45 p-5 sm:p-7 space-y-6">
                  <div className="border-b border-sand pb-4">
                    <p className="tabular-nums text-[13px] text-petrol">
                      05 · {mc.stepper.steps7.step5.replace(/^05\s*/, "")}
                    </p>
                    <h2
                      id="step5-heading"
                      className="mt-1 font-display text-xl text-ink"
                    >
                      {isPl
                        ? "Podsumowanie ceny, kod promocyjny i zgody"
                        : "Price Breakdown, Promo Code & Conditions"}
                    </h2>
                    <p className="mt-1 text-xs text-slate">
                      {isPl
                        ? "Sprawdź wszystkie dane, zastosuj ewentualny kod rabatowy i wybierz formę przejścia do płatności testowej."
                        : "Verify all itinerary details, apply a promo code if eligible, and select your simulated payment option."}
                    </p>
                  </div>

                  {/* Reservation & Customer Summary */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-sand bg-ivory p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="tabular-nums text-[13px] text-petrol">
                          {mc.summaryTitle}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setStep(1);
                            scrollPageToTop();
                          }}
                          className="inline-flex min-h-[36px] items-center text-xs font-semibold text-accent hover:underline cursor-pointer"
                        >
                          {messages.common.edit}
                        </button>
                      </div>
                      <p className="font-display text-lg text-ink">
                        {tour.title}
                      </p>
                      <dl className="space-y-1 text-xs text-slate">
                        <div className="flex justify-between gap-2">
                          <dt>{messages.booking.voucher.travelDate}</dt>
                          <dd className="tabular-nums text-ink">
                            {formatDateLocalized(checkoutDraft.date, locale)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>{messages.booking.voucher.departureCity}</dt>
                          <dd className="text-ink text-right">
                            {hubMeta?.name ?? departureOption.cityName}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>{messages.booking.voucher.departureReturn}</dt>
                          <dd className="tabular-nums text-ink text-right">
                            {departureOption.schedule.departureTime} –{" "}
                            {departureOption.schedule.returnTime} (
                            {formatDurationLocalized(
                              departureOption.schedule.durationHours,
                              departureOption.schedule.durationDays,
                              locale,
                            )}
                            )
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>{messages.tourDetail.groupType}</dt>
                          <dd className="text-ink text-right">
                            {experienceTierLabel} · {variant.title}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>{messages.booking.voucher.participants}</dt>
                          <dd className="text-ink text-right">
                            {formatPartySummary(
                              checkoutDraft.adults,
                              checkoutDraft.children,
                              checkoutDraft.infants,
                              locale,
                            )}
                          </dd>
                        </div>
                        {guidingLanguageLabel && (
                          <div className="flex justify-between gap-2">
                            <dt>{copy.guidingLanguageSummaryLabel}</dt>
                            <dd className="text-ink text-right font-medium">
                              {guidingLanguageLabel}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="rounded-xl border border-sand bg-ivory p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="tabular-nums text-[13px] text-petrol">
                          {messages.booking.voucher.leadTravellerTitle}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setStep(2);
                            scrollPageToTop();
                          }}
                          className="inline-flex min-h-[36px] items-center text-xs font-semibold text-accent hover:underline cursor-pointer"
                        >
                          {messages.common.edit}
                        </button>
                      </div>
                      {savedCustomer ? (
                        <dl className="space-y-1 text-xs text-slate">
                          <div className="flex justify-between gap-2">
                            <dt>{messages.booking.voucher.leadGuest}</dt>
                            <dd className="font-medium text-ink">
                              {savedCustomer.firstName} {savedCustomer.lastName}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt>{messages.booking.voucher.email}</dt>
                            <dd className="text-ink break-all text-right">
                              {savedCustomer.email}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt>{messages.booking.voucher.phone}</dt>
                            <dd className="tabular-nums text-ink">
                              {savedCustomer.phone}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt>{messages.booking.voucher.nationality}</dt>
                            <dd className="text-ink">
                              {savedCustomer.nationality}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2 pt-1 border-t border-sand/60">
                            <dt>{messages.booking.voucher.hotelAddress}</dt>
                            <dd className="text-ink text-right">
                              {savedCustomer.pickupHotel}
                            </dd>
                          </div>
                        </dl>
                      ) : (
                        <p className="text-xs text-slate">
                          {isPl
                            ? "Uzupełnij dane kontaktowe i hotel."
                            : "Please complete contact & hotel details."}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Promo Code / Discount Module */}
                  {!pricing.isOnRequest && (
                    <div className="rounded-xl border border-sand bg-ivory p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="checkout-promo-input"
                          className="flex items-center gap-2 tabular-nums text-[13px] text-petrol"
                        >
                          <Tag className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {mc.promo.label}
                        </label>
                        <span className="text-[13px] text-slate">
                          {mc.promo.hint}
                        </span>
                      </div>

                      {pricing.discount ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-olive/40 bg-olive/10 px-3.5 py-2.5 text-xs">
                          <div className="flex items-center gap-2 text-ink">
                            <Check
                              className="h-4 w-4 text-olive shrink-0"
                              strokeWidth={2}
                            />
                            <span>
                              <strong>{pricing.discount.code}</strong> —{" "}
                              {pricing.discount.label} (−
                              {formatPriceEur(pricing.discount.amount, locale)})
                            </span>
                          </div>
                          <button
                            type="button"
                            data-testid="checkout-promo-remove"
                            onClick={handleRemovePromo}
                            className="inline-flex min-h-[36px] items-center gap-1 tabular-nums text-[13px] text-accent hover:underline cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            {mc.promo.removeBtn}
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <input
                            id="checkout-promo-input"
                            data-testid="checkout-promo-input"
                            type="text"
                            value={promoInput}
                            onChange={(e) => {
                              setPromoInputOverride(e.target.value);
                              if (promoError) setPromoError(null);
                            }}
                            placeholder={mc.promo.placeholder}
                            className="flex-1 min-h-[44px] rounded-xl border border-sand bg-linen/30 px-3 py-2 tabular-nums text-base sm:text-sm text-ink placeholder:normal-case"
                          />
                          <Button
                            type="button"
                            variant="petrol"
                            size="md"
                            data-testid="checkout-promo-apply"
                            onClick={handleApplyPromo}
                            className="min-h-[44px] sm:w-auto"
                          >
                            {mc.promo.applyBtn}
                          </Button>
                        </div>
                      )}

                      {promoError && (
                        <p
                          role="alert"
                          data-testid="checkout-promo-error"
                          className="text-xs font-medium text-accent"
                        >
                          {promoError}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Payment Mode Selector */}
                  <div className="space-y-3">
                    <span className="block tabular-nums text-[13px] text-slate">
                      {mc.paymentSectionTitle}
                    </span>

                    {pricing.isOnRequest ? (
                      <div
                        data-testid="on-request-routing-notice"
                        className="rounded-xl border border-petrol/35 bg-petrol/8 p-4 text-xs text-ink space-y-1.5"
                      >
                        <p className="font-semibold text-petrol">
                          {isPl
                            ? "Zapytanie o wycenę (bez płatności)"
                            : "Quote Request Preview (No Payment Charged)"}
                        </p>
                        <p className="leading-relaxed">
                          {mc.onRequestSubmitDesc} (
                          <span className="tabular-nums">ADM-2026-...</span>) —{" "}
                          {messages.booking.voucher.descOnRequest}
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {/* Full Payment */}
                        <label
                          className={cn(
                            "flex min-h-[56px] flex-col justify-between rounded-xl border p-3.5 cursor-pointer transition-colors",
                            checkoutDraft.paymentMode === "full"
                              ? "border-petrol bg-ivory ring-1 ring-petrol/20"
                              : "border-sand bg-ivory/65 hover:bg-ivory",
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-ink">
                                {mc.payFullTitle}
                              </p>
                              <p className="mt-0.5 text-xs text-slate">
                                {mc.payFullDesc}
                              </p>
                            </div>
                            <input
                              type="radio"
                              name="paymentMode"
                              value="full"
                              data-testid="payment-mode-full"
                              checked={checkoutDraft.paymentMode === "full"}
                              onChange={() =>
                                updateDraft({ paymentMode: "full" })
                              }
                              className="mt-0.5 h-5 w-5 shrink-0 accent-terracotta"
                            />
                          </div>
                          <p className="mt-3 tabular-nums text-sm font-semibold text-ink">
                            {formatPriceEur(pricing.total, locale)}{" "}
                            {isPl ? "teraz" : "due now"}
                          </p>
                        </label>

                        {/* Deposit */}
                        {depositEligible && (
                          <label
                            className={cn(
                              "flex min-h-[56px] flex-col justify-between rounded-xl border p-3.5 cursor-pointer transition-colors",
                              checkoutDraft.paymentMode === "deposit"
                                ? "border-petrol bg-ivory ring-1 ring-petrol/20"
                                : "border-sand bg-ivory/65 hover:bg-ivory",
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold text-ink">
                                  {mc.payDepositTitle} (
                                  {variant.priceRule.depositPercentage}%)
                                </p>
                                <p className="mt-0.5 text-xs text-slate">
                                  {mc.payDepositDesc}
                                </p>
                              </div>
                              <input
                                type="radio"
                                name="paymentMode"
                                value="deposit"
                                data-testid="payment-mode-deposit"
                                checked={checkoutDraft.paymentMode === "deposit"}
                                onChange={() =>
                                  updateDraft({ paymentMode: "deposit" })
                                }
                                className="mt-0.5 h-5 w-5 shrink-0 accent-terracotta"
                              />
                            </div>
                            <p className="mt-3 tabular-nums text-sm font-semibold text-ink">
                              {formatPriceEur(
                                pricing.total !== null
                                  ? Math.round(
                                      pricing.total *
                                        (variant.priceRule.depositPercentage /
                                          100) *
                                        100,
                                    ) / 100
                                  : null,
                                locale,
                              )}{" "}
                              {isPl ? "teraz" : "due now"}
                            </p>
                          </label>
                        )}

                        {/* Pay Later */}
                        <label
                          className={cn(
                            "flex min-h-[56px] flex-col justify-between rounded-xl border p-3.5 cursor-pointer transition-colors",
                            checkoutDraft.paymentMode === "pay-later"
                              ? "border-petrol bg-ivory ring-1 ring-petrol/20"
                              : "border-sand bg-ivory/65 hover:bg-ivory",
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-ink">
                                {mc.payLaterTitle}
                              </p>
                              <p className="mt-0.5 text-xs text-slate">
                                {mc.payLaterDesc}
                              </p>
                            </div>
                            <input
                              type="radio"
                              name="paymentMode"
                              value="pay-later"
                              data-testid="payment-mode-pay-later"
                              checked={checkoutDraft.paymentMode === "pay-later"}
                              onChange={() =>
                                updateDraft({ paymentMode: "pay-later" })
                              }
                              className="mt-0.5 h-5 w-5 shrink-0 accent-terracotta"
                            />
                          </div>
                          <p className="mt-3 tabular-nums text-sm font-semibold text-ink">
                            {formatPriceEur(0, locale)}{" "}
                            {isPl ? "teraz" : "due now"}
                          </p>
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Cancellation & Operational Conditions */}
                  <div className="rounded-xl border border-sand bg-ivory p-4 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <ShieldCheck
                        className="h-4 w-4 text-olive shrink-0"
                        strokeWidth={1.75}
                      />
                      <h3 className="text-sm font-semibold text-ink">
                        {isPl
                          ? "Warunki anulacji i odbioru (orientacyjne)"
                          : "Cancellation & Pickup Conditions (Illustrative)"}
                      </h3>
                    </div>
                    <p className="text-xs text-slate leading-relaxed">
                      {tour.cancellationPolicy}
                    </p>
                    <p className="text-xs text-slate leading-relaxed">
                      {isPl
                        ? "Orientacyjne okno odbioru: "
                        : "Illustrative pickup window: "}
                      <span className="tabular-nums text-ink">
                        {selectedPickupLocation?.pickupWindow ??
                          departureOption.schedule.departureTime}
                      </span>
                      {isPl
                        ? ". Dokładną godzinę odbioru oraz zasady anulacji potwierdza lokalny organizator."
                        : ". Final pickup time and cancellation terms are confirmed by the local operator."}
                    </p>
                    <p className="text-[13px] text-slate border-t border-sand/70 pt-2">
                      {messages.brand.demoDisclaimer}
                    </p>
                  </div>

                  {/* Mandatory Terms Consent */}
                  <div className="space-y-2">
                    <label className="flex min-h-[48px] items-start gap-3 rounded-xl border border-sand bg-ivory p-3.5 cursor-pointer">
                      <input
                        ref={termsCheckboxRef}
                        type="checkbox"
                        data-testid="terms-consent-checkbox"
                        checked={termsAccepted}
                        aria-invalid={Boolean(termsError)}
                        aria-describedby={
                          termsError ? "terms-consent-error-msg" : undefined
                        }
                        onChange={(e) => {
                          setTermsAccepted(e.target.checked);
                          if (e.target.checked) setTermsError(null);
                        }}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-terracotta"
                      />
                      <span className="text-xs text-ink leading-relaxed">
                        {isPl ? (
                          <>
                            Zapoznałem/am się z orientacyjnymi zasadami
                            anulacji oraz{" "}
                            <LocaleLink
                              href="/terms"
                              className="font-semibold text-petrol underline underline-offset-2 hover:text-accent"
                            >
                              Regulaminem rezerwacji
                            </LocaleLink>{" "}
                            i rozumiem, że ta rezerwacja podglądowa zapisywana
                            jest wyłącznie w mojej przeglądarce — żadna płatność
                            nie zostanie pobrana ani wysłana do organizatora.
                          </>
                        ) : (
                          <>
                            I acknowledge the illustrative cancellation
                            conditions and{" "}
                            <LocaleLink
                              href="/terms"
                              className="font-semibold text-petrol underline underline-offset-2 hover:text-accent"
                            >
                              Booking Terms &amp; Conditions
                            </LocaleLink>
                            , and understand that this demo reservation is saved
                            only in this browser — no payment will be charged
                            and no booking or email will be sent to the
                            operator.
                          </>
                        )}
                      </span>
                    </label>
                    {termsError && (
                      <p
                        id="terms-consent-error-msg"
                        role="alert"
                        data-testid="terms-consent-error"
                        className="text-xs font-medium text-accent"
                      >
                        {termsError}
                      </p>
                    )}
                    {submitError && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-accent"
                      >
                        {submitError}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 border-t border-sand pt-5">
                    <Button
                      variant="outline"
                      size="md"
                      onClick={() => {
                        setStep(4);
                        scrollPageToTop();
                      }}
                      className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                    >
                      <ArrowLeft
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                      />
                      {isPl
                        ? "Wróć do odbioru i hotelu"
                        : "Back to Pickup & Hotel"}
                    </Button>
                    <Button
                      variant="primary"
                      size="lg"
                      disabled={isSubmitting}
                      data-testid="checkout-proceed-payment"
                      onClick={handleStep5Proceed}
                      className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                    >
                      {pricing.isOnRequest
                        ? isSubmitting
                          ? isPl
                            ? "Zapisywanie zapytania..."
                            : "Saving Demo Quote Request..."
                          : mc.submitQuoteRequest
                        : mc.continueToPayment}
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                      />
                    </Button>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Sticky Itemized Price Breakdown (Desktop lg+) */}
          <aside className="hidden lg:block lg:col-span-4">
            <div className="lg:sticky lg:top-24 rounded-xl border border-sand bg-linen/70 overflow-hidden">
              <div className="bg-petrol px-5 py-4 text-ivory">
                <p className="tabular-nums text-[13px] text-aqua">
                  {mc.summaryTitle}
                </p>
                <h2 className="mt-1 font-display text-lg text-ivory">
                  {tour.title}
                </h2>
              </div>
              <div className="p-5 sm:p-6 space-y-5">
                {renderPriceBreakdown(true)}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div
        data-testid="mobile-checkout-bar"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-ivory/95 backdrop-blur-sm px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden shadow-[0_-4px_16px_rgba(32,37,33,0.06)]"
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="tabular-nums text-[13px] text-slate truncate">
              {pricing.isOnRequest
                ? messages.tourCard.onRequest
                : step === 5
                  ? isPl
                    ? "Płatne teraz (symulacja)"
                    : "Due now"
                  : messages.tourDetail.bookingPanel.totalLabel}
            </p>
            <p className="font-display text-lg text-ink leading-tight truncate">
              {step === 5 ? dueNowDisplayLabel : totalDisplayLabel}
            </p>
          </div>

          {step === 1 && (
            <Button
              variant="primary"
              size="md"
              data-testid="mobile-checkout-continue"
              disabled={isStep1Blocked}
              onClick={handleContinueFromStep1}
              className="min-h-[44px] shrink-0"
            >
              {isPl ? "Dalej" : "Continue"}
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Button>
          )}
          {step === 2 && (
            <Button
              variant="primary"
              size="md"
              data-testid="mobile-checkout-continue"
              onClick={() => contactFormRef.current?.requestSubmit()}
              className="min-h-[44px] shrink-0"
            >
              {isPl ? "Uczestnicy" : "Travellers"}
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Button>
          )}
          {step === 3 && (
            <Button
              variant="primary"
              size="md"
              data-testid="mobile-checkout-continue"
              onClick={handleContinueFromStep3}
              className="min-h-[44px] shrink-0"
            >
              {isPl ? "Odbiór" : "Pickup"}
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Button>
          )}
          {step === 4 && (
            <Button
              variant="primary"
              size="md"
              data-testid="mobile-checkout-continue"
              onClick={() => pickupFormRef.current?.requestSubmit()}
              className="min-h-[44px] shrink-0"
            >
              {isPl ? "Podsumowanie" : "Summary"}
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Button>
          )}
          {step === 5 && (
            <Button
              variant="primary"
              size="md"
              data-testid="mobile-checkout-continue"
              disabled={isSubmitting}
              onClick={handleStep5Proceed}
              className="min-h-[44px] shrink-0"
            >
              {pricing.isOnRequest
                ? isSubmitting
                  ? isPl
                    ? "Zapisywanie..."
                    : "Submitting..."
                  : isPl
                    ? "Wyślij zapytanie"
                    : "Submit Request"
                : isPl
                  ? "Do płatności"
                  : "Continue to Pay"}
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

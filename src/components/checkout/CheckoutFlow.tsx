"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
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
  Users,
} from "lucide-react";
import {
  CheckoutCustomerSchema,
  clearCheckoutCustomer,
  clearCheckoutProgress,
  getSavedCheckoutCustomer,
  getSavedCheckoutCustomerDraft,
  getSavedCheckoutProgress,
  resolvePickupLocationsForOption,
  resolveTourAndSelection,
  saveCheckoutCustomer,
  saveCheckoutCustomerDraft,
  saveCheckoutProgress,
  type CheckoutCustomerInfo,
} from "@/components/checkout/checkoutSession";
import { CheckoutStepper } from "@/components/checkout/CheckoutStepper";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { VerificationBadge } from "@/components/ui/VerificationBadge";
import { brandConfig } from "@/config/brand";
import { getCategoryMeta, getDepartureHubMeta } from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  getNextAvailableDates,
  isDateAvailableForTour,
} from "@/lib/availability";
import { formatPrice } from "@/lib/currency";
import { calculateBookingPrice } from "@/lib/pricing";
import { bookingService } from "@/lib/services/bookingService";
import { cn, formatDisplayDate, formatDuration } from "@/lib/utils";
import type {
  CheckoutDraft,
  DepartureCity,
  DepartureHubSlug,
  PickupLocation,
  Tour,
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

const QUICK_DEMO_PRESETS: QuickDemoPreset[] = [
  {
    tourSlug: "el-jem-kairouan-monastir-heritage",
    citySlug: "monastir",
    variantPreference: "group",
    label: "Sahel Heritage · Shared",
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
    label: "Tunis & Carthage · Private",
    note: "Hammamet departure · Per-vehicle flat rate",
  },
  {
    tourSlug: "two-day-private-desert-camp-starlight",
    citySlug: "monastir",
    variantPreference: "private",
    label: "Private Desert Camp · On Request",
    note: "Tailored confirmation request · Zero card charge",
  },
];

const PRICING_BASIS_LABELS = {
  "per-person": "per person",
  "per-vehicle": "per vehicle (flat rate)",
  "per-group": "per private group",
  "on-request": "on request",
} as const;

const CUSTOMER_FIELD_ORDER: (keyof CheckoutCustomerInfo)[] = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "whatsapp",
  "nationality",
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
  const router = useRouter();
  const { checkoutDraft, setCheckoutDraft, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const [stepOverride, setStepOverride] = useState<1 | 2 | 3 | null>(null);
  const [maxReachableOverride, setMaxReachableOverride] = useState<
    1 | 2 | 3 | null
  >(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [savedCustomerOverride, setSavedCustomerOverride] =
    useState<CheckoutCustomerInfo | null>(null);
  const restoredForSlugRef = useRef<string | null>(null);
  const customerFormRef = useRef<HTMLFormElement | null>(null);
  const termsCheckboxRef = useRef<HTMLInputElement | null>(null);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const savedCustomer = useMemo(() => {
    if (savedCustomerOverride) return savedCustomerOverride;
    if (!isHydrated) return null;
    return getSavedCheckoutCustomer();
  }, [savedCustomerOverride, isHydrated]);

  const persistedProgress = useMemo(() => {
    if (!isHydrated || !checkoutDraft) return null;
    return getSavedCheckoutProgress(checkoutDraft.tourSlug);
  }, [isHydrated, checkoutDraft]);

  const step: 1 | 2 | 3 = useMemo(() => {
    if (stepOverride !== null) return stepOverride;
    if (!persistedProgress) return 1;
    return persistedProgress.step === 3 && !savedCustomer
      ? 2
      : persistedProgress.step;
  }, [stepOverride, persistedProgress, savedCustomer]);

  const maxReachableStep: 1 | 2 | 3 = useMemo(() => {
    if (maxReachableOverride !== null) return maxReachableOverride;
    if (!persistedProgress) return 1;
    return persistedProgress.maxReachableStep === 3 && !savedCustomer
      ? 2
      : persistedProgress.maxReachableStep;
  }, [maxReachableOverride, persistedProgress, savedCustomer]);

  const setStep = (next: 1 | 2 | 3) => setStepOverride(next);
  const setMaxReachableStep = (
    next: 1 | 2 | 3 | ((prev: 1 | 2 | 3) => 1 | 2 | 3),
  ) => {
    setMaxReachableOverride((prev) => {
      const current = prev ?? maxReachableStep;
      return typeof next === "function" ? next(current) : next;
    });
  };
  const setSavedCustomer = (next: CheckoutCustomerInfo | null) =>
    setSavedCustomerOverride(next);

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
      return { available: false, reason: "Select a valid excursion date." };
    }
    return isDateAvailableForTour(
      resolved.tour,
      checkoutDraft.date,
      resolved.departureOption.citySlug,
    );
  }, [resolved, checkoutDraft]);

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
    });
  }, [resolved, checkoutDraft, selectedExtras]);

  const {
    register,
    handleSubmit,
    reset: resetCustomerForm,
    setValue: setCustomerField,
    getValues: getCustomerFormValues,
    formState: { errors: customerErrors },
  } = useForm<CheckoutCustomerInfo>({
    resolver: zodResolver(CheckoutCustomerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      whatsapp: "",
      nationality: "",
      pickupHotel: "",
      leadTravellerNotes: "",
      specialRequests: "",
    },
  });

  // Restore saved customer draft fields into react-hook-form once hydrated
  useEffect(() => {
    if (!isHydrated || !checkoutDraft) return;
    if (restoredForSlugRef.current === checkoutDraft.tourSlug) return;
    restoredForSlugRef.current = checkoutDraft.tourSlug;

    const validatedCustomer = getSavedCheckoutCustomer();
    const customerDraft = getSavedCheckoutCustomerDraft();
    const source = customerDraft ?? validatedCustomer;

    if (source || checkoutDraft.pickupHotel || checkoutDraft.specialRequests) {
      resetCustomerForm({
        firstName: source?.firstName ?? "",
        lastName: source?.lastName ?? "",
        email: source?.email ?? "",
        phone: source?.phone ?? "",
        whatsapp: source?.whatsapp ?? "",
        nationality: source?.nationality ?? "",
        pickupHotel: source?.pickupHotel || checkoutDraft.pickupHotel || "",
        leadTravellerNotes: source?.leadTravellerNotes ?? "",
        specialRequests:
          source?.specialRequests || checkoutDraft.specialRequests || "",
      });
    }
  }, [isHydrated, checkoutDraft, resetCustomerForm]);

  // Persist step progress across refreshes and back navigation
  useEffect(() => {
    if (!isHydrated || !checkoutDraft) return;
    saveCheckoutProgress({
      step,
      maxReachableStep,
      tourSlug: checkoutDraft.tourSlug,
    });
  }, [isHydrated, checkoutDraft, step, maxReachableStep]);

  const handlePersistCustomerDraft = () => {
    const values = getCustomerFormValues();
    const hasAnyValue = Object.values(values).some(
      (v) => typeof v === "string" && v.length > 0,
    );
    if (hasAnyValue) {
      saveCheckoutCustomerDraft(values);
    }
  };

  const updateDraft = (patch: Partial<CheckoutDraft>) => {
    if (!checkoutDraft) return;
    setCheckoutDraft({
      ...checkoutDraft,
      ...patch,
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
      paymentMode:
        variant.priceRule.basis === "on-request"
          ? "pay-later"
          : variant.priceRule.depositPercentage > 0 &&
              variant.priceRule.depositPercentage < 100
            ? "deposit"
            : "full",
      specialRequests: "",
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

    if (checkoutDraft.pickupHotel.trim().length > 0) {
      setCustomerField("pickupHotel", checkoutDraft.pickupHotel.trim(), {
        shouldValidate: false,
      });
    }
    if (checkoutDraft.specialRequests.trim().length > 0) {
      setCustomerField(
        "specialRequests",
        checkoutDraft.specialRequests.trim(),
        { shouldValidate: false },
      );
    }

    setStep(2);
    setMaxReachableStep((prev) => (prev < 2 ? 2 : prev));
    scrollPageToTop();
  };

  const handleAutofillDemoCustomer = () => {
    const sample: CheckoutCustomerInfo = {
      firstName: "Claire",
      lastName: "Bennett",
      email: "claire.bennett@example.test",
      phone: "+44 7700 900112",
      whatsapp: "+44 7700 900112",
      nationality: "United Kingdom",
      pickupHotel:
        checkoutDraft?.pickupHotel.trim() ||
        "Iberostar Selection Kuriat Palace, Skanes",
      leadTravellerNotes: "No mobility restrictions.",
      specialRequests:
        checkoutDraft?.specialRequests.trim() ||
        "Prefer English-speaking guide.",
    };
    resetCustomerForm(sample);
    saveCheckoutCustomerDraft(sample);
  };

  const handleCustomerInvalid = (errors: FieldErrors<CheckoutCustomerInfo>) => {
    const firstInvalidKey = CUSTOMER_FIELD_ORDER.find((field) =>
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

  const handleCustomerSubmit = handleSubmit((data) => {
    saveCheckoutCustomer(data);
    setSavedCustomer(data);

    if (checkoutDraft) {
      updateDraft({
        pickupHotel: data.pickupHotel.trim(),
        specialRequests: data.specialRequests?.trim() ?? "",
        pickupLocationId:
          checkoutDraft.pickupLocationId ?? selectedPickupLocation?.id,
      });
    }

    setStep(3);
    setMaxReachableStep(3);
    scrollPageToTop();
  }, handleCustomerInvalid);

  const handleStep3Proceed = () => {
    setTermsError(null);
    setSubmitError(null);

    if (!termsAccepted) {
      setTermsError(
        "Please confirm that you have reviewed the booking summary and demo terms before continuing.",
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
        const booking = bookingService.createBooking({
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
          travellers: [
            {
              firstName: customer.firstName,
              lastName: customer.lastName,
              type: "adult",
            },
          ],
          paymentMode: "pay-later",
          specialRequests: customer.specialRequests || undefined,
        });

        setCheckoutDraft(null);
        clearCheckoutCustomer();
        router.push(`/booking/confirmation/${booking.reference}`);
      } catch (err) {
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Unable to create your confirmation request.",
        );
        setIsSubmitting(false);
      }
      return;
    }

    router.push("/checkout/payment");
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-12 w-full rounded-[4px] border border-sand bg-linen/60 animate-pulse" />
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 h-96 rounded-[4px] border border-sand bg-linen/50 animate-pulse" />
          <div className="lg:col-span-4 h-72 rounded-[4px] border border-sand bg-linen/50 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!checkoutDraft || !resolved || !pricing) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <EmptyState
          title="No excursion selected for checkout yet"
          description="Choose a shared or private excursion from the catalogue first, or load one of the quick demo reservations below to explore the full checkout and voucher flow."
          actionLabel="Browse Excursions"
          actionHref="/tours"
          secondaryAction={
            <Link
              href="/booking/manage"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Lookup Existing Booking
            </Link>
          }
        />

        <section
          aria-labelledby="quick-demo-drafts-heading"
          className="rounded-[4px] border border-sand bg-linen/60 p-6 sm:p-8"
        >
          <div className="border-b border-sand pb-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
              Preview Helper
            </p>
            <h2
              id="quick-demo-drafts-heading"
              className="mt-1 font-serif text-2xl font-medium text-charcoal"
            >
              Start Checkout with a Sample Excursion
            </h2>
            <p className="mt-1 text-sm text-slate">
              Select any preset to populate your booking draft with the next
              valid departure date and inspect illustrative pricing rules.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {QUICK_DEMO_PRESETS.map((preset) => (
              <button
                key={`${preset.tourSlug}-${preset.variantPreference}`}
                type="button"
                data-testid={`quick-demo-${preset.tourSlug}`}
                onClick={() => handleLoadQuickDemo(preset)}
                className="group flex flex-col justify-between rounded-[4px] border border-sand bg-ivory p-4 text-left transition-colors hover:border-terracotta cursor-pointer"
              >
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta">
                    {preset.label}
                  </span>
                  <p className="mt-1 font-serif text-lg font-medium text-charcoal group-hover:text-terracotta">
                    {tours.find((t) => t.slug === preset.tourSlug)?.title ??
                      preset.tourSlug}
                  </p>
                  <p className="mt-1 text-xs text-slate leading-relaxed">
                    {preset.note}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-mediterranean">
                  Load into Checkout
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
    getDepartureHubMeta(departureOption.citySlug) ??
    departureCities.find((c) => c.slug === departureOption.citySlug);
  const categoryMeta = getCategoryMeta(tour.category);
  const depositEligible =
    !pricing.isOnRequest &&
    variant.priceRule.depositPercentage > 0 &&
    variant.priceRule.depositPercentage < 100;

  const isStep1Blocked =
    !dateValidation.available ||
    pricing.capacityExceeded ||
    pricing.belowMinimumParticipants;

  const totalDisplayLabel = pricing.isOnRequest
    ? "On request"
    : formatPrice(pricing.total, pricing.currency);
  const dueNowDisplayLabel = pricing.isOnRequest
    ? "On request"
    : formatPrice(pricing.deposit.amountDueNow, pricing.currency);

  const renderPriceBreakdown = (withTestIds: boolean) => (
    <>
      <dl className="space-y-2.5 text-sm">
        <div className="flex items-start justify-between gap-3">
          <dt className="text-slate min-w-0">
            <span className="block font-medium text-charcoal">
              {variant.title}
            </span>
            <span className="text-xs text-slate">
              {PRICING_BASIS_LABELS[pricing.basis]} · {pricing.adults} adult
              {pricing.adults > 1 ? "s" : ""}
              {pricing.children > 0
                ? `, ${pricing.children} child${
                    pricing.children > 1 ? "ren" : ""
                  }`
                : ""}
            </span>
          </dt>
          <dd
            data-testid={withTestIds ? "checkout-base-total" : undefined}
            className="font-mono font-semibold text-charcoal shrink-0"
          >
            {pricing.isOnRequest
              ? "On request"
              : formatPrice(pricing.baseTotal, pricing.currency)}
          </dd>
        </div>

        {pricing.freeChildren > 0 && (
          <div className="flex items-center justify-between gap-2 text-xs text-olive">
            <dt>
              Free child allowance (under {variant.priceRule.freeUnderAge} yrs)
            </dt>
            <dd className="font-mono shrink-0">{pricing.freeChildren} free</dd>
          </div>
        )}

        {pricing.extrasBreakdown.length > 0 && (
          <div className="border-t border-sand/70 pt-2.5 space-y-2">
            <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-slate">
              Optional Extras
            </dt>
            {pricing.extrasBreakdown.map((extra) => (
              <div
                key={extra.extraId}
                className="flex items-start justify-between gap-2 text-xs"
              >
                <span className="text-charcoal min-w-0">
                  {extra.title}{" "}
                  <span className="text-slate">
                    ({extra.quantity} ×{" "}
                    {formatPrice(extra.unitPrice, pricing.currency)})
                  </span>
                </span>
                <span className="font-mono font-medium text-charcoal shrink-0">
                  {formatPrice(extra.lineTotal, pricing.currency)}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="border-t border-sand pt-3 flex items-baseline justify-between gap-3">
          <dt className="font-serif text-lg font-medium text-charcoal">
            Total Estimate
          </dt>
          <dd
            data-testid={withTestIds ? "checkout-total-price" : undefined}
            className="font-serif text-2xl font-semibold text-charcoal shrink-0"
          >
            {totalDisplayLabel}
          </dd>
        </div>

        {!pricing.isOnRequest && (
          <div className="rounded-[3px] border border-sand bg-ivory p-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate">Selected mode</span>
              <span className="font-semibold text-charcoal capitalize text-right">
                {pricing.deposit.mode === "full"
                  ? "Full Payment (100%)"
                  : pricing.deposit.mode === "deposit"
                    ? `Deposit (${pricing.deposit.depositPercentage}%)`
                    : "Pay Later / Request"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate">Simulated due now</span>
              <span
                data-testid={withTestIds ? "checkout-due-now" : undefined}
                className="font-mono font-semibold text-terracotta-hover shrink-0"
              >
                {dueNowDisplayLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate">Balance on arrival / later</span>
              <span className="font-mono text-charcoal shrink-0">
                {formatPrice(
                  pricing.deposit.amountRemaining,
                  pricing.currency,
                )}
              </span>
            </div>
          </div>
        )}
      </dl>

      <div className="border-t border-sand pt-3 text-xs text-slate space-y-1.5">
        <p className="flex items-center gap-1.5 text-charcoal font-medium">
          <Users className="h-3.5 w-3.5 text-mediterranean shrink-0" strokeWidth={1.75} />
          {pricing.isOnRequest
            ? "Demo quote request (on request)"
            : departureOption.availability.instantConfirmation
              ? "Demo confirmation preview"
              : "Demo confirmation request"}
        </p>
        <p className="flex items-start gap-1.5 leading-relaxed">
          <Info className="h-3.5 w-3.5 text-mediterranean shrink-0 mt-0.5" strokeWidth={1.75} />
          <span>
            Demo reservation saved only in this browser — no payment is charged
            and no booking or email is sent to the operator.
          </span>
        </p>
        <p className="flex items-center gap-1.5 text-olive">
          <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          Printable demo voucher preview included.
        </p>
      </div>
    </>
  );

  return (
    <div className="has-mobile-bar mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-6 sm:pt-10 lg:px-8 lg:pb-10">
      {/* Header & Stepper */}
      <div className="space-y-4 sm:space-y-5 border-b border-sand pb-5 sm:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <Link
              href={`/tours/${tour.slug}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              Back to Excursion
            </Link>
            <h1 className="font-serif text-2xl sm:text-4xl font-medium text-charcoal">
              Reservation Checkout
            </h1>
          </div>
          <Badge tone="mediterranean">Demo Flow · No Real Charges</Badge>
        </div>

        <CheckoutStepper
          currentStep={step}
          maxReachableStep={maxReachableStep}
          onStepSelect={(target) => {
            setStep(target);
            scrollPageToTop();
          }}
        />
      </div>

      {/* Collapsible Booking Summary (Mobile & Tablet < lg) */}
      <div className="mt-5 lg:hidden rounded-[4px] border border-sand bg-linen">
        <button
          type="button"
          data-testid="mobile-summary-toggle"
          aria-expanded={mobileSummaryOpen}
          aria-controls="mobile-checkout-summary-panel"
          onClick={() => setMobileSummaryOpen((open) => !open)}
          className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-semibold text-charcoal">
              {mobileSummaryOpen ? "Hide summary" : "Show summary"}
            </span>
            <span className="text-slate" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-sm font-semibold text-terracotta-hover truncate">
              {totalDisplayLabel}
            </span>
          </span>
          {mobileSummaryOpen ? (
            <ChevronUp className="h-4 w-4 text-slate shrink-0" strokeWidth={1.75} />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate shrink-0" strokeWidth={1.75} />
          )}
        </button>

        {mobileSummaryOpen && (
          <div
            id="mobile-checkout-summary-panel"
            data-testid="mobile-summary-panel"
            className="border-t border-sand px-4 py-4 space-y-4"
          >
            <div className="border-b border-sand/70 pb-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-mediterranean">
                Itemized Price Breakdown
              </p>
              <p className="mt-0.5 font-serif text-lg font-medium text-charcoal">
                {tour.title}
              </p>
            </div>
            {renderPriceBreakdown(false)}
          </div>
        )}
      </div>

      {/* Main 2-column grid */}
      <div className="mt-6 lg:mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Active Step */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {step === 1 && (
            <section
              data-testid="checkout-step-1"
              aria-labelledby="step1-heading"
              className="space-y-6"
            >
              {/* Excursion Overview Banner */}
              <div className="overflow-hidden rounded-[4px] border border-sand bg-ivory">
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
                      <div className="flex h-full min-h-[160px] items-center justify-center text-xs uppercase tracking-[0.1em] text-slate">
                        {tour.destinationRegion}
                      </div>
                    )}
                  </div>
                  <div className="p-5 sm:col-span-8 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="linen">
                        {categoryMeta?.shortName ?? tour.category}
                      </Badge>
                      <VerificationBadge
                        confirmationStatus={tour.confirmationStatus}
                        status={tour.verificationStatus}
                        compact
                      />
                    </div>
                    <h2
                      id="step1-heading"
                      className="font-serif text-xl sm:text-2xl font-medium text-charcoal"
                    >
                      {tour.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate">
                      <span className="inline-flex items-center gap-1.5 font-mono text-charcoal">
                        <Clock className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                        {formatDuration(
                          departureOption.schedule.durationHours,
                          departureOption.schedule.durationDays,
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-charcoal">
                        <Calendar className="h-3.5 w-3.5 text-mediterranean" strokeWidth={1.75} />
                        {departureOption.schedule.departureTime} –{" "}
                        {departureOption.schedule.returnTime}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-mediterranean" strokeWidth={1.75} />
                        {hubMeta?.name ?? departureOption.cityName}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Inline Configuration Controls */}
              <div className="rounded-[4px] border border-sand bg-linen/50 p-5 sm:p-6 space-y-6">
                <div className="border-b border-sand pb-3">
                  <h3 className="font-serif text-xl font-medium text-charcoal">
                    1. Review & Adjust Excursion Details
                  </h3>
                  <p className="mt-0.5 text-xs text-slate">
                    Modify departure city, date, format, participant count, pickup
                    point, or optional extras inline before entering traveller
                    details.
                  </p>
                </div>

                {/* Departure City & Format */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label
                      htmlFor="checkout-city"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate mb-1.5"
                    >
                      Departure City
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
                      className="w-full min-h-[44px] rounded-[3px] border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal focus:border-mediterranean"
                    >
                      {tour.departureOptions
                        .filter((opt) => opt.isAvailable)
                        .map((opt) => (
                          <option key={opt.citySlug} value={opt.citySlug}>
                            {opt.cityName} ({opt.schedule.departureTime})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="checkout-date"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate mb-1.5"
                    >
                      Travel Date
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
                      className="w-full min-w-0 max-w-full min-h-[44px] rounded-[3px] border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm font-mono text-charcoal focus:border-mediterranean"
                    />
                  </div>
                </div>

                {/* Date validation alert */}
                {!dateValidation.available && (
                  <div
                    id="checkout-date-error-msg"
                    role="alert"
                    data-testid="checkout-date-error"
                    className="rounded-[3px] border border-terracotta/50 bg-terracotta/10 p-3.5 text-xs text-charcoal space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle
                        className="h-4 w-4 text-terracotta shrink-0 mt-0.5"
                        strokeWidth={1.75}
                      />
                      <div>
                        <p className="font-semibold text-terracotta-hover">
                          Selected date unavailable
                        </p>
                        <p className="mt-0.5 text-charcoal/85">
                          {dateValidation.reason}
                        </p>
                      </div>
                    </div>
                    {nextAvailableDates.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs font-medium text-slate">
                          Next open dates:
                        </span>
                        {nextAvailableDates.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => updateDraft({ date: d })}
                            className="inline-flex min-h-[44px] sm:min-h-[32px] items-center rounded-[2px] border border-sand bg-ivory px-3 py-2 sm:px-2.5 sm:py-1 font-mono text-xs text-charcoal hover:border-terracotta cursor-pointer"
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Tour Variant */}
                <div>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate mb-2">
                    Tour Format & Tier
                  </span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {departureOption.variants.map((v) => {
                      const active = v.id === variant.id;
                      const rule = v.priceRule;
                      const priceSummary =
                        rule.basis === "on-request"
                          ? "Price on request"
                          : rule.basis === "per-person"
                            ? rule.adultPrice && rule.adultPrice > 0
                              ? `${formatPrice(rule.adultPrice, rule.currency)} / adult`
                              : "Price on request"
                            : rule.flatPrice && rule.flatPrice > 0
                              ? `${formatPrice(rule.flatPrice, rule.currency)} ${
                                  rule.basis === "per-vehicle"
                                    ? "per vehicle (flat)"
                                    : "per group (flat)"
                                }`
                              : "Price on request";
                      return (
                        <button
                          key={v.id}
                          type="button"
                          data-testid={`checkout-variant-${v.tourType}`}
                          onClick={() => handleVariantChange(v.id)}
                          className={cn(
                            "rounded-[3px] border p-3.5 text-left transition-colors cursor-pointer",
                            active
                              ? "border-terracotta bg-ivory"
                              : "border-sand bg-ivory/60 hover:bg-ivory",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-mediterranean">
                              {v.tourType === "private"
                                ? "Private"
                                : "Shared Group"}
                            </span>
                            <span className="text-xs font-semibold text-charcoal">
                              {priceSummary}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-charcoal">
                            {v.title}
                          </p>
                          {v.vehicleLabel && (
                            <p className="mt-0.5 text-xs text-slate">
                              {v.vehicleLabel} · Up to {rule.maxParticipants} guests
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
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                      Travellers ({pricing.totalParticipants} of{" "}
                      {variant.priceRule.minParticipants}–
                      {variant.priceRule.maxParticipants} allowed)
                    </span>
                    {variant.priceRule.freeUnderAge !== undefined &&
                      pricing.basis === "per-person" && (
                        <span className="text-xs text-olive font-medium">
                          Children under {variant.priceRule.freeUnderAge} travel
                          free
                        </span>
                      )}
                    {(pricing.basis === "per-vehicle" ||
                      pricing.basis === "per-group") && (
                      <span className="text-xs text-mediterranean font-medium">
                        Flat{" "}
                        {pricing.basis === "per-vehicle" ? "vehicle" : "group"}{" "}
                        rate — does not multiply per guest
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {/* Adults */}
                    <div className="flex items-center justify-between gap-2 rounded-[3px] border border-sand bg-ivory px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-charcoal">
                          Adults
                        </p>
                        <p className="text-xs text-slate">
                          Age {variant.priceRule.childMaxAge + 1}+
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label="Decrease adults"
                          onClick={() => handleAdultsChange(-1)}
                          disabled={checkoutDraft.adults <= 1}
                          className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-sand bg-linen text-charcoal disabled:opacity-40 cursor-pointer touch-manipulation"
                        >
                          <Minus className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                        <span
                          data-testid="checkout-adults-count"
                          className="w-7 text-center font-mono text-sm font-semibold"
                        >
                          {checkoutDraft.adults}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase adults"
                          data-testid="checkout-adults-plus"
                          onClick={() => handleAdultsChange(1)}
                          disabled={
                            pricing.totalParticipants >=
                            variant.priceRule.maxParticipants
                          }
                          className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-sand bg-linen text-charcoal disabled:opacity-40 cursor-pointer touch-manipulation"
                        >
                          <Plus className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    {/* Children */}
                    <div className="flex items-center justify-between gap-2 rounded-[3px] border border-sand bg-ivory px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-charcoal">
                          Children
                        </p>
                        <p className="text-xs text-slate">
                          Ages 0–{variant.priceRule.childMaxAge}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label="Decrease children"
                          onClick={() => handleChildrenChange(-1)}
                          disabled={checkoutDraft.children <= 0}
                          className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-sand bg-linen text-charcoal disabled:opacity-40 cursor-pointer touch-manipulation"
                        >
                          <Minus className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                        <span
                          data-testid="checkout-children-count"
                          className="w-7 text-center font-mono text-sm font-semibold"
                        >
                          {checkoutDraft.children}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase children"
                          data-testid="checkout-children-plus"
                          onClick={() => handleChildrenChange(1)}
                          disabled={
                            pricing.totalParticipants >=
                            variant.priceRule.maxParticipants
                          }
                          className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-sand bg-linen text-charcoal disabled:opacity-40 cursor-pointer touch-manipulation"
                        >
                          <Plus className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>

                    {/* Infants */}
                    <div className="flex items-center justify-between gap-2 rounded-[3px] border border-sand bg-ivory px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-charcoal">
                          Infants
                        </p>
                        <p className="text-xs text-slate">
                          Under 2 (lap/seat)
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label="Decrease infants"
                          onClick={() => handleInfantsChange(-1)}
                          disabled={checkoutDraft.infants <= 0}
                          className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-sand bg-linen text-charcoal disabled:opacity-40 cursor-pointer touch-manipulation"
                        >
                          <Minus className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                        <span className="w-7 text-center font-mono text-sm font-semibold">
                          {checkoutDraft.infants}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase infants"
                          onClick={() => handleInfantsChange(1)}
                          disabled={
                            pricing.totalParticipants >=
                            variant.priceRule.maxParticipants
                          }
                          className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-[2px] border border-sand bg-linen text-charcoal disabled:opacity-40 cursor-pointer touch-manipulation"
                        >
                          <Plus className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Child ages selector */}
                  {checkoutDraft.children > 0 && (
                    <div className="rounded-[3px] border border-sand bg-ivory p-3.5">
                      <p className="text-xs font-medium text-charcoal mb-2">
                        Specify child age(s) for accurate pricing:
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
                                <span>Child {idx + 1}:</span>
                                <select
                                  value={age}
                                  onChange={(e) =>
                                    handleChildAgeChange(
                                      idx,
                                      Number(e.target.value),
                                    )
                                  }
                                  className="min-h-[44px] sm:min-h-[36px] rounded-[2px] border border-sand bg-linen px-2.5 py-1.5 font-mono text-base sm:text-xs text-charcoal"
                                >
                                  {Array.from(
                                    {
                                      length:
                                        variant.priceRule.childMaxAge + 1,
                                    },
                                    (__, a) => (
                                      <option key={a} value={a}>
                                        {a} yrs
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

                  {pricing.capacityWarning && (
                    <p
                      role="alert"
                      className="flex items-center gap-2 rounded-[3px] border border-terracotta/50 bg-terracotta/10 px-3 py-2 text-xs font-medium text-terracotta-hover"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      {pricing.capacityWarning}
                    </p>
                  )}
                </div>

                {/* Pickup Zone & Hotel */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label
                      htmlFor="checkout-pickup-zone"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate mb-1.5"
                    >
                      Pickup Zone ({hubMeta?.name ?? departureOption.cityName})
                    </label>
                    <select
                      id="checkout-pickup-zone"
                      value={selectedPickupLocation?.id ?? ""}
                      onChange={(e) =>
                        updateDraft({ pickupLocationId: e.target.value })
                      }
                      className="w-full min-h-[44px] rounded-[3px] border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal focus:border-mediterranean"
                    >
                      {availablePickups.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.pickupWindow})
                        </option>
                      ))}
                    </select>
                    {selectedPickupLocation?.notes && (
                      <p className="mt-1 text-xs text-slate">
                        {selectedPickupLocation.notes}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="checkout-pickup-hotel"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate mb-1.5"
                    >
                      Hotel / Pickup Address (Optional here, required Step 2)
                    </label>
                    <input
                      id="checkout-pickup-hotel"
                      type="text"
                      inputMode="text"
                      autoComplete="street-address"
                      enterKeyHint="done"
                      value={checkoutDraft.pickupHotel}
                      onChange={(e) =>
                        updateDraft({ pickupHotel: e.target.value })
                      }
                      placeholder="e.g. Iberostar Kuriat Palace, Skanes"
                      className="w-full min-h-[44px] rounded-[3px] border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal placeholder:text-slate/60 focus:border-mediterranean"
                    />
                  </div>
                </div>

                {/* Optional Extras */}
                {tour.optionalExtras.length > 0 && (
                  <div>
                    <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate mb-2">
                      Optional Add-Ons & Upgrades
                    </span>
                    <div className="space-y-2.5">
                      {tour.optionalExtras.map((extra) => {
                        const checked = checkoutDraft.selectedExtraIds.includes(
                          extra.id,
                        );
                        return (
                          <label
                            key={extra.id}
                            className={cn(
                              "flex min-h-[48px] items-start justify-between gap-3 rounded-[3px] border p-3.5 cursor-pointer transition-colors",
                              checked
                                ? "border-terracotta bg-ivory"
                                : "border-sand bg-ivory/60 hover:bg-ivory",
                            )}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleExtra(extra.id)}
                                className="mt-0.5 h-5 w-5 shrink-0 accent-terracotta rounded-[2px]"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-charcoal">
                                  {extra.title}
                                </p>
                                <p className="mt-0.5 text-xs text-slate leading-relaxed">
                                  {extra.description}
                                </p>
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <span className="font-mono text-sm font-semibold text-charcoal">
                                +{formatPrice(extra.price, extra.currency)}
                              </span>
                              <span className="block text-[11px] text-slate">
                                {extra.pricingBasis === "per-person"
                                  ? "per person"
                                  : "per booking"}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-sand pt-4">
                  <Button
                    variant="primary"
                    size="lg"
                    data-testid="checkout-continue-step2"
                    disabled={isStep1Blocked}
                    onClick={handleContinueFromStep1}
                    className="w-full sm:w-auto min-h-[44px] whitespace-normal text-center"
                  >
                    Continue to Customer Information
                    <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  </Button>
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <section
              data-testid="checkout-step-2"
              aria-labelledby="step2-heading"
              className="rounded-[4px] border border-sand bg-linen/50 p-5 sm:p-6 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
                <div>
                  <h2
                    id="step2-heading"
                    className="font-serif text-2xl font-medium text-charcoal"
                  >
                    2. Lead Traveller & Pickup Information
                  </h2>
                  <p className="mt-1 text-xs text-slate">
                    Used to prepare your demo booking voucher and hotel pickup
                    coordination. No real personal data is transmitted externally.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="autofill-demo-guest"
                  onClick={handleAutofillDemoCustomer}
                  className="min-h-[44px] sm:min-h-[36px]"
                >
                  Autofill demo guest
                </Button>
              </div>

              <form
                ref={customerFormRef}
                onSubmit={handleCustomerSubmit}
                onChange={handlePersistCustomerDraft}
                noValidate
                className="space-y-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="firstName"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal mb-1.5"
                    >
                      First Name *
                    </label>
                    <input
                      id="firstName"
                      data-testid="input-first-name"
                      type="text"
                      inputMode="text"
                      autoComplete="given-name"
                      enterKeyHint="next"
                      aria-invalid={Boolean(customerErrors.firstName)}
                      aria-describedby={
                        customerErrors.firstName ? "firstName-error" : undefined
                      }
                      {...register("firstName")}
                      className={cn(
                        "w-full min-h-[44px] rounded-[3px] border bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal",
                        customerErrors.firstName
                          ? "border-terracotta"
                          : "border-sand",
                      )}
                    />
                    {customerErrors.firstName && (
                      <p
                        id="firstName-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-terracotta-hover"
                      >
                        {customerErrors.firstName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="lastName"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal mb-1.5"
                    >
                      Last Name *
                    </label>
                    <input
                      id="lastName"
                      data-testid="input-last-name"
                      type="text"
                      inputMode="text"
                      autoComplete="family-name"
                      enterKeyHint="next"
                      aria-invalid={Boolean(customerErrors.lastName)}
                      aria-describedby={
                        customerErrors.lastName ? "lastName-error" : undefined
                      }
                      {...register("lastName")}
                      className={cn(
                        "w-full min-h-[44px] rounded-[3px] border bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal",
                        customerErrors.lastName
                          ? "border-terracotta"
                          : "border-sand",
                      )}
                    />
                    {customerErrors.lastName && (
                      <p
                        id="lastName-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-terracotta-hover"
                      >
                        {customerErrors.lastName.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="email"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal mb-1.5"
                    >
                      Email Address *
                    </label>
                    <input
                      id="email"
                      data-testid="input-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      enterKeyHint="next"
                      placeholder="traveller@example.test"
                      aria-invalid={Boolean(customerErrors.email)}
                      aria-describedby={
                        customerErrors.email ? "email-error" : undefined
                      }
                      {...register("email")}
                      className={cn(
                        "w-full min-h-[44px] rounded-[3px] border bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal",
                        customerErrors.email ? "border-terracotta" : "border-sand",
                      )}
                    />
                    {customerErrors.email && (
                      <p
                        id="email-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-terracotta-hover"
                      >
                        {customerErrors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal mb-1.5"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="phone"
                      data-testid="input-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      placeholder="+44 7700 900112"
                      aria-invalid={Boolean(customerErrors.phone)}
                      aria-describedby={
                        customerErrors.phone ? "phone-error" : undefined
                      }
                      {...register("phone")}
                      className={cn(
                        "w-full min-h-[44px] rounded-[3px] border bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal",
                        customerErrors.phone ? "border-terracotta" : "border-sand",
                      )}
                    />
                    {customerErrors.phone && (
                      <p
                        id="phone-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-terracotta-hover"
                      >
                        {customerErrors.phone.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="whatsapp"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal mb-1.5"
                    >
                      WhatsApp Number (Optional)
                    </label>
                    <input
                      id="whatsapp"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      placeholder="Optional (demo only — no WhatsApp messages sent)"
                      {...register("whatsapp")}
                      className="w-full min-h-[44px] rounded-[3px] border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="nationality"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal mb-1.5"
                    >
                      Country / Nationality *
                    </label>
                    <input
                      id="nationality"
                      data-testid="input-nationality"
                      type="text"
                      inputMode="text"
                      autoComplete="country-name"
                      enterKeyHint="next"
                      placeholder="e.g. United Kingdom, Poland, France"
                      aria-invalid={Boolean(customerErrors.nationality)}
                      aria-describedby={
                        customerErrors.nationality
                          ? "nationality-error"
                          : undefined
                      }
                      {...register("nationality")}
                      className={cn(
                        "w-full min-h-[44px] rounded-[3px] border bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal",
                        customerErrors.nationality
                          ? "border-terracotta"
                          : "border-sand",
                      )}
                    />
                    {customerErrors.nationality && (
                      <p
                        id="nationality-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-terracotta-hover"
                      >
                        {customerErrors.nationality.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pickupHotel"
                    className="block font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal mb-1.5"
                  >
                    Hotel Name or Pickup Address ({hubMeta?.name ?? departureOption.cityName}) *
                  </label>
                  <input
                    id="pickupHotel"
                    data-testid="input-pickup-hotel"
                    type="text"
                    inputMode="text"
                    autoComplete="street-address"
                    enterKeyHint="next"
                    placeholder="e.g. Iberostar Selection Kuriat Palace, Skanes"
                    aria-invalid={Boolean(customerErrors.pickupHotel)}
                    aria-describedby={
                      [
                        selectedPickupLocation ? "pickupHotel-hint" : null,
                        customerErrors.pickupHotel ? "pickupHotel-error" : null,
                      ]
                        .filter(Boolean)
                        .join(" ") || undefined
                    }
                    {...register("pickupHotel")}
                    className={cn(
                      "w-full min-h-[44px] rounded-[3px] border bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal",
                      customerErrors.pickupHotel
                        ? "border-terracotta"
                        : "border-sand",
                    )}
                  />
                  {selectedPickupLocation && (
                    <p
                      id="pickupHotel-hint"
                      className="mt-1 text-xs text-slate"
                    >
                      Selected zone: {selectedPickupLocation.name} (
                      <span className="font-mono">
                        {selectedPickupLocation.pickupWindow}
                      </span>
                      )
                    </p>
                  )}
                  {customerErrors.pickupHotel && (
                    <p
                      id="pickupHotel-error"
                      role="alert"
                      className="mt-1 text-xs font-medium text-terracotta-hover"
                    >
                      {customerErrors.pickupHotel.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="leadTravellerNotes"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal mb-1.5"
                    >
                      Lead Traveller Notes (Dietary / Mobility)
                    </label>
                    <textarea
                      id="leadTravellerNotes"
                      rows={3}
                      enterKeyHint="next"
                      placeholder="Optional dietary, child seat, or accessibility notes"
                      aria-invalid={Boolean(customerErrors.leadTravellerNotes)}
                      aria-describedby={
                        customerErrors.leadTravellerNotes
                          ? "leadTravellerNotes-error"
                          : undefined
                      }
                      {...register("leadTravellerNotes")}
                      className="w-full rounded-[3px] border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal"
                    />
                    {customerErrors.leadTravellerNotes && (
                      <p
                        id="leadTravellerNotes-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-terracotta-hover"
                      >
                        {customerErrors.leadTravellerNotes.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="specialRequests"
                      className="block font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal mb-1.5"
                    >
                      Special Requests
                    </label>
                    <textarea
                      id="specialRequests"
                      rows={3}
                      enterKeyHint="done"
                      placeholder="Language preference, hotel reception note, etc."
                      aria-invalid={Boolean(customerErrors.specialRequests)}
                      aria-describedby={
                        customerErrors.specialRequests
                          ? "specialRequests-error"
                          : undefined
                      }
                      {...register("specialRequests")}
                      className="w-full rounded-[3px] border border-sand bg-ivory px-3 py-2.5 text-base sm:text-sm text-charcoal"
                    />
                    {customerErrors.specialRequests && (
                      <p
                        id="specialRequests-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-terracotta-hover"
                      >
                        {customerErrors.specialRequests.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 border-t border-sand pt-4">
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => {
                      setStep(1);
                      scrollPageToTop();
                    }}
                    className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    Back to Booking Review
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    data-testid="checkout-continue-step3"
                    className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                  >
                    Continue to Review & Terms
                    <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  </Button>
                </div>
              </form>
            </section>
          )}

          {step === 3 && (
            <section
              data-testid="checkout-step-3"
              aria-labelledby="step3-heading"
              className="space-y-6"
            >
              <div className="rounded-[4px] border border-sand bg-linen/50 p-5 sm:p-6 space-y-6">
                <div className="border-b border-sand pb-4">
                  <h2
                    id="step3-heading"
                    className="font-serif text-2xl font-medium text-charcoal"
                  >
                    3. Final Review, Payment Option & Conditions
                  </h2>
                  <p className="mt-1 text-xs text-slate">
                    Verify your reservation details and choose how you would like
                    to proceed in this demonstration environment.
                  </p>
                </div>

                {/* Reservation & Customer Summary */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-[3px] border border-sand bg-ivory p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-mediterranean">
                        Excursion Summary
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setStep(1);
                          scrollPageToTop();
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-end text-xs font-semibold text-terracotta hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="font-serif text-lg font-medium text-charcoal">
                      {tour.title}
                    </p>
                    <dl className="space-y-1 text-xs text-slate">
                      <div className="flex justify-between gap-2">
                        <dt>Date</dt>
                        <dd className="font-mono text-charcoal">
                          {formatDisplayDate(checkoutDraft.date)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Departure City</dt>
                        <dd className="text-charcoal text-right">
                          {hubMeta?.name ?? departureOption.cityName}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Schedule</dt>
                        <dd className="font-mono text-charcoal text-right">
                          {departureOption.schedule.departureTime} –{" "}
                          {departureOption.schedule.returnTime} (
                          {formatDuration(
                            departureOption.schedule.durationHours,
                            departureOption.schedule.durationDays,
                          )}
                          )
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Format</dt>
                        <dd className="text-charcoal">{variant.title}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Travellers</dt>
                        <dd className="text-charcoal">
                          {checkoutDraft.adults} Adult
                          {checkoutDraft.adults > 1 ? "s" : ""}
                          {checkoutDraft.children > 0
                            ? `, ${checkoutDraft.children} Child${
                                checkoutDraft.children > 1 ? "ren" : ""
                              }`
                            : ""}
                          {checkoutDraft.infants > 0
                            ? `, ${checkoutDraft.infants} Infant${
                                checkoutDraft.infants > 1 ? "s" : ""
                              }`
                            : ""}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-[3px] border border-sand bg-ivory p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-mediterranean">
                        Lead Traveller & Pickup
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setStep(2);
                          scrollPageToTop();
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-end text-xs font-semibold text-terracotta hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    {savedCustomer ? (
                      <dl className="space-y-1 text-xs text-slate">
                        <div className="flex justify-between gap-2">
                          <dt>Guest</dt>
                          <dd className="font-medium text-charcoal">
                            {savedCustomer.firstName} {savedCustomer.lastName}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>Email</dt>
                          <dd className="text-charcoal break-all text-right">
                            {savedCustomer.email}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>Phone</dt>
                          <dd className="font-mono text-charcoal">
                            {savedCustomer.phone}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>Country</dt>
                          <dd className="text-charcoal">
                            {savedCustomer.nationality}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>Pickup</dt>
                          <dd className="text-charcoal text-right">
                            {savedCustomer.pickupHotel}
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <p className="text-xs text-slate">
                        Please complete lead traveller details in Step 2.
                      </p>
                    )}
                  </div>
                </div>

                {/* Payment Mode Selector */}
                <div className="space-y-3">
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                    Payment & Confirmation Mode
                  </span>

                  {pricing.isOnRequest ? (
                    <div
                      data-testid="on-request-routing-notice"
                      className="rounded-[3px] border border-mediterranean/40 bg-mediterranean/10 p-4 text-xs text-charcoal space-y-1.5"
                    >
                      <p className="font-semibold text-mediterranean">
                        Quote Request Preview (No Payment Charged)
                      </p>
                      <p className="leading-relaxed">
                        Because this option is priced on request, submitting
                        will save a demo quote request in this browser with
                        reference <span className="font-mono">TNY-2026-...</span>{" "}
                        — no payment is charged and no booking or email is sent
                        to the operator.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {/* Full Payment */}
                      <label
                        className={cn(
                          "flex min-h-[56px] flex-col justify-between rounded-[3px] border p-3.5 cursor-pointer transition-colors",
                          checkoutDraft.paymentMode === "full"
                            ? "border-terracotta bg-ivory"
                            : "border-sand bg-ivory/60 hover:bg-ivory",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-charcoal">
                              Full Payment (100%)
                            </p>
                            <p className="mt-0.5 text-xs text-slate">
                              Preview full amount (no real charge)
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
                        <p className="mt-3 font-mono text-sm font-semibold text-charcoal">
                          {formatPrice(pricing.total, pricing.currency)} due now
                        </p>
                      </label>

                      {/* 30% Deposit */}
                      {depositEligible && (
                        <label
                          className={cn(
                            "flex min-h-[56px] flex-col justify-between rounded-[3px] border p-3.5 cursor-pointer transition-colors",
                            checkoutDraft.paymentMode === "deposit"
                              ? "border-terracotta bg-ivory"
                              : "border-sand bg-ivory/60 hover:bg-ivory",
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-charcoal">
                                Deposit ({variant.priceRule.depositPercentage}%)
                              </p>
                              <p className="mt-0.5 text-xs text-slate">
                                Preview deposit split (no real charge)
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
                          <p className="mt-3 font-mono text-sm font-semibold text-charcoal">
                            {formatPrice(
                              pricing.total !== null
                                ? Math.round(
                                    pricing.total *
                                      (variant.priceRule.depositPercentage /
                                        100) *
                                      100,
                                  ) / 100
                                : null,
                              pricing.currency,
                            )}{" "}
                            due now
                          </p>
                        </label>
                      )}

                      {/* Pay Later */}
                      <label
                        className={cn(
                          "flex min-h-[56px] flex-col justify-between rounded-[3px] border p-3.5 cursor-pointer transition-colors",
                          checkoutDraft.paymentMode === "pay-later"
                            ? "border-terracotta bg-ivory"
                            : "border-sand bg-ivory/60 hover:bg-ivory",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-charcoal">
                              Pay Later / Request
                            </p>
                            <p className="mt-0.5 text-xs text-slate">
                              Preview pay-later flow (no seat reserved)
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
                        <p className="mt-3 font-mono text-sm font-semibold text-charcoal">
                          {formatPrice(0, pricing.currency)} due now
                        </p>
                      </label>
                    </div>
                  )}
                </div>

                {/* Cancellation & Operational Conditions */}
                <div className="rounded-[3px] border border-sand bg-ivory p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="h-4 w-4 text-olive shrink-0"
                      strokeWidth={1.75}
                    />
                    <h3 className="text-sm font-semibold text-charcoal">
                      Cancellation & Pickup Conditions (Illustrative)
                    </h3>
                  </div>
                  <p className="text-xs text-slate leading-relaxed">
                    {tour.cancellationPolicy}
                  </p>
                  <p className="text-xs text-slate leading-relaxed">
                    Illustrative pickup window:{" "}
                    <span className="font-mono text-charcoal">
                      {selectedPickupLocation?.pickupWindow ??
                        departureOption.schedule.departureTime}
                    </span>
                    . Final pickup time and cancellation terms are confirmed by
                    the local operator.
                  </p>
                  <p className="text-[11px] text-slate border-t border-sand/70 pt-2">
                    {brandConfig.demoDisclaimer}
                  </p>
                </div>

                {/* Mandatory Terms Consent */}
                <div className="space-y-2">
                  <label className="flex min-h-[48px] items-start gap-3 rounded-[3px] border border-sand bg-ivory p-3.5 cursor-pointer">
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
                    <span className="text-xs sm:text-xs text-charcoal leading-relaxed">
                      I acknowledge the illustrative cancellation conditions and{" "}
                      <Link
                        href="/terms"
                        className="font-semibold text-mediterranean underline underline-offset-2 hover:text-terracotta"
                      >
                        Booking Terms & Conditions
                      </Link>
                      , and understand that this demo reservation is saved only
                      in this browser — no payment will be charged and no
                      booking or email will be sent to the operator.
                    </span>
                  </label>
                  {termsError && (
                    <p
                      id="terms-consent-error-msg"
                      role="alert"
                      data-testid="terms-consent-error"
                      className="text-xs font-medium text-terracotta-hover"
                    >
                      {termsError}
                    </p>
                  )}
                  {submitError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-terracotta-hover"
                    >
                      {submitError}
                    </p>
                  )}
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 border-t border-sand pt-4">
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => {
                      setStep(2);
                      scrollPageToTop();
                    }}
                    className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    Back to Customer Info
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={isSubmitting}
                    data-testid="checkout-proceed-payment"
                    onClick={handleStep3Proceed}
                    className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                  >
                    {pricing.isOnRequest
                      ? isSubmitting
                        ? "Saving Demo Quote Request..."
                        : "Submit Demo Quote Request"
                      : "Proceed to Simulated Payment"}
                    <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  </Button>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Sticky Itemized Price Breakdown (Desktop lg+) */}
        <aside className="hidden lg:block lg:col-span-4">
          <div className="lg:sticky lg:top-24 rounded-[4px] border border-sand bg-linen p-5 sm:p-6 space-y-5">
            <div className="border-b border-sand pb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-mediterranean">
                Itemized Price Breakdown
              </p>
              <h2 className="mt-1 font-serif text-xl font-medium text-charcoal">
                {tour.title}
              </h2>
            </div>
            {renderPriceBreakdown(true)}
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div
        data-testid="mobile-checkout-bar"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-ivory/95 backdrop-blur-sm px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden shadow-[0_-4px_16px_rgba(36,39,35,0.06)]"
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-slate truncate">
              {pricing.isOnRequest
                ? "Quote Request"
                : step === 3
                  ? "Due now"
                  : "Estimated total"}
            </p>
            <p className="font-serif text-lg font-semibold text-charcoal leading-tight truncate">
              {step === 3 ? dueNowDisplayLabel : totalDisplayLabel}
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
              Continue
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Button>
          )}
          {step === 2 && (
            <Button
              variant="primary"
              size="md"
              data-testid="mobile-checkout-continue"
              onClick={() => customerFormRef.current?.requestSubmit()}
              className="min-h-[44px] shrink-0"
            >
              Review & Terms
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Button>
          )}
          {step === 3 && (
            <Button
              variant="primary"
              size="md"
              data-testid="mobile-checkout-continue"
              disabled={isSubmitting}
              onClick={handleStep3Proceed}
              className="min-h-[44px] shrink-0"
            >
              {pricing.isOnRequest
                ? isSubmitting
                  ? "Submitting..."
                  : "Submit Request"
                : "Continue to Pay"}
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

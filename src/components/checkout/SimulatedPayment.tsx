"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Lock,
  RefreshCw,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { formatGuideLanguages } from "@/components/about/GuideCard";
import {
  clearCheckoutCustomer,
  getSavedCheckoutCustomer,
  getSavedCheckoutTravellers,
  resolvePickupLocationsForOption,
  resolveTourAndSelection,
  saveCheckoutCustomer,
  saveCheckoutProgress,
  type CheckoutCustomerInfo,
} from "@/components/checkout/checkoutSession";
import { CheckoutStepper } from "@/components/checkout/CheckoutStepper";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { brandConfig } from "@/config/brand";
import { getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getCheckoutCopy } from "@/lib/i18n/checkoutCopy";
import {
  formatDateLocalized,
  formatDurationLocalized,
  formatPartySummary,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { calculateBookingPrice } from "@/lib/pricing";
import { bookingService } from "@/lib/services/bookingService";
import { getExperienceTierLabel } from "@/lib/terminology";
import { cn } from "@/lib/utils";
import type {
  DepartureCity,
  PaymentMode,
  PickupLocation,
  Tour,
} from "@/types/domain";

export interface SimulatedPaymentProps {
  tours: Tour[];
  departureCities: DepartureCity[];
  pickupLocations: PickupLocation[];
}

export function SimulatedPayment({
  tours,
  departureCities,
  pickupLocations,
}: SimulatedPaymentProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const mp = messages.checkout.paymentPage;
  const mc = messages.checkout;
  const copy = getCheckoutCopy(locale).payment;
  const router = useRouter();
  const { checkoutDraft, setCheckoutDraft, isHydrated } =
    useTravelPreferences();

  const [customerOverride, setCustomerOverride] =
    useState<CheckoutCustomerInfo | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<"ready" | "declined">(
    "ready",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const declinedBannerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const customer = useMemo(() => {
    if (customerOverride) return customerOverride;
    if (!isHydrated) return null;
    return getSavedCheckoutCustomer();
  }, [customerOverride, isHydrated]);

  const resolved = useMemo(() => {
    if (!checkoutDraft) return null;
    return resolveTourAndSelection(
      tours,
      checkoutDraft.tourSlug,
      checkoutDraft.departureCitySlug,
      checkoutDraft.variantId,
    );
  }, [tours, checkoutDraft]);

  const selectedExtras = useMemo(() => {
    if (!resolved || !checkoutDraft) return [];
    return resolved.tour.optionalExtras.filter((extra) =>
      checkoutDraft.selectedExtraIds.includes(extra.id),
    );
  }, [resolved, checkoutDraft]);

  const effectiveMode: PaymentMode = useMemo(() => {
    if (!resolved || !checkoutDraft) return "deposit";
    if (resolved.variant.priceRule.basis === "on-request") {
      return "pay-later";
    }
    return checkoutDraft.paymentMode;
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
      paymentMode: effectiveMode,
      promoCode: checkoutDraft.promoCode,
      tourDurationHours: resolved.departureOption.schedule.durationHours,
      tourDurationDays: resolved.departureOption.schedule.durationDays,
      locale,
    });
  }, [resolved, checkoutDraft, selectedExtras, effectiveMode, locale]);

  const pickupLocation = useMemo(() => {
    if (!resolved || !checkoutDraft) return undefined;
    const list = resolvePickupLocationsForOption(
      pickupLocations,
      resolved.departureOption.citySlug,
      resolved.departureOption.pickupLocationIds,
    );
    return (
      list.find((loc) => loc.id === checkoutDraft.pickupLocationId) ?? list[0]
    );
  }, [pickupLocations, resolved, checkoutDraft]);

  const handleModeChange = (mode: PaymentMode) => {
    if (!checkoutDraft) return;
    setPaymentStatus("ready");
    setErrorMessage(null);
    setCheckoutDraft({
      ...checkoutDraft,
      paymentMode: mode,
      locale,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleLoadFallbackGuest = () => {
    const fallbackGuest: CheckoutCustomerInfo = isPl
      ? {
          firstName: "Marek",
          lastName: "Kowalski",
          email: "marek.kowalski@example.test",
          phone: "+48 500 120 340",
          whatsapp: "+48 500 120 340",
          nationality: "Polska",
          pickupHotel:
            checkoutDraft?.hotelName?.trim() ||
            checkoutDraft?.pickupHotel.trim() ||
            "Iberostar Selection Kuriat Palace, Skanes",
          leadTravellerNotes: "",
          specialRequests: checkoutDraft?.specialRequests ?? "",
        }
      : {
          firstName: "Claire",
          lastName: "Bennett",
          email: "claire.bennett@example.test",
          phone: "+44 7700 900112",
          whatsapp: "+44 7700 900112",
          nationality: "United Kingdom",
          pickupHotel:
            checkoutDraft?.hotelName?.trim() ||
            checkoutDraft?.pickupHotel.trim() ||
            "Iberostar Selection Kuriat Palace, Skanes",
          leadTravellerNotes: "",
          specialRequests: checkoutDraft?.specialRequests ?? "",
        };
    saveCheckoutCustomer(fallbackGuest);
    setCustomerOverride(fallbackGuest);
  };

  const handleCompleteBooking = (overrideMode?: PaymentMode) => {
    if (!resolved || !checkoutDraft || !customer || !pricing) return;
    setErrorMessage(null);
    setIsProcessing(true);

    const modeToUse = pricing.isOnRequest
      ? "pay-later"
      : (overrideMode ?? effectiveMode);

    const storedTravellers =
      checkoutDraft.travellers && checkoutDraft.travellers.length > 0
        ? checkoutDraft.travellers
        : getSavedCheckoutTravellers();

    const travellersPayload =
      storedTravellers.length > 0
        ? storedTravellers
        : [
            {
              firstName: customer.firstName,
              lastName: customer.lastName,
              type: "adult" as const,
            },
          ];

    try {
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
          checkoutDraft.pickupLocationId ?? pickupLocation?.id,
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
        travellers: travellersPayload,
        promoCode: checkoutDraft.promoCode,
        paymentMode: modeToUse,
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
      setErrorMessage(
        err instanceof Error
          ? err.message
          : isPl
            ? "Nie udało się zapisać rezerwacji podglądowej."
            : "Unable to complete simulated booking.",
      );
      setIsProcessing(false);
    }
  };

  const handleSimulateDecline = () => {
    setErrorMessage(null);
    setPaymentStatus("declined");
    window.requestAnimationFrame(() => {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      declinedBannerRef.current?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "center",
      });
    });
  };

  const handleRetryPayment = () => {
    setErrorMessage(null);
    setPaymentStatus("ready");
  };

  const handleSwitchToPayLater = () => {
    handleModeChange("pay-later");
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-12 w-full rounded-xl border border-sand bg-linen/60 animate-pulse" />
        <div className="mt-8 h-80 rounded-xl border border-sand bg-linen/50 animate-pulse" />
      </div>
    );
  }

  if (!checkoutDraft || !resolved || !pricing) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title={mc.noDraftTitle}
          description={mc.noDraftBody}
          actionLabel={mp.backToCheckoutBtn}
          actionHref={`/${locale}/checkout`}
          secondaryAction={
            <LocaleLink
              href="/tours"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              {mc.browseToursBtn}
            </LocaleLink>
          }
        />
      </div>
    );
  }

  const { tour, departureOption, variant } = resolved;
  const hubMeta =
    getDepartureHubMeta(departureOption.citySlug, locale) ??
    departureCities.find((c) => c.slug === departureOption.citySlug);
  const depositEligible =
    !pricing.isOnRequest &&
    variant.priceRule.depositPercentage > 0 &&
    variant.priceRule.depositPercentage < 100;

  const subtotalBeforeDiscount =
    pricing.baseTotal !== null ? pricing.baseTotal + pricing.extrasTotal : null;
  const totalDisplayLabel = pricing.isOnRequest
    ? messages.terminology.priceOnRequest
    : formatPriceEur(pricing.total, locale);
  const dueNowDisplayLabel = pricing.isOnRequest
    ? messages.terminology.priceOnRequest
    : formatPriceEur(pricing.deposit.amountDueNow, locale);
  const experienceTierLabel = getExperienceTierLabel(variant.tourType, locale);
  const childRateUnconfirmed =
    pricing.chargeableChildren > 0 &&
    !pricing.isOnRequest &&
    (variant.priceRule.childPrice === null ||
      variant.priceRule.childPrice === undefined);
  const guidingLanguageLabel = checkoutDraft.guidingLanguage
    ? formatGuideLanguages([checkoutDraft.guidingLanguage], locale)
    : null;

  const renderSummaryBody = (withTestIds: boolean) => (
    <>
      <dl className="space-y-2 text-xs text-slate">
        <div className="flex justify-between gap-2">
          <dt>{messages.booking.voucher.departureCity}</dt>
          <dd className="font-medium text-ink text-right">
            {hubMeta?.name ?? departureOption.cityName}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>{messages.booking.voucher.travelDate}</dt>
          <dd className="tabular-nums text-ink text-right">
            {formatDateLocalized(checkoutDraft.date, locale)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>{messages.booking.voucher.departureReturn}</dt>
          <dd className="tabular-nums text-ink text-right">
            {departureOption.schedule.departureTime} –{" "}
            {departureOption.schedule.returnTime}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>{messages.tourDetail.duration}</dt>
          <dd className="tabular-nums text-ink text-right">
            {formatDurationLocalized(
              departureOption.schedule.durationHours,
              departureOption.schedule.durationDays,
              locale,
            )}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>{messages.tourDetail.groupType}</dt>
          <dd className="text-ink text-right min-w-0 break-words">
            {experienceTierLabel} · {variant.title}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>{messages.booking.voucher.participants}</dt>
          <dd className="text-ink text-right">
            {formatPartySummary(
              pricing.adults,
              pricing.children,
              pricing.infants,
              locale,
            )}
          </dd>
        </div>
        {guidingLanguageLabel && (
          <div
            data-testid={withTestIds ? "payment-guiding-language" : undefined}
            className="flex justify-between gap-2"
          >
            <dt>{copy.guidingLanguageLabel}</dt>
            <dd className="font-medium text-ink text-right">
              {guidingLanguageLabel}
            </dd>
          </div>
        )}
        {customer && (
          <div className="flex justify-between gap-2 border-t border-sand/70 pt-2">
            <dt>{messages.booking.voucher.leadGuest}</dt>
            <dd className="font-medium text-ink text-right">
              {customer.firstName} {customer.lastName}
            </dd>
          </div>
        )}
        {customer && (
          <div className="flex justify-between gap-2">
            <dt>{messages.booking.voucher.hotelAddress}</dt>
            <dd className="text-ink text-right min-w-0 break-words">
              {customer.pickupHotel}
            </dd>
          </div>
        )}
      </dl>

      <div className="border-t border-sand pt-3 space-y-2 text-sm">
        {!pricing.isOnRequest && pricing.adultUnitPrice !== null && (
          <div className="space-y-1.5 border-b border-sand/70 pb-2.5 text-xs">
            <div
              data-testid={withTestIds ? "payment-adults-subtotal" : undefined}
              className="flex justify-between gap-2 text-slate"
            >
              <span>
                {copy.adultsSubtotal} ({pricing.adults} ×{" "}
                {formatPriceEur(pricing.adultUnitPrice, locale)})
              </span>
              <span className="tabular-nums font-medium text-ink shrink-0">
                {formatPriceEur(pricing.adultSubtotal, locale)}
              </span>
            </div>
            {pricing.chargeableChildren > 0 && pricing.childUnitPrice !== null && (
              <div
                data-testid={
                  withTestIds ? "payment-children-subtotal" : undefined
                }
                className="flex justify-between gap-2 text-slate"
              >
                <span>
                  {copy.childrenSubtotal} ({pricing.chargeableChildren} ×{" "}
                  {formatPriceEur(pricing.childUnitPrice, locale)})
                </span>
                <span className="tabular-nums font-medium text-ink shrink-0">
                  {formatPriceEur(pricing.childSubtotal, locale)}
                </span>
              </div>
            )}
            {pricing.extrasTotal > 0 && (
              <div className="flex justify-between gap-2 text-slate">
                <span>{copy.extrasLabel}</span>
                <span className="tabular-nums font-medium text-ink shrink-0">
                  {formatPriceEur(pricing.extrasTotal, locale)}
                </span>
              </div>
            )}
            {childRateUnconfirmed && (
              <p
                data-testid={
                  withTestIds ? "payment-child-rate-note" : undefined
                }
                className="rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-[12px] leading-relaxed text-slate"
              >
                {copy.childRateToBeConfirmed}
              </p>
            )}
          </div>
        )}
        {!pricing.isOnRequest && pricing.discount && (
          <>
            <div className="flex justify-between gap-2 text-xs text-slate">
              <span>{isPl ? "Suma częściowa" : "Subtotal"}</span>
              <span className="tabular-nums text-ink shrink-0">
                {formatPriceEur(subtotalBeforeDiscount, locale)}
              </span>
            </div>
            <div
              data-testid={withTestIds ? "payment-discount-row" : undefined}
              className="flex justify-between gap-2 text-xs font-semibold text-olive"
            >
              <span className="inline-flex items-center gap-1">
                <Tag className="h-3.5 w-3.5 shrink-0" />
                {mc.promo.discountLabel} ({pricing.discount.code})
              </span>
              <span className="tabular-nums shrink-0">
                −{formatPriceEur(pricing.discount.amount, locale)}
              </span>
            </div>
          </>
        )}
        <div className="flex justify-between gap-2">
          <span className="text-slate">
            {messages.booking.voucher.totalValue}
          </span>
          <span className="tabular-nums font-semibold text-ink shrink-0">
            {totalDisplayLabel}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate">
            {messages.booking.voucher.simulatedAmount}
          </span>
          <span
            data-testid={withTestIds ? "payment-due-now" : undefined}
            className="tabular-nums text-lg font-semibold text-accent shrink-0"
          >
            {dueNowDisplayLabel}
          </span>
        </div>
        <div className="flex justify-between gap-2 text-xs text-slate">
          <span>{messages.booking.voucher.remainingBalance}</span>
          <span className="tabular-nums text-ink shrink-0">
            {formatPriceEur(pricing.deposit.amountRemaining, locale)}
          </span>
        </div>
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
              href="/checkout"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-petrol hover:text-accent transition-colors"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {mp.backToCheckoutBtn}
            </LocaleLink>
            <Badge tone="linen">{copy.stepBadge}</Badge>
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
            currentStep={6}
            maxReachableStep={5}
            onStepSelect={(target) => {
              if (checkoutDraft) {
                saveCheckoutProgress({
                  step: target,
                  maxReachableStep: 5,
                  tourSlug: checkoutDraft.tourSlug,
                });
              }
              router.push(`/${locale}/checkout`);
            }}
          />
        </div>
      </div>

      <div className="has-mobile-bar page-shell pt-6 pb-28 sm:pt-8 lg:pb-14">
        {/* Demo Payment Simulation Notice */}
        <div
          role="region"
          aria-label={mp.title}
          data-testid="demo-payment-notice"
          className="rounded-xl border border-petrol/30 bg-petrol/8 p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="h-5 w-5 text-petrol shrink-0 mt-0.5"
              strokeWidth={1.75}
            />
            <div className="space-y-0.5 min-w-0">
              <p className="tabular-nums text-[13px] font-semibold text-petrol">
                {isPl
                  ? "Wyłącznie symulacja podglądowa · Brak opłat"
                  : "Demo Simulation Only · No Real Charges"}
              </p>
              <p className="text-xs sm:text-sm text-ink leading-relaxed">
                {mp.demoNotice}
              </p>
            </div>
          </div>
        </div>

        {/* Collapsible Reservation Summary (Mobile & Tablet < lg) */}
        <div className="mt-4 lg:hidden rounded-xl border border-sand bg-linen">
          <button
            type="button"
            data-testid="mobile-payment-summary-toggle"
            aria-expanded={mobileSummaryOpen}
            aria-controls="mobile-payment-summary-panel"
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
                {dueNowDisplayLabel} {isPl ? "teraz" : "due now"}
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
              id="mobile-payment-summary-panel"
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
              {renderSummaryBody(false)}
            </div>
          )}
        </div>

        {/* Missing Customer Info Warning */}
        {!customer && (
          <div className="mt-5 rounded-xl border border-terracotta/50 bg-terracotta/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-ink">
                {isPl
                  ? "Brak zapisanych danych uczestnika w tej sesji"
                  : "Lead traveller details not found in current session"}
              </p>
              <p className="text-xs text-slate">
                {isPl
                  ? "Wróć do formularza rezerwacji lub użyj przykładowych danych gościa, aby przetestować symulację."
                  : "Return to Checkout to enter guest details, or populate a demo guest record for quick simulation."}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 shrink-0">
              <LocaleLink
                href="/checkout"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-[36px] w-full sm:w-auto",
                })}
              >
                {mp.backToCheckoutBtn}
              </LocaleLink>
              <Button
                variant="primary"
                size="sm"
                data-testid="load-demo-guest-payment"
                onClick={handleLoadFallbackGuest}
                className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto whitespace-normal text-center"
              >
                {isPl
                  ? "Użyj danych przykładowych"
                  : "Use Demo Guest & Continue"}
              </Button>
            </div>
          </div>
        )}

        <div className="mt-6 lg:mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Simulation Panel */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* Mode Selector */}
            {!pricing.isOnRequest && (
              <div className="rounded-xl border border-sand bg-linen/45 p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-xl text-ink">
                  {messages.booking.voucher.paymentMode}
                </h2>
                <div
                  role="radiogroup"
                  aria-label={messages.booking.voucher.paymentMode}
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={effectiveMode === "full"}
                    onClick={() => handleModeChange("full")}
                    className={cn(
                      "flex min-h-[60px] items-center justify-between gap-3 sm:flex-col sm:items-start sm:justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                      effectiveMode === "full"
                        ? "border-petrol bg-ivory ring-1 ring-petrol/20"
                        : "border-sand bg-ivory/65 hover:bg-ivory",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {messages.booking.paymentModes.full}
                      </p>
                      <p className="mt-0.5 tabular-nums text-xs text-accent font-semibold">
                        {formatPriceEur(pricing.total, locale)}{" "}
                        {isPl ? "teraz" : "now"}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        effectiveMode === "full"
                          ? "border-petrol bg-petrol text-ivory"
                          : "border-sand bg-ivory",
                      )}
                    >
                      {effectiveMode === "full" && (
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      )}
                    </span>
                  </button>

                  {depositEligible && (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={effectiveMode === "deposit"}
                      onClick={() => handleModeChange("deposit")}
                      className={cn(
                        "flex min-h-[60px] items-center justify-between gap-3 sm:flex-col sm:items-start sm:justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                        effectiveMode === "deposit"
                          ? "border-petrol bg-ivory ring-1 ring-petrol/20"
                          : "border-sand bg-ivory/65 hover:bg-ivory",
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">
                          {messages.booking.paymentModes.deposit} (
                          {variant.priceRule.depositPercentage}%)
                        </p>
                        <p className="mt-0.5 tabular-nums text-xs text-accent font-semibold">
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
                          {isPl ? "teraz" : "now"}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                          effectiveMode === "deposit"
                            ? "border-petrol bg-petrol text-ivory"
                            : "border-sand bg-ivory",
                        )}
                      >
                        {effectiveMode === "deposit" && (
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                        )}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="radio"
                    aria-checked={effectiveMode === "pay-later"}
                    onClick={() => handleModeChange("pay-later")}
                    className={cn(
                      "flex min-h-[60px] items-center justify-between gap-3 sm:flex-col sm:items-start sm:justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                      effectiveMode === "pay-later"
                        ? "border-petrol bg-ivory ring-1 ring-petrol/20"
                        : "border-sand bg-ivory/65 hover:bg-ivory",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {messages.booking.paymentModes.payLater}
                      </p>
                      <p className="mt-0.5 tabular-nums text-xs text-olive font-semibold">
                        {formatPriceEur(0, locale)} {isPl ? "teraz" : "due now"}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        effectiveMode === "pay-later"
                          ? "border-petrol bg-petrol text-ivory"
                          : "border-sand bg-ivory",
                      )}
                    >
                      {effectiveMode === "pay-later" && (
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      )}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Declined State */}
            {paymentStatus === "declined" && (
              <div
                ref={declinedBannerRef}
                role="alert"
                data-testid="payment-declined-banner"
                className="rounded-xl border border-terracotta bg-terracotta/10 p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="h-5 w-5 text-accent shrink-0 mt-0.5"
                    strokeWidth={1.75}
                  />
                  <div className="space-y-1.5 min-w-0">
                    <h2 className="font-display text-lg text-ink">
                      {isPl
                        ? "Symulacja odrzucenia płatności kartą"
                        : "Simulated Card Payment Declined"}
                    </h2>
                    <p className="text-sm text-ink/90 leading-relaxed">
                      {mp.failedNotice}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                  <Button
                    variant="primary"
                    size="md"
                    data-testid="retry-payment-btn"
                    onClick={handleRetryPayment}
                    className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                  >
                    <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {mp.retryBtn}
                  </Button>
                  <Button
                    variant="petrol"
                    size="md"
                    data-testid="switch-pay-later-btn"
                    onClick={handleSwitchToPayLater}
                    className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
                  >
                    {isPl
                      ? "Przełącz na płatność później"
                      : "Switch to Pay Later / Request Confirmation"}
                  </Button>
                </div>
              </div>
            )}

            {/* Card Display vs Pay Later Panel */}
            {effectiveMode !== "pay-later" && !pricing.isOnRequest ? (
              <div className="rounded-xl border border-sand bg-ivory p-5 sm:p-7 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-sand pb-4">
                  <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                    <CreditCard
                      className="h-5 w-5 text-petrol shrink-0 mt-0.5 sm:mt-0"
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-lg sm:text-xl text-ink">
                        {isPl
                          ? "Karta płatnicza (wizualizacja testowa)"
                          : "Credit / Debit Card (Demo Visual)"}
                      </h2>
                      <p className="text-xs text-slate">{mp.cardHint}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 tabular-nums text-[13px] text-olive shrink-0">
                    <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    {isPl
                      ? "Podgląd tylko do odczytu"
                      : "Read-Only Test Display"}
                  </span>
                </div>

                {/* Deep Petrol Editorial Test Card Visual */}
                <div
                  aria-label={mp.cardNumberLabel}
                  className="rounded-2xl border border-petrol-deep bg-gradient-to-br from-petrol to-petrol-deep p-5 sm:p-7 text-ivory space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="tabular-nums text-[13px] sm:text-[13px] text-aqua">
                      {brandConfig.name} ·{" "}
                      {isPl
                        ? "Karta testowa podglądu"
                        : "Sandbox Test Instrument"}
                    </span>
                    <Badge
                      tone="aqua"
                      className="bg-ivory/10 text-ivory border-aqua/40"
                    >
                      TEST VISA · 4242
                    </Badge>
                  </div>

                  <div className="tabular-nums text-lg sm:text-2xl sm: text-ivory whitespace-nowrap">
                    •••• &nbsp;•••• &nbsp;•••• &nbsp;4242
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 border-t border-aqua/20 pt-4 text-xs">
                    <div className="col-span-2 sm:col-span-1 min-w-0">
                      <span className="block tabular-nums text-[13px] text-aqua/80">
                        {mp.cardHolderLabel}
                      </span>
                      <span className="mt-0.5 block tabular-nums text-sm text-ivory truncate">
                        {customer
                          ? `${customer.firstName} ${customer.lastName}`.toUpperCase()
                          : isPl
                            ? "PODRÓŻNY TESTOWY"
                            : "DEMO TRAVELLER"}
                      </span>
                    </div>
                    <div>
                      <span className="block tabular-nums text-[13px] text-aqua/80">
                        {mp.expiryLabel}
                      </span>
                      <span className="mt-0.5 block tabular-nums text-sm text-ivory">
                        12/28
                      </span>
                    </div>
                    <div>
                      <span className="block tabular-nums text-[13px] text-aqua/80">
                        {mp.cvcLabel}
                      </span>
                      <span className="mt-0.5 block tabular-nums text-sm text-ivory">
                        123
                      </span>
                    </div>
                  </div>
                </div>

                {errorMessage && (
                  <p
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-terracotta/50 bg-terracotta/10 px-3.5 py-2.5 text-xs font-medium text-accent"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {errorMessage}
                  </p>
                )}

                {/* Explicit Simulation Actions */}
                <div className="space-y-3 border-t border-sand pt-5">
                  <p className="tabular-nums text-[13px] text-slate">
                    {isPl
                      ? "Wybierz wynik symulacji do przetestowania"
                      : "Choose a Demo Outcome to Test"}
                  </p>
                  <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                    <Button
                      variant="primary"
                      size="lg"
                      data-testid="simulate-payment-success"
                      disabled={!customer || isProcessing}
                      onClick={() => handleCompleteBooking()}
                      className="flex-1 min-h-[48px] w-full sm:w-auto whitespace-normal text-center"
                    >
                      <CheckCircle2
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                      />
                      {isProcessing
                        ? mp.processing
                        : `${mp.simulateSuccessBtn} (${formatPriceEur(
                            pricing.deposit.amountDueNow,
                            locale,
                          )})`}
                    </Button>

                    <Button
                      variant="outline"
                      size="lg"
                      data-testid="simulate-payment-decline"
                      disabled={!customer || isProcessing}
                      onClick={handleSimulateDecline}
                      className="min-h-[48px] w-full sm:w-auto whitespace-normal text-center"
                    >
                      {mp.simulateFailureBtn}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-sand bg-ivory p-5 sm:p-7 space-y-5">
                <div className="border-b border-sand pb-4">
                  <span className="tabular-nums text-[13px] text-petrol">
                    {messages.booking.paymentModes.payLater}
                  </span>
                  <h2 className="mt-1 font-display text-xl text-ink">
                    {isPl
                      ? "Rezerwacja z płatnością później (podgląd)"
                      : "Demo Pay-Later Reservation"}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate leading-relaxed">
                    {isPl
                      ? "Nie wymaga symulacji karty. Rezerwacja zostanie zapisana wyłącznie lokalnie w tej przeglądarce — bez płatności i bez wysyłki do organizatora."
                      : "No card simulation required. Your demo reservation will be saved locally in this browser — no payment is charged and no seat, email, or message is sent to the operator."}
                  </p>
                </div>

                {errorMessage && (
                  <p
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-terracotta/50 bg-terracotta/10 px-3.5 py-2.5 text-xs font-medium text-accent"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {errorMessage}
                  </p>
                )}

                <Button
                  variant="primary"
                  size="lg"
                  data-testid="confirm-pay-later-btn"
                  disabled={!customer || isProcessing}
                  onClick={() => handleCompleteBooking("pay-later")}
                  className="min-h-[48px] w-full sm:w-auto whitespace-normal text-center"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  {isProcessing
                    ? mp.processing
                    : isPl
                      ? "Zapisz rezerwację z płatnością później"
                      : "Save Demo Pay-Later Reservation"}
                </Button>
              </div>
            )}
          </div>

          {/* Right: Reservation & Payment Summary (Desktop lg+) */}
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
              <div className="p-5 sm:p-6 space-y-4">
                {renderSummaryBody(true)}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div
        data-testid="mobile-payment-bar"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-ivory/95 backdrop-blur-sm px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden shadow-[0_-4px_16px_rgba(32,37,33,0.06)]"
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="tabular-nums text-[13px] text-slate truncate">
              {effectiveMode === "pay-later" || pricing.isOnRequest
                ? messages.booking.paymentStatuses.payOnArrival
                : messages.booking.voucher.simulatedAmount}
            </p>
            <p className="font-display text-lg text-ink leading-tight truncate">
              {dueNowDisplayLabel}
            </p>
          </div>

          {effectiveMode !== "pay-later" && !pricing.isOnRequest ? (
            <Button
              variant="primary"
              size="md"
              data-testid="mobile-payment-submit"
              disabled={!customer || isProcessing}
              onClick={() => handleCompleteBooking()}
              className="min-h-[44px] shrink-0"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {isProcessing
                ? isPl
                  ? "Zapisywanie..."
                  : "Processing..."
                : isPl
                  ? "Potwierdź (podgląd)"
                  : "Pay (Demo)"}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              data-testid="mobile-payment-submit"
              disabled={!customer || isProcessing}
              onClick={() => handleCompleteBooking("pay-later")}
              className="min-h-[44px] shrink-0"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {isProcessing
                ? isPl
                  ? "Zapisywanie..."
                  : "Saving..."
                : isPl
                  ? "Zapisz rezerwację"
                  : "Save Demo Booking"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

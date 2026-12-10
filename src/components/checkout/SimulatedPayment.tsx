"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  clearCheckoutCustomer,
  getSavedCheckoutCustomer,
  resolvePickupLocationsForOption,
  resolveTourAndSelection,
  saveCheckoutCustomer,
  type CheckoutCustomerInfo,
} from "@/components/checkout/checkoutSession";
import { CheckoutStepper } from "@/components/checkout/CheckoutStepper";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandConfig } from "@/config/brand";
import { getDepartureHubMeta } from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatPrice } from "@/lib/currency";
import { calculateBookingPrice } from "@/lib/pricing";
import { bookingService } from "@/lib/services/bookingService";
import { cn, formatDisplayDate } from "@/lib/utils";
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
  const router = useRouter();
  const { checkoutDraft, setCheckoutDraft, isHydrated } =
    useTravelPreferences();

  const [customer, setCustomer] = useState<CheckoutCustomerInfo | null>(() =>
    getSavedCheckoutCustomer(),
  );
  const [paymentStatus, setPaymentStatus] = useState<"ready" | "declined">(
    "ready",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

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
    });
  }, [resolved, checkoutDraft, selectedExtras, effectiveMode]);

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
      updatedAt: new Date().toISOString(),
    });
  };

  const handleLoadFallbackGuest = () => {
    const fallbackGuest: CheckoutCustomerInfo = {
      firstName: "Claire",
      lastName: "Bennett",
      email: "claire.bennett@example.test",
      phone: "+44 7700 900112",
      whatsapp: "+44 7700 900112",
      nationality: "United Kingdom",
      pickupHotel:
        checkoutDraft?.pickupHotel.trim() ||
        "Iberostar Selection Kuriat Palace, Skanes",
      leadTravellerNotes: "",
      specialRequests: checkoutDraft?.specialRequests ?? "",
    };
    saveCheckoutCustomer(fallbackGuest);
    setCustomer(fallbackGuest);
  };

  const handleCompleteBooking = (overrideMode?: PaymentMode) => {
    if (!resolved || !checkoutDraft || !customer || !pricing) return;
    setErrorMessage(null);
    setIsProcessing(true);

    const modeToUse = pricing.isOnRequest
      ? "pay-later"
      : (overrideMode ?? effectiveMode);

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
          checkoutDraft.pickupLocationId ?? pickupLocation?.id,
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
        paymentMode: modeToUse,
        specialRequests: customer.specialRequests || undefined,
      });

      setCheckoutDraft(null);
      clearCheckoutCustomer();
      router.push(`/booking/confirmation/${booking.reference}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to complete simulated booking.",
      );
      setIsProcessing(false);
    }
  };

  const handleSimulateDecline = () => {
    setErrorMessage(null);
    setPaymentStatus("declined");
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
        <div className="h-12 w-full rounded-[4px] border border-sand bg-linen/60 animate-pulse" />
        <div className="mt-8 h-80 rounded-[4px] border border-sand bg-linen/50 animate-pulse" />
      </div>
    );
  }

  if (!checkoutDraft || !resolved || !pricing) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="No active reservation draft found"
          description="Start from an excursion page or load a sample excursion in Checkout before proceeding to simulated payment."
          actionLabel="Go to Checkout"
          actionHref="/checkout"
          secondaryAction={
            <Link
              href="/tours"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Browse Excursions
            </Link>
          }
        />
      </div>
    );
  }

  const { tour, departureOption, variant } = resolved;
  const hubMeta =
    getDepartureHubMeta(departureOption.citySlug) ??
    departureCities.find((c) => c.slug === departureOption.citySlug);
  const depositEligible =
    !pricing.isOnRequest &&
    variant.priceRule.depositPercentage > 0 &&
    variant.priceRule.depositPercentage < 100;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header & Stepper */}
      <div className="space-y-5 border-b border-sand pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/checkout"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Back to Checkout
            </Link>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
              Simulated Payment Gateway
            </h1>
          </div>
          <Badge tone="mediterranean">Step 4 · Sandbox Simulation</Badge>
        </div>

        <CheckoutStepper currentStep={4} maxReachableStep={3} />
      </div>

      {/* Prominent Demo Payment Simulation Notice */}
      <div
        role="region"
        aria-label="Demo Payment Simulation Notice"
        data-testid="demo-payment-notice"
        className="mt-6 rounded-[4px] border-2 border-mediterranean/45 bg-mediterranean/10 p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="h-5 w-5 text-mediterranean shrink-0 mt-0.5"
            strokeWidth={1.75}
          />
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-mediterranean">
              Demo Payment Simulation Notice
            </p>
            <p className="text-sm font-medium text-charcoal">
              No real credit card credentials are collected, stored, or
              transmitted, and no real charges are processed.
            </p>
            <p className="text-xs text-slate leading-relaxed">
              This screen demonstrates the full checkout settlement experience
              (100% full payment, 30% deposit, or Pay Later confirmation) using a
              safe read-only test card display and explicit simulation triggers.
            </p>
          </div>
        </div>
      </div>

      {/* Missing Customer Info Warning */}
      {!customer && (
        <div className="mt-6 rounded-[4px] border border-terracotta/50 bg-terracotta/10 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-charcoal">
              Lead traveller details not found in current session
            </p>
            <p className="text-xs text-slate">
              Complete Step 2 on the Checkout page, or populate a demo guest
              record for quick simulation.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/checkout"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Return to Checkout
            </Link>
            <Button
              variant="primary"
              size="sm"
              data-testid="load-demo-guest-payment"
              onClick={handleLoadFallbackGuest}
            >
              Use Demo Guest & Continue
            </Button>
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Simulation Panel */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {/* Mode Selector */}
          {!pricing.isOnRequest && (
            <div className="rounded-[4px] border border-sand bg-linen/50 p-5 sm:p-6 space-y-4">
              <h2 className="font-serif text-xl font-medium text-charcoal">
                Payment Option
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleModeChange("full")}
                  className={cn(
                    "rounded-[3px] border p-3.5 text-left transition-colors cursor-pointer",
                    effectiveMode === "full"
                      ? "border-terracotta bg-ivory"
                      : "border-sand bg-ivory/60 hover:bg-ivory",
                  )}
                >
                  <p className="text-sm font-semibold text-charcoal">
                    Full Payment (100%)
                  </p>
                  <p className="mt-1 font-mono text-xs text-terracotta-hover font-semibold">
                    {formatPrice(pricing.total, pricing.currency)} now
                  </p>
                </button>

                {depositEligible && (
                  <button
                    type="button"
                    onClick={() => handleModeChange("deposit")}
                    className={cn(
                      "rounded-[3px] border p-3.5 text-left transition-colors cursor-pointer",
                      effectiveMode === "deposit"
                        ? "border-terracotta bg-ivory"
                        : "border-sand bg-ivory/60 hover:bg-ivory",
                    )}
                  >
                    <p className="text-sm font-semibold text-charcoal">
                      Deposit ({variant.priceRule.depositPercentage}%)
                    </p>
                    <p className="mt-1 font-mono text-xs text-terracotta-hover font-semibold">
                      {formatPrice(
                        pricing.deposit.amountDueNow,
                        pricing.currency,
                      )}{" "}
                      now
                    </p>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleModeChange("pay-later")}
                  className={cn(
                    "rounded-[3px] border p-3.5 text-left transition-colors cursor-pointer",
                    effectiveMode === "pay-later"
                      ? "border-terracotta bg-ivory"
                      : "border-sand bg-ivory/60 hover:bg-ivory",
                  )}
                >
                  <p className="text-sm font-semibold text-charcoal">
                    Pay Later / Request
                  </p>
                  <p className="mt-1 font-mono text-xs text-olive font-semibold">
                    {formatPrice(0, pricing.currency)} due now
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Declined State */}
          {paymentStatus === "declined" && (
            <div
              role="alert"
              data-testid="payment-declined-banner"
              className="rounded-[4px] border border-terracotta bg-terracotta/10 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="h-5 w-5 text-terracotta-hover shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
                <div className="space-y-1.5">
                  <h2 className="font-serif text-xl font-medium text-charcoal">
                    Simulated Card Payment Declined
                  </h2>
                  <p className="text-sm text-charcoal/90 leading-relaxed">
                    Simulated Card Issuer Response (Code 51 / Do Not Honor): The
                    demo payment gateway simulated a declined authorization. No
                    booking has been created and no card has been charged.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="primary"
                  size="md"
                  data-testid="retry-payment-btn"
                  onClick={handleRetryPayment}
                >
                  <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                  Retry Payment
                </Button>
                <Button
                  variant="mediterranean"
                  size="md"
                  data-testid="switch-pay-later-btn"
                  onClick={handleSwitchToPayLater}
                >
                  Switch to Pay Later / Request Confirmation
                </Button>
              </div>
            </div>
          )}

          {/* Card Display vs Pay Later Panel */}
          {effectiveMode !== "pay-later" && !pricing.isOnRequest ? (
            <div className="rounded-[4px] border border-sand bg-ivory p-5 sm:p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
                <div className="flex items-center gap-2.5">
                  <CreditCard
                    className="h-5 w-5 text-mediterranean"
                    strokeWidth={1.75}
                  />
                  <div>
                    <h2 className="font-serif text-xl font-medium text-charcoal">
                      Credit / Debit Card (Demo Visual Display)
                    </h2>
                    <p className="text-xs text-slate">
                      Pre-filled non-interactive test instrument — no real card
                      input fields.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-olive">
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Read-Only Test Display
                </span>
              </div>

              {/* Visual Safe Pre-filled Card Display */}
              <div
                aria-label="Simulated test card details"
                className="rounded-[4px] border border-sand bg-charcoal p-5 sm:p-6 text-ivory space-y-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-sand">
                    {brandConfig.name} Sandbox Test Instrument
                  </span>
                  <Badge tone="sand" className="bg-ivory/15 text-ivory border-sand/40">
                    TEST VISA · 4242
                  </Badge>
                </div>

                <div className="font-mono text-lg sm:text-2xl tracking-[0.16em] text-ivory">
                  •••• &nbsp;•••• &nbsp;•••• &nbsp;4242
                </div>

                <div className="grid grid-cols-3 gap-4 border-t border-sand/25 pt-4 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-sand/80">
                      Demo Cardholder
                    </span>
                    <span className="mt-0.5 block font-mono text-sm text-ivory truncate">
                      {customer
                        ? `${customer.firstName} ${customer.lastName}`.toUpperCase()
                        : "DEMO TRAVELLER"}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-sand/80">
                      Expiry
                    </span>
                    <span className="mt-0.5 block font-mono text-sm text-ivory">
                      12/28
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-sand/80">
                      Security Code
                    </span>
                    <span className="mt-0.5 block font-mono text-sm text-ivory">
                      123
                    </span>
                  </div>
                </div>
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="flex items-center gap-2 rounded-[3px] border border-terracotta/50 bg-terracotta/10 px-3.5 py-2.5 text-xs font-medium text-terracotta-hover"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  {errorMessage}
                </p>
              )}

              {/* Explicit Simulation Actions */}
              <div className="space-y-3 border-t border-sand pt-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                  Choose a Demo Outcome to Test
                </p>
                <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                  <Button
                    variant="primary"
                    size="lg"
                    data-testid="simulate-payment-success"
                    disabled={!customer || isProcessing}
                    onClick={() => handleCompleteBooking()}
                    className="flex-1"
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                    {isProcessing
                      ? "Generating Demo Voucher..."
                      : `Simulate Successful Payment (${formatPrice(
                          pricing.deposit.amountDueNow,
                          pricing.currency,
                        )})`}
                  </Button>

                  <Button
                    variant="outline"
                    size="lg"
                    data-testid="simulate-payment-decline"
                    disabled={!customer || isProcessing}
                    onClick={handleSimulateDecline}
                  >
                    Simulate Declined Payment
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-[4px] border border-sand bg-ivory p-5 sm:p-6 space-y-5">
              <div className="border-b border-sand pb-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-mediterranean">
                  Pay Later / Operator Confirmation
                </span>
                <h2 className="mt-1 font-serif text-2xl font-medium text-charcoal">
                  Reserve Now & Settle Locally
                </h2>
                <p className="mt-1 text-xs text-slate leading-relaxed">
                  No card simulation required. Your reservation will be recorded
                  as Pay on Arrival / Confirmation Request with a demo voucher
                  reference.
                </p>
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="flex items-center gap-2 rounded-[3px] border border-terracotta/50 bg-terracotta/10 px-3.5 py-2.5 text-xs font-medium text-terracotta-hover"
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
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                {isProcessing
                  ? "Creating Reservation..."
                  : "Confirm Pay-Later Reservation"}
              </Button>
            </div>
          )}
        </div>

        {/* Right: Reservation & Payment Summary */}
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-24 rounded-[4px] border border-sand bg-linen p-5 sm:p-6 space-y-4">
            <div className="border-b border-sand pb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-mediterranean">
                Reservation Summary
              </p>
              <h2 className="mt-1 font-serif text-xl font-medium text-charcoal">
                {tour.title}
              </h2>
            </div>

            <dl className="space-y-2 text-xs text-slate">
              <div className="flex justify-between gap-2">
                <dt>Departure Hub</dt>
                <dd className="font-medium text-charcoal">
                  {hubMeta?.name ?? departureOption.cityName}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Date</dt>
                <dd className="font-mono text-charcoal">
                  {formatDisplayDate(checkoutDraft.date)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Schedule</dt>
                <dd className="font-mono text-charcoal">
                  {departureOption.schedule.departureTime} –{" "}
                  {departureOption.schedule.returnTime}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Format</dt>
                <dd className="text-charcoal text-right">{variant.title}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Travellers</dt>
                <dd className="text-charcoal">
                  {pricing.adults} Adult{pricing.adults > 1 ? "s" : ""}
                  {pricing.children > 0
                    ? `, ${pricing.children} Child${
                        pricing.children > 1 ? "ren" : ""
                      }`
                    : ""}
                  {pricing.infants > 0
                    ? `, ${pricing.infants} Infant${
                        pricing.infants > 1 ? "s" : ""
                      }`
                    : ""}
                </dd>
              </div>
              {customer && (
                <div className="flex justify-between gap-2 border-t border-sand/70 pt-2">
                  <dt>Lead Guest</dt>
                  <dd className="font-medium text-charcoal text-right">
                    {customer.firstName} {customer.lastName}
                  </dd>
                </div>
              )}
              {customer && (
                <div className="flex justify-between gap-2">
                  <dt>Pickup</dt>
                  <dd className="text-charcoal text-right">
                    {customer.pickupHotel}
                  </dd>
                </div>
              )}
            </dl>

            <div className="border-t border-sand pt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate">Total Reservation Value</span>
                <span className="font-mono font-semibold text-charcoal">
                  {formatPrice(pricing.total, pricing.currency)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate">Simulated Amount Due Now</span>
                <span
                  data-testid="payment-due-now"
                  className="font-mono text-lg font-semibold text-terracotta-hover"
                >
                  {formatPrice(pricing.deposit.amountDueNow, pricing.currency)}
                </span>
              </div>
              <div className="flex justify-between gap-2 text-xs text-slate">
                <span>Remaining Balance</span>
                <span className="font-mono text-charcoal">
                  {formatPrice(
                    pricing.deposit.amountRemaining,
                    pricing.currency,
                  )}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

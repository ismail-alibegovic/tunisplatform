"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  Users,
  XCircle,
} from "lucide-react";
import { resolveBookingDisplayData } from "@/components/booking/bookingDisplay";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { getBrandCopy } from "@/config/brand";
import { useLocale } from "@/context/LocaleContext";
import {
  getNextAvailableDates,
  isDateAvailableForTour,
} from "@/lib/availability";
import { getCheckoutCopy } from "@/lib/i18n/checkoutCopy";
import {
  formatDateLocalized,
  formatDurationLocalized,
  formatPriceEur,
  localizeAvailabilityResult,
} from "@/lib/i18n/formatting";
import { bookingService } from "@/lib/services/bookingService";
import { DEMO_SEED_BOOKINGS } from "@/lib/storage";
import {
  getBookingStatusMeta,
  getPaymentStatusMeta,
} from "@/lib/terminology";
import { cn } from "@/lib/utils";
import type { Booking, PickupLocation, Tour } from "@/types/domain";

export interface ManageBookingClientProps {
  initialReference?: string;
  tours: Tour[];
  pickupLocations: PickupLocation[];
}

const emptySubscribe = () => () => {};

function useIsClientHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export function ManageBookingClient({
  initialReference,
  tours,
  pickupLocations,
}: ManageBookingClientProps) {
  const isHydrated = useIsClientHydrated();
  const { locale, messages } = useLocale();
  const m = messages.booking.manage;
  const v = messages.booking.voucher;
  const mCopy = getCheckoutCopy(locale).manage;
  const brand = getBrandCopy(locale);
  const isPl = locale === "pl";

  const [referenceInput, setReferenceInput] = useState(
    initialReference?.trim().toUpperCase() ?? "",
  );
  const [requireEmailVerification, setRequireEmailVerification] =
    useState(false);
  const [verificationQuery, setVerificationQuery] = useState("");
  const [activeRef, setActiveRef] = useState<string | null>(
    initialReference?.trim().toUpperCase() || null,
  );
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Simulated status action states
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [actionMessage, setActionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const allBookings: Booking[] = useMemo(() => {
    if (!isHydrated) return [];
    void refreshTick;
    return bookingService.listBookings();
  }, [isHydrated, refreshTick]);

  const sessionBookings = useMemo(
    () => allBookings.filter((b) => !b.isDemoSeed),
    [allBookings],
  );

  const demoSeedBookings = useMemo(
    () =>
      DEMO_SEED_BOOKINGS.map(
        (seed) =>
          allBookings.find((b) => b.reference === seed.reference) ?? seed,
      ),
    [allBookings],
  );

  const activeBooking = useMemo(() => {
    if (!isHydrated || !activeRef) return undefined;
    void refreshTick;
    return bookingService.getBookingByReference(activeRef);
  }, [isHydrated, activeRef, refreshTick]);

  const activeTour = useMemo(() => {
    if (!activeBooking) return undefined;
    return tours.find((t) => t.slug === activeBooking.tourSlug);
  }, [tours, activeBooking]);

  const activePickup = useMemo(() => {
    if (!activeBooking?.pickupLocationId) return undefined;
    return pickupLocations.find((p) => p.id === activeBooking.pickupLocationId);
  }, [pickupLocations, activeBooking]);

  const activeDepartureOption = useMemo(() => {
    if (!activeTour || !activeBooking) return undefined;
    return activeTour.departureOptions.find(
      (opt) => opt.citySlug === activeBooking.departureCitySlug,
    );
  }, [activeTour, activeBooking]);

  const activeResolved = useMemo(() => {
    if (!activeBooking) return undefined;
    return resolveBookingDisplayData(activeBooking, locale, activeTour);
  }, [activeBooking, locale, activeTour]);

  const suggestedDates = useMemo(() => {
    if (!activeTour || !activeBooking) return [];
    return getNextAvailableDates(
      activeTour,
      activeBooking.departureCitySlug,
      4,
    );
  }, [activeTour, activeBooking]);

  const selectBooking = (ref: string) => {
    const normalized = ref.trim().toUpperCase();
    setReferenceInput(normalized);
    setActiveRef(normalized);
    setLookupError(null);
    setActionMessage(null);
    setConfirmingCancel(false);
    setRescheduleDate("");
  };

  const handleLookupSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setLookupError(null);
    setActionMessage(null);
    setConfirmingCancel(false);

    const normalized = referenceInput.trim().toUpperCase();
    if (!normalized) {
      setLookupError(
        isPl
          ? "Wpisz numer rezerwacji (np. ADM-2026-MON01)."
          : "Please enter a booking reference (e.g. ADM-2026-MON01).",
      );
      return;
    }

    if (requireEmailVerification && !verificationQuery.trim()) {
      setLookupError(
        isPl
          ? "Wpisz adres e-mail lub nazwisko głównego uczestnika, aby zweryfikować rezerwację."
          : "Please enter the lead traveller email or last name to verify.",
      );
      return;
    }

    const found = bookingService.getBookingByReference(
      normalized,
      requireEmailVerification ? verificationQuery : undefined,
    );

    if (!found) {
      setActiveRef(null);
      setLookupError(
        requireEmailVerification
          ? isPl
            ? `Nie znaleziono rezerwacji „${normalized}” pasującej do podanego adresu e-mail lub nazwiska.`
            : `No booking matched reference "${normalized}" with that email or last name.`
          : m.notFoundMsg,
      );
      return;
    }

    selectBooking(found.reference);
  };

  const handleConfirmCancel = () => {
    if (!activeBooking) return;
    const updated = bookingService.cancelBooking(activeBooking.reference);
    if (updated) {
      setRefreshTick((t) => t + 1);
      setConfirmingCancel(false);
      const updatedStatusLabel = getBookingStatusMeta(
        updated.status,
        locale,
      ).label;
      const updatedPaymentLabel = getPaymentStatusMeta(
        updated.payment.status,
        locale,
      ).label;
      setActionMessage({
        type: "success",
        text: isPl
          ? `Anulacja podglądowa zapisana w tej przeglądarce dla ${updated.reference}. Status rezerwacji: ${updatedStatusLabel}; status płatności: ${updatedPaymentLabel}. Nie dokonano prawdziwego zwrotu ani nie wysłano wiadomości.`
          : `Demo cancellation saved in this browser for ${updated.reference}. Status is now ${updatedStatusLabel} and simulated payment status is ${updatedPaymentLabel}. No real refund or operator email was sent.`,
      });
    }
  };

  const handleRescheduleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeBooking || !rescheduleDate) return;
    setActionMessage(null);

    if (activeTour) {
      const check = isDateAvailableForTour(
        activeTour,
        rescheduleDate,
        activeBooking.departureCitySlug,
      );
      if (!check.available) {
        const localized = localizeAvailabilityResult(
          check,
          locale,
          rescheduleDate,
        );
        setActionMessage({
          type: "error",
          text:
            localized.reason ??
            (isPl
              ? "Wybrana data nie jest dostępna dla tej wycieczki."
              : "Selected date is not available for this excursion."),
        });
        return;
      }
    }

    try {
      const updated = bookingService.rescheduleBooking(
        activeBooking.reference,
        rescheduleDate,
        activeTour,
      );
      if (updated) {
        setRefreshTick((t) => t + 1);
        setRescheduleDate("");
        const formattedNewDate = formatDateLocalized(updated.date, locale);
        setActionMessage({
          type: "success",
          text: isPl
            ? `Data wyjazdu w podglądzie została zmieniona na ${formattedNewDate} wyłącznie w tej przeglądarce — nie zaktualizowano harmonogramu organizatora ani nie wysłano e-maila.`
            : `Demo departure date updated to ${formattedNewDate} in this browser only — no operator schedule or email was updated.`,
        });
      }
    } catch {
      setActionMessage({
        type: "error",
        text: isPl
          ? "Wybrana data nie jest dostępna dla tej wycieczki."
          : "Selected date is not available for this excursion.",
      });
    }
  };

  const handleResetDemoBookings = () => {
    bookingService.resetDemoBookings();
    setRefreshTick((t) => t + 1);
    setActionMessage({
      type: "success",
      text: isPl
        ? "Przywrócono 3 przykładowe rezerwacje podglądowe."
        : "Restored the 3 pre-seeded fictional demo bookings.",
    });
  };

  const activeDiscountAmount = activeBooking
    ? (activeBooking.discountAmount ??
      activeBooking.pricingSummary.discountAmount ??
      0)
    : 0;
  const activePromoCode = activeBooking
    ? (activeBooking.promoCode ?? activeBooking.pricingSummary.promoCode)
    : undefined;

  return (
    <div className="bg-ivory">
      {/* Editorial adaymore Header */}
      <header className="border-b border-sand bg-ivory">
        <div className="page-shell pb-10 pt-8 sm:pb-12 sm:pt-14">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <p className="text-sm font-medium text-petrol">
                {messages.nav.bookingsShort}
              </p>
              <h1 className="type-display-page text-ink">
                <SplitTitle parts={mCopy.title} />
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate sm:text-lg">
                {m.subtitle}
              </p>
            </div>
            <LocaleLink
              href="/tours"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px]",
              })}
            >
              {v.browseToursBtn}
            </LocaleLink>
          </div>
        </div>
      </header>

      <div className="page-shell py-8 sm:py-10 space-y-8">
        {/* Lookup Form + Quick-load Demo Pills */}
        <section
          aria-labelledby="lookup-heading"
          className="rounded-xl border border-sand bg-linen/50 p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2
              id="lookup-heading"
              className="font-display text-xl text-ink"
            >
              {m.lookupTitle}
            </h2>
            <p className="text-xs text-slate">{m.lookupSubtitle}</p>
          </div>

          <form onSubmit={handleLookupSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
              <div
                className={
                  requireEmailVerification ? "sm:col-span-5" : "sm:col-span-9"
                }
              >
                <label
                  htmlFor="lookup-reference"
                  className="block tabular-nums text-[13px] text-slate mb-1.5"
                >
                  {m.referenceLabel}
                </label>
                <input
                  id="lookup-reference"
                  data-testid="lookup-reference-input"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  enterKeyHint="search"
                  aria-invalid={Boolean(lookupError)}
                  aria-describedby={
                    lookupError ? "lookup-error-msg" : undefined
                  }
                  value={referenceInput}
                  onChange={(e) => setReferenceInput(e.target.value)}
                  placeholder={m.referencePlaceholder}
                  className="w-full min-h-[44px] rounded-xl border border-sand bg-ivory px-3.5 py-2.5 tabular-nums text-base sm:text-sm text-ink placeholder:text-slate/60"
                />
              </div>

              {requireEmailVerification && (
                <div className="sm:col-span-4">
                  <label
                    htmlFor="lookup-verification"
                    className="block tabular-nums text-[13px] text-slate mb-1.5"
                  >
                    {m.emailOrLastNameLabel}
                  </label>
                  <input
                    id="lookup-verification"
                    data-testid="lookup-verification-input"
                    type="text"
                    inputMode="email"
                    autoComplete="email"
                    enterKeyHint="search"
                    aria-invalid={Boolean(lookupError)}
                    aria-describedby={
                      lookupError ? "lookup-error-msg" : undefined
                    }
                    value={verificationQuery}
                    onChange={(e) => setVerificationQuery(e.target.value)}
                    placeholder={m.emailOrLastNamePlaceholder}
                    className="w-full min-h-[44px] rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-base sm:text-sm text-ink placeholder:text-slate/60"
                  />
                </div>
              )}

              <div className="sm:col-span-3">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  data-testid="lookup-submit-btn"
                  className="min-h-[44px] w-full"
                >
                  <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  {m.lookupBtn}
                </Button>
              </div>
            </div>

            <label className="inline-flex min-h-[44px] items-center gap-2.5 text-xs sm:text-sm text-slate cursor-pointer">
              <input
                type="checkbox"
                data-testid="lookup-verify-toggle"
                checked={requireEmailVerification}
                onChange={(e) => setRequireEmailVerification(e.target.checked)}
                className="h-5 w-5 shrink-0 accent-petrol"
              />
              <span>
                {isPl
                  ? "Wymagaj weryfikacji e-mailem lub nazwiskiem"
                  : "Require email or last name verification"}
              </span>
            </label>
          </form>

          {lookupError && (
            <p
              id="lookup-error-msg"
              role="alert"
              data-testid="lookup-error"
              className="flex items-center gap-2 rounded-xl border border-terracotta/50 bg-terracotta/10 px-3.5 py-2.5 text-xs font-medium text-accent"
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {lookupError}
            </p>
          )}

          {/* Quick-load Demo Booking Pills */}
          <div className="border-t border-sand pt-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tabular-nums text-[13px] text-slate">
                {m.demoSeedBadge}
              </span>
              <button
                type="button"
                onClick={handleResetDemoBookings}
                className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1.5 text-xs font-medium text-petrol hover:text-accent cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                {m.resetDemoBtn}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
              {demoSeedBookings.map((seed) => {
                const selected = activeBooking?.reference === seed.reference;
                const seedTour = tours.find((t) => t.slug === seed.tourSlug);
                const seedResolved = resolveBookingDisplayData(
                  seed,
                  locale,
                  seedTour,
                );
                return (
                  <button
                    key={seed.reference}
                    type="button"
                    data-testid={`demo-pill-${seed.reference}`}
                    onClick={() => selectBooking(seed.reference)}
                    className={cn(
                      "flex min-h-[48px] sm:min-h-[40px] w-full sm:w-auto flex-wrap items-center justify-between sm:justify-start gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                      selected
                        ? "border-petrol bg-ivory font-semibold text-ink ring-1 ring-petrol/20"
                        : "border-sand bg-ivory/80 text-ink hover:border-petrol/50",
                    )}
                  >
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                      <span className="tabular-nums font-semibold text-accent">
                        {seed.reference}
                      </span>
                      <span className="text-slate">
                        {seed.leadTraveller.firstName}{" "}
                        {seed.leadTraveller.lastName}
                      </span>
                      <span className="text-[13px] text-slate/85">
                        · {seedResolved.displayExperienceTier}
                      </span>
                    </span>
                    <Badge tone={seedResolved.paymentStatusMeta.tone}>
                      {seedResolved.paymentStatusMeta.label}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Main Content: Session List + Active Booking Details */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Active Booking Details */}
          <div className="lg:col-span-8 space-y-5 min-w-0">
            {!isHydrated ? (
              <div className="h-80 rounded-xl border border-sand bg-linen/50 animate-pulse" />
            ) : activeBooking && activeResolved ? (
              <section
                data-testid="manage-booking-detail"
                aria-label={`${activeBooking.reference}`}
                className="rounded-xl border border-sand bg-ivory p-5 sm:p-7 space-y-6"
              >
                {/* Top Summary Bar */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-sand pb-5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-sm font-semibold text-accent">
                        {activeBooking.reference}
                      </span>
                      <Badge tone={activeResolved.statusMeta.tone}>
                        {activeResolved.statusMeta.label}
                      </Badge>
                      <Badge tone={activeResolved.paymentStatusMeta.tone}>
                        {activeResolved.paymentStatusMeta.label}
                      </Badge>
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl text-ink">
                      {activeResolved.displayTourTitle}
                    </h2>
                    <p className="text-sm text-slate">
                      {activeResolved.displayVariantTitle} ·{" "}
                      {activeResolved.displayExperienceTier}
                    </p>
                  </div>

                  <LocaleLink
                    href={`/booking/confirmation/${encodeURIComponent(activeBooking.reference)}`}
                    data-testid="open-voucher-link"
                    className={buttonVariants({
                      variant: "primary",
                      size: "md",
                      className:
                        "shrink-0 min-h-[44px] w-full sm:w-auto whitespace-normal text-center",
                    })}
                  >
                    <Printer className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {m.viewVoucherBtn}
                  </LocaleLink>
                </div>

                {actionMessage && (
                  <div
                    role="status"
                    className={cn(
                      "rounded-xl border p-3.5 text-xs flex items-start gap-2",
                      actionMessage.type === "success"
                        ? "border-olive/40 bg-olive/10 text-ink"
                        : "border-terracotta/50 bg-terracotta/10 text-accent",
                    )}
                  >
                    {actionMessage.type === "success" ? (
                      <CheckCircle2
                        className="h-4 w-4 text-olive shrink-0 mt-0.5"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <AlertCircle
                        className="h-4 w-4 shrink-0 mt-0.5"
                        strokeWidth={1.75}
                      />
                    )}
                    <span>{actionMessage.text}</span>
                  </div>
                )}

                {/* Details Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-sand bg-linen/45 p-4 space-y-2.5 text-xs">
                    <p className="tabular-nums text-[13px] text-petrol">
                      {v.schedulePickupTitle}
                    </p>
                    <dl className="space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate inline-flex items-center gap-1">
                          <Calendar
                            className="h-3.5 w-3.5 text-accent"
                            strokeWidth={1.75}
                          />
                          {v.travelDate}
                        </dt>
                        <dd className="tabular-nums font-semibold text-ink">
                          {activeResolved.formattedDate}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate inline-flex items-center gap-1">
                          <Clock
                            className="h-3.5 w-3.5 text-accent"
                            strokeWidth={1.75}
                          />
                          {v.departureReturn}
                        </dt>
                        <dd className="tabular-nums text-ink text-right">
                          {activeBooking.departureTime} –{" "}
                          {activeBooking.returnTime}
                          {activeDepartureOption
                            ? ` (${formatDurationLocalized(
                                activeDepartureOption.schedule.durationHours,
                                activeDepartureOption.schedule.durationDays,
                                locale,
                              )})`
                            : ""}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate inline-flex items-center gap-1">
                          <MapPin
                            className="h-3.5 w-3.5 text-petrol"
                            strokeWidth={1.75}
                          />
                          {v.departureCity}
                        </dt>
                        <dd className="font-medium text-ink">
                          {activeResolved.cityName}
                        </dd>
                      </div>
                      {activePickup && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate">{v.pickupZone}</dt>
                          <dd className="text-ink text-right">
                            {activePickup.name} ({activePickup.pickupWindow})
                          </dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-2 border-t border-sand/70 pt-1.5">
                        <dt className="text-slate">{v.hotelAddress}</dt>
                        <dd className="font-medium text-ink text-right">
                          {activeBooking.hotelName ?? activeBooking.pickupHotel}
                        </dd>
                      </div>
                      {activeResolved.guidingLanguageLabel && (
                        <div
                          data-testid="manage-guiding-language"
                          className="flex justify-between gap-2 border-t border-sand/70 pt-1.5"
                        >
                          <dt className="text-slate">
                            {mCopy.guidingLanguageLabel}
                          </dt>
                          <dd className="font-medium text-ink text-right">
                            {activeResolved.guidingLanguageLabel}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="rounded-xl border border-sand bg-linen/45 p-4 space-y-2.5 text-xs">
                    <p className="tabular-nums text-[13px] text-petrol">
                      {v.leadTravellerTitle}
                    </p>
                    <dl className="space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate inline-flex items-center gap-1">
                          <Users
                            className="h-3.5 w-3.5 text-petrol"
                            strokeWidth={1.75}
                          />
                          {v.leadGuest}
                        </dt>
                        <dd className="font-medium text-ink text-right">
                          {activeBooking.leadTraveller.firstName}{" "}
                          {activeBooking.leadTraveller.lastName}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate">{v.participants}</dt>
                        <dd className="text-ink text-right">
                          {activeResolved.partySummary}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate">{v.paymentMode}</dt>
                        <dd className="text-ink text-right">
                          {activeResolved.paymentModeLabel}
                        </dd>
                      </div>
                      {!activeBooking.pricingSummary.isOnRequest &&
                        activeResolved.adultUnitPrice !== null &&
                        activeResolved.adultSubtotal !== null && (
                          <div
                            data-testid="manage-adults-subtotal"
                            className="flex justify-between gap-2 border-t border-sand/70 pt-1.5"
                          >
                            <dt className="text-slate">
                              {mCopy.adultsSubtotal} ({activeBooking.adults} ×{" "}
                              {formatPriceEur(
                                activeResolved.adultUnitPrice,
                                locale,
                              )}
                              )
                            </dt>
                            <dd className="tabular-nums text-ink text-right">
                              {formatPriceEur(
                                activeResolved.adultSubtotal,
                                locale,
                              )}
                            </dd>
                          </div>
                        )}
                      {!activeBooking.pricingSummary.isOnRequest &&
                        activeResolved.chargeableChildren > 0 &&
                        activeResolved.childUnitPrice !== null &&
                        activeResolved.childSubtotal !== null && (
                          <div
                            data-testid="manage-children-subtotal"
                            className="flex justify-between gap-2"
                          >
                            <dt className="text-slate">
                              {mCopy.childrenSubtotal} (
                              {activeResolved.chargeableChildren} ×{" "}
                              {formatPriceEur(
                                activeResolved.childUnitPrice,
                                locale,
                              )}
                              )
                            </dt>
                            <dd className="tabular-nums text-ink text-right">
                              {formatPriceEur(
                                activeResolved.childSubtotal,
                                locale,
                              )}
                            </dd>
                          </div>
                        )}
                      {activeResolved.childRateUnconfirmed && (
                        <p
                          data-testid="manage-child-rate-note"
                          className="rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-[11px] leading-relaxed text-slate"
                        >
                          {mCopy.childRateToBeConfirmed}
                        </p>
                      )}
                      {!activeBooking.pricingSummary.isOnRequest &&
                        activeDiscountAmount > 0 && (
                          <div className="flex justify-between gap-2 text-olive font-semibold">
                            <dt className="inline-flex items-center gap-1">
                              <Tag className="h-3 w-3 shrink-0" />
                              {v.discountLabel}
                              {activePromoCode ? ` (${activePromoCode})` : ""}
                            </dt>
                            <dd className="tabular-nums text-right">
                              −{formatPriceEur(activeDiscountAmount, locale)}
                            </dd>
                          </div>
                        )}
                      <div className="flex justify-between gap-2 border-t border-sand/70 pt-1.5">
                        <dt className="text-slate">{v.totalValue}</dt>
                        <dd className="tabular-nums font-semibold text-ink text-right">
                          {activeBooking.pricingSummary.isOnRequest
                            ? activeResolved.onRequestLabel
                            : formatPriceEur(
                                activeBooking.pricingSummary.total,
                                locale,
                              )}
                        </dd>
                      </div>
                      {!activeBooking.pricingSummary.isOnRequest && (
                        <>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate">{v.simulatedAmount}</dt>
                            <dd className="tabular-nums text-olive text-right">
                              {formatPriceEur(
                                activeBooking.payment.amountDueNow,
                                locale,
                              )}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate">{v.remainingBalance}</dt>
                            <dd className="tabular-nums text-ink text-right">
                              {formatPriceEur(
                                activeBooking.payment.amountRemaining,
                                locale,
                              )}
                            </dd>
                          </div>
                        </>
                      )}
                    </dl>
                  </div>
                </div>

                {/* Simulated Status Actions */}
                <div className="rounded-xl border border-sand bg-linen/45 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="tabular-nums text-[13px] text-ink">
                      {isPl
                        ? "Symulowane akcje zarządzania"
                        : "Simulated Management Actions"}
                    </h3>
                    {activeTour && (
                      <LocaleLink
                        href={`/tours/${activeTour.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-petrol hover:text-accent"
                      >
                        {v.viewItinerary}
                        <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                      </LocaleLink>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Reschedule Date */}
                    <form
                      onSubmit={handleRescheduleSubmit}
                      className="rounded-xl border border-sand bg-ivory p-3.5 space-y-2.5"
                    >
                      <label
                        htmlFor="reschedule-date-input"
                        className="block text-xs font-semibold text-ink"
                      >
                        {m.rescheduleTitle} — {m.rescheduleDateLabel}
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="reschedule-date-input"
                          type="date"
                          value={rescheduleDate}
                          onChange={(e) => setRescheduleDate(e.target.value)}
                          className="flex-1 min-w-0 max-w-full min-h-[44px] rounded-xl border border-sand bg-linen/40 px-2.5 py-2 tabular-nums text-base sm:text-xs text-ink"
                        />
                        <Button
                          type="submit"
                          variant="outline"
                          size="sm"
                          disabled={!rescheduleDate}
                          className="min-h-[44px] w-full sm:w-auto"
                        >
                          <RefreshCw
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={1.75}
                          />
                          {m.confirmRescheduleBtn}
                        </Button>
                      </div>
                      {suggestedDates.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {suggestedDates.slice(0, 3).map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setRescheduleDate(d)}
                              className="inline-flex min-h-[44px] sm:min-h-[30px] items-center rounded-lg border border-sand bg-linen px-3 py-1.5 sm:px-2 sm:py-0.5 tabular-nums text-xs sm:text-[13px] text-ink hover:border-terracotta cursor-pointer"
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                      )}
                    </form>

                    {/* Demo Cancellation */}
                    <div className="rounded-xl border border-sand bg-ivory p-3.5 flex flex-col justify-between gap-2.5">
                      <div>
                        <p className="text-xs font-semibold text-ink">
                          {m.cancelBookingBtn}
                        </p>
                        <p className="mt-0.5 text-xs text-slate">
                          {isPl
                            ? "Symuluje anulację tej rezerwacji lokalnie w Twojej przeglądarce."
                            : "Simulates cancelling this reservation locally in your browser."}
                        </p>
                      </div>
                      {activeBooking.status === "cancelled" ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                          <XCircle
                            className="h-4 w-4 shrink-0"
                            strokeWidth={1.75}
                          />
                          {isPl
                            ? "Już anulowano w sesji podglądowej"
                            : "Already cancelled in demo session"}
                        </span>
                      ) : confirmingCancel ? (
                        <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                          <Button
                            variant="primary"
                            size="sm"
                            data-testid="confirm-cancel-booking-btn"
                            onClick={handleConfirmCancel}
                            className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto"
                          >
                            {m.confirmCancelBtn}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmingCancel(false)}
                            className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto"
                          >
                            {isPl ? "Zachowaj rezerwację" : "Keep Booking"}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          data-testid="cancel-booking-btn"
                          onClick={() => setConfirmingCancel(true)}
                          className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto"
                        >
                          {m.cancelBookingBtn}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-sand pt-4 text-xs text-slate">
                  <p className="flex items-start gap-2">
                    <ShieldCheck
                      className="h-4 w-4 text-olive shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span>{brand.demoDisclaimer}</span>
                  </p>
                  <p className="pl-6">{brand.demoContactNotice}</p>
                </div>
              </section>
            ) : (
              <EmptyState
                title={
                  isPl
                    ? "Wybierz lub wyszukaj rezerwację"
                    : "Select or search a reservation"
                }
                description={m.lookupSubtitle}
                actionLabel={
                  isPl ? "Wczytaj ADM-2026-MON01" : "Load ADM-2026-MON01"
                }
                onAction={() => selectBooking("ADM-2026-MON01")}
                secondaryAction={
                  <LocaleLink
                    href="/checkout"
                    className={buttonVariants({ variant: "outline", size: "md" })}
                  >
                    {isPl
                      ? "Nowa rezerwacja podglądowa"
                      : "Start New Demo Checkout"}
                  </LocaleLink>
                }
              />
            )}
          </div>

          {/* Right: Session Bookings List */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-xl border border-sand bg-linen/55 overflow-hidden">
              <div className="bg-petrol px-5 py-4 text-ivory">
                <p className="tabular-nums text-[13px] text-aqua">
                  {isPl ? "Twoja sesja przeglądarki" : "Your Browser Session"}
                </p>
                <h2 className="mt-1 font-display text-lg text-ivory">
                  {m.bookingsListTitle} ({sessionBookings.length})
                </h2>
              </div>

              <div className="p-5">
                {sessionBookings.length === 0 ? (
                  <div className="space-y-3 text-xs text-slate">
                    <p className="leading-relaxed">
                      {isPl
                        ? "W tej sesji przeglądarki nie utworzono jeszcze żadnych nowych rezerwacji. Dokończ symulowaną rezerwację w formularzu, aby pojawiła się na liście."
                        : "No new reservations have been created in this browser session yet. Complete a simulated booking in Checkout to see it listed here."}
                    </p>
                    <LocaleLink
                      href="/checkout"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "w-full",
                      })}
                    >
                      {isPl ? "Przejdź do rezerwacji" : "Open Checkout"}
                    </LocaleLink>
                  </div>
                ) : (
                  <ul className="space-y-2.5" data-testid="session-bookings-list">
                    {sessionBookings.map((booking) => {
                      const selected =
                        activeBooking?.reference === booking.reference;
                      const itemTour = tours.find(
                        (t) => t.slug === booking.tourSlug,
                      );
                      const itemResolved = resolveBookingDisplayData(
                        booking,
                        locale,
                        itemTour,
                      );
                      return (
                        <li key={booking.id}>
                          <button
                            type="button"
                            onClick={() => selectBooking(booking.reference)}
                            className={cn(
                              "w-full rounded-xl border p-3 text-left transition-colors cursor-pointer",
                              selected
                                ? "border-petrol bg-ivory ring-1 ring-petrol/20"
                                : "border-sand bg-ivory/80 hover:border-petrol/50",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="tabular-nums text-xs font-semibold text-accent">
                                {booking.reference}
                              </span>
                              <Badge tone={itemResolved.statusMeta.tone}>
                                {itemResolved.statusMeta.label}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs font-medium text-ink line-clamp-1">
                              {itemResolved.displayTourTitle}
                            </p>
                            <p className="mt-0.5 text-[13px] text-slate">
                              {itemResolved.displayExperienceTier}
                            </p>
                            <p className="mt-0.5 tabular-nums text-[13px] text-slate">
                              {itemResolved.formattedDate} ·{" "}
                              {booking.leadTraveller.firstName}{" "}
                              {booking.leadTraveller.lastName}
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

"use client";

import { scheduleSpanText } from "@/lib/pickupTime";
import { pickupTimeLine, shownHotel } from "@/lib/pickupDisplay";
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
import { getVipPath } from "@/lib/inclusions";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { getBrandCopy } from "@/config/brand";
import { useLocale } from "@/context/LocaleContext";
import {
  getNextAvailableDates,
  isDateAvailableForTour,
} from "@/lib/availability";
import { bookedOption, campNightOf } from "@/lib/campSeason";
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
import { tx } from "@/lib/i18n/catalog";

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
      campNightOf(activeTour, bookedOption(activeTour, activeBooking)),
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
        tx(locale, "Please enter a booking reference (e.g. DYT-2026-MON01).", "Wpisz numer rezerwacji (np. DYT-2026-MON01)."),
      );
      return;
    }

    if (requireEmailVerification && !verificationQuery.trim()) {
      setLookupError(
        tx(locale, "Please enter the lead traveller email or last name to verify.", "Wpisz adres e-mail lub nazwisko głównego uczestnika, aby zweryfikować rezerwację."),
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
          ? tx(locale, "No booking matched reference \"{0}\" with that email or last name.", "Nie znaleziono rezerwacji „{0}” pasującej do podanego adresu e-mail lub nazwiska.", normalized)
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
        text: tx(locale, "Demo cancellation saved in this browser for {0}. Status is now {1} and simulated payment status is {2}. No real refund or operator email was sent.", "Anulacja podglądowa zapisana w tej przeglądarce dla {0}. Status rezerwacji: {1}; status płatności: {2}. Nie dokonano prawdziwego zwrotu ani nie wysłano wiadomości.", updated.reference, updatedStatusLabel, updatedPaymentLabel),
      });
    }
  };

  const handleRescheduleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeBooking || !rescheduleDate) return;
    setActionMessage(null);

    if (activeTour) {
      const check = isDateAvailableForTour(
        campNightOf(activeTour, bookedOption(activeTour, activeBooking)),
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
            (tx(locale, "Selected date is not available for this excursion.", "Wybrana data nie jest dostępna dla tej wycieczki.")),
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
          text: tx(locale, "Demo departure date updated to {0} in this browser only — no operator schedule or email was updated.", "Data wyjazdu w podglądzie została zmieniona na {0} wyłącznie w tej przeglądarce — nie zaktualizowano harmonogramu organizatora ani nie wysłano e-maila.", formattedNewDate),
        });
      }
    } catch {
      setActionMessage({
        type: "error",
        text: tx(locale, "Selected date is not available for this excursion.", "Wybrana data nie jest dostępna dla tej wycieczki."),
      });
    }
  };

  const handleResetDemoBookings = () => {
    bookingService.resetDemoBookings();
    setRefreshTick((t) => t + 1);
    setActionMessage({
      type: "success",
      text: tx(locale, "Restored the 3 pre-seeded fictional demo bookings.", "Przywrócono 3 przykładowe rezerwacje podglądowe."),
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
      {/* Editorial discoveryourtrip Header */}
      <header className="bg-ivory">
        <div className="page-shell pb-10 pt-8 sm:pb-12 sm:pt-10">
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

      <div className="page-shell pb-9 sm:pb-14 space-y-8">
        {/* Lookup Form + Quick-load Demo Pills */}
        <section
          aria-labelledby="lookup-heading"
          className="rounded-[1.75rem] bg-linen p-5 sm:p-8 space-y-5"
        >
          <div className="space-y-1">
            <h2
              id="lookup-heading"
              className="text-2xl leading-tight text-ink"
            >
              {m.lookupTitle}
            </h2>
            <p className="text-sm text-slate">{m.lookupSubtitle}</p>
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
                  className="block text-[13px] font-medium text-slate mb-1.5"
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
                  className="field tabular-nums"
                />
              </div>

              {requireEmailVerification && (
                <div className="sm:col-span-4">
                  <label
                    htmlFor="lookup-verification"
                    className="block text-[13px] font-medium text-slate mb-1.5"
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
                    className="field"
                  />
                </div>
              )}

              <div className="sm:col-span-3">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  data-testid="lookup-submit-btn"
                  className="min-h-[44px] w-full sm:max-lg:whitespace-normal sm:max-lg:px-3 sm:max-lg:text-sm sm:max-lg:leading-tight"
                >
                  <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  {m.lookupBtn}
                </Button>
              </div>
            </div>

            <label className="inline-flex min-h-[44px] items-center gap-2.5 text-sm text-slate cursor-pointer">
              <input
                type="checkbox"
                data-testid="lookup-verify-toggle"
                checked={requireEmailVerification}
                onChange={(e) => setRequireEmailVerification(e.target.checked)}
                className="h-5 w-5 shrink-0 accent-petrol"
              />
              <span>
                {tx(locale, "Require email or last name verification", "Wymagaj weryfikacji e-mailem lub nazwiskiem")}
              </span>
            </label>
          </form>

          {lookupError && (
            <p
              id="lookup-error-msg"
              role="alert"
              data-testid="lookup-error"
              className="flex items-center gap-2 rounded-2xl bg-terracotta/15 px-3.5 py-2.5 text-sm font-medium text-accent"
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {lookupError}
            </p>
          )}

          {/* Quick-load Demo Booking Pills */}
          <div className="border-t border-ink/10 pt-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tabular-nums text-[13px] text-slate">
                {m.demoSeedBadge}
              </span>
              <button
                type="button"
                onClick={handleResetDemoBookings}
                className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1.5 text-sm font-medium text-petrol hover:text-accent cursor-pointer"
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
                      "flex min-h-[48px] sm:min-h-[40px] w-full sm:w-auto flex-wrap items-center justify-between sm:justify-start gap-2 rounded-2xl border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer",
                      selected
                        ? "border-petrol bg-ivory font-semibold text-ink ring-1 ring-petrol/20"
                        : "border-ink/15 bg-paper text-ink hover:border-petrol/50",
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
              <div className="h-80 rounded-[1.25rem] bg-linen animate-pulse" />
            ) : activeBooking && activeResolved ? (
              <section
                data-testid="manage-booking-detail"
                aria-label={`${activeBooking.reference}`}
                className="rounded-[1.75rem] bg-paper p-5 sm:p-8 space-y-6"
              >
                {/* Top Summary Bar */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-ink/10 pb-5">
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
                    <h2 className="text-2xl leading-tight text-ink sm:text-3xl">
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
                      "rounded-2xl border p-3.5 text-sm flex items-start gap-2",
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
                  <div className="rounded-[1.25rem] bg-linen p-4 space-y-2.5 text-sm">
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
                          {scheduleSpanText(activeBooking.departureTime, activeBooking.returnTime, locale)}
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
                      {activePickup && !activeBooking.pickupTimeStatus && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate">{v.pickupZone}</dt>
                          <dd className="text-ink text-right">
                            {activePickup.name} ({activePickup.pickupWindow})
                          </dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-2 border-t border-ink/10 pt-1.5">
                        <dt className="text-slate">{v.hotelAddress}</dt>
                        <dd className="font-medium text-ink text-right">
                          {shownHotel(activeBooking, locale)}
                        </dd>
                      </div>
                      {pickupTimeLine(locale, activeBooking) && (
                        <div
                          data-testid="manage-pickup-time"
                          className="flex justify-between gap-2 border-t border-ink/10 pt-1.5"
                        >
                          <dt className="text-slate">{tx(locale, "Pickup time", "Godzina odbioru")}</dt>
                          <dd className="font-medium text-ink text-right">
                            {pickupTimeLine(locale, activeBooking)}
                          </dd>
                        </div>
                      )}
                      {activeResolved.guidingLanguageLabel && (
                        <div
                          data-testid="manage-guiding-language"
                          className="flex justify-between gap-2 border-t border-ink/10 pt-1.5"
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

                  <div className="rounded-[1.25rem] bg-linen p-4 space-y-2.5 text-sm">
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
                            className="flex justify-between gap-2 border-t border-ink/10 pt-1.5"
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
                      <div className="flex justify-between gap-2 border-t border-ink/10 pt-1.5">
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
                <div className="rounded-[1.25rem] bg-linen p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="tabular-nums text-[13px] text-ink">
                      {tx(locale, "Simulated Management Actions", "Symulowane akcje zarządzania")}
                    </h3>
                    {activeTour && (
                      <LocaleLink
                        href={activeBooking?.vipOnly ? getVipPath(activeTour.slug) : `/tours/${activeTour.slug}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-petrol hover:text-accent"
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
                      className="rounded-2xl bg-paper p-3.5 space-y-2.5"
                    >
                      <label
                        htmlFor="reschedule-date-input"
                        className="block text-sm font-semibold text-ink"
                      >
                        {m.rescheduleTitle} — {m.rescheduleDateLabel}
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="reschedule-date-input"
                          type="date"
                          value={rescheduleDate}
                          onChange={(e) => setRescheduleDate(e.target.value)}
                          className="field sm:flex-1 min-w-0 max-w-full tabular-nums"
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
                              className="inline-flex min-h-[44px] sm:min-h-[30px] items-center rounded-full border border-ink/20 bg-paper px-3 py-1.5 sm:px-2 sm:py-0.5 tabular-nums text-sm sm:text-[13px] text-ink hover:border-terracotta cursor-pointer"
                            >
                              {formatDateLocalized(d, locale)}
                            </button>
                          ))}
                        </div>
                      )}
                    </form>

                    {/* Demo Cancellation */}
                    <div className="rounded-2xl bg-paper p-3.5 flex flex-col justify-between gap-2.5">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {m.cancelBookingBtn}
                        </p>
                        <p className="mt-0.5 text-sm text-slate">
                          {tx(locale, "Simulates cancelling this reservation locally in your browser.", "Symuluje anulację tej rezerwacji lokalnie w Twojej przeglądarce.")}
                        </p>
                      </div>
                      {activeBooking.status === "cancelled" ? (
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                          <XCircle
                            className="h-4 w-4 shrink-0"
                            strokeWidth={1.75}
                          />
                          {tx(locale, "Already cancelled in demo session", "Już anulowano w sesji podglądowej")}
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
                            {tx(locale, "Keep Booking", "Zachowaj rezerwację")}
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

                <div className="space-y-1.5 border-t border-ink/10 pt-4 text-sm text-slate">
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
                  tx(locale, "Select or search a reservation", "Wybierz lub wyszukaj rezerwację")
                }
                description={m.lookupSubtitle}
                actionLabel={
                  tx(locale, "Load DYT-2026-MON01", "Wczytaj DYT-2026-MON01")
                }
                onAction={() => selectBooking("DYT-2026-MON01")}
                secondaryAction={
                  <LocaleLink
                    href="/checkout"
                    className={buttonVariants({ variant: "outline", size: "md" })}
                  >
                    {tx(locale, "Start New Demo Checkout", "Nowa rezerwacja podglądowa")}
                  </LocaleLink>
                }
              />
            )}
          </div>

          {/* Right: Session Bookings List */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-[1.25rem] bg-linen overflow-hidden">
              <div className="bg-petrol px-5 py-4 text-ivory">
                <p className="tabular-nums text-[13px] text-aqua">
                  {tx(locale, "Your Browser Session", "Twoja sesja przeglądarki")}
                </p>
                <h2 className="mt-1 text-xl text-ivory">
                  {m.bookingsListTitle} ({sessionBookings.length})
                </h2>
              </div>

              <div className="p-5">
                {sessionBookings.length === 0 ? (
                  <div className="space-y-3 text-sm text-slate">
                    <p className="leading-relaxed">
                      {tx(locale, "No new reservations have been created in this browser session yet. Complete a simulated booking in Checkout to see it listed here.", "W tej sesji przeglądarki nie utworzono jeszcze żadnych nowych rezerwacji. Dokończ symulowaną rezerwację w formularzu, aby pojawiła się na liście.")}
                    </p>
                    <LocaleLink
                      href="/checkout"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "w-full",
                      })}
                    >
                      {tx(locale, "Open Checkout", "Przejdź do rezerwacji")}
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
                              "w-full rounded-2xl border p-3 text-left transition-colors cursor-pointer",
                              selected
                                ? "border-petrol bg-ivory ring-1 ring-petrol/20"
                                : "border-ink/15 bg-paper hover:border-petrol/50",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="tabular-nums text-sm font-semibold text-accent">
                                {booking.reference}
                              </span>
                              <Badge tone={itemResolved.statusMeta.tone}>
                                {itemResolved.statusMeta.label}
                              </Badge>
                            </div>
                            <p className="mt-1 text-sm font-medium text-ink line-clamp-1">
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

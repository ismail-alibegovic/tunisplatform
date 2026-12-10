"use client";

import { useMemo, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Printer,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  BOOKING_STATUS_META,
  PAYMENT_MODE_LABELS,
  PAYMENT_STATUS_META,
  PRICING_BASIS_DISPLAY_LABELS,
  buildDownloadableVoucherHtml,
} from "@/components/booking/bookingDisplay";
import { CheckoutStepper } from "@/components/checkout/CheckoutStepper";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { brandConfig } from "@/config/brand";
import { getDepartureHubMeta } from "@/config/navigation";
import { formatPrice } from "@/lib/currency";
import { bookingService } from "@/lib/services/bookingService";
import { formatDisplayDate, formatDuration } from "@/lib/utils";
import type { PickupLocation, Tour } from "@/types/domain";

export interface BookingVoucherProps {
  reference: string;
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

export function BookingVoucher({
  reference,
  tours,
  pickupLocations,
}: BookingVoucherProps) {
  const isHydrated = useIsClientHydrated();

  const booking = useMemo(() => {
    if (!isHydrated) return undefined;
    return bookingService.getBookingByReference(reference);
  }, [isHydrated, reference]);

  const tour = useMemo(() => {
    if (!booking) return undefined;
    return tours.find((t) => t.slug === booking.tourSlug);
  }, [tours, booking]);

  const pickupLocation = useMemo(() => {
    if (!booking?.pickupLocationId) return undefined;
    return pickupLocations.find((p) => p.id === booking.pickupLocationId);
  }, [pickupLocations, booking]);

  const departureOption = useMemo(() => {
    if (!tour || !booking) return undefined;
    return tour.departureOptions.find(
      (opt) => opt.citySlug === booking.departureCitySlug,
    );
  }, [tour, booking]);

  const durationText = departureOption
    ? formatDuration(
        departureOption.schedule.durationHours,
        departureOption.schedule.durationDays,
      )
    : undefined;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadVoucher = () => {
    if (!booking) return;
    const html = buildDownloadableVoucherHtml(
      booking,
      pickupLocation,
      durationText,
    );
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tunaya-voucher-${booking.reference}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-24 rounded-[4px] border border-sand bg-linen/60 animate-pulse" />
        <div className="mt-6 h-96 rounded-[4px] border border-sand bg-linen/50 animate-pulse" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title={`Booking "${reference}" not found`}
          description="We could not locate a demo reservation with that reference in this browser session. You can look up the pre-seeded demo bookings or manage your reservations below."
          actionLabel="Manage & Lookup Bookings"
          actionHref="/booking/manage"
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

  const hubMeta = getDepartureHubMeta(booking.departureCitySlug);
  const statusMeta = BOOKING_STATUS_META[booking.status];
  const paymentMeta = PAYMENT_STATUS_META[booking.payment.status];
  const coverImage =
    tour?.images.find((img) => img.isPrimary) ?? tour?.images[0] ?? null;

  const isCancelled = booking.status === "cancelled";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6">
      {/* Stepper (hidden in print) */}
      <div className="no-print space-y-5">
        <CheckoutStepper currentStep={5} maxReachableStep={1} />

        {/* Confirmation Banner */}
        <div
          data-testid="booking-confirmation-banner"
          className={
            isCancelled
              ? "rounded-[4px] border border-terracotta/50 bg-terracotta/10 p-5 sm:p-6"
              : "rounded-[4px] border border-olive/40 bg-olive/10 p-5 sm:p-6"
          }
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              {isCancelled ? (
                <AlertCircle
                  className="h-6 w-6 text-terracotta-hover shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
              ) : (
                <CheckCircle2
                  className="h-6 w-6 text-olive shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
              )}
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate">
                  {booking.status === "on-request"
                    ? "Demo Quote Request Recorded"
                    : booking.status === "pending-confirmation"
                      ? "Demo Reservation Pending Confirmation"
                      : isCancelled
                        ? "Demo Reservation Cancelled"
                        : "Demo Reservation Confirmed"}
                </p>
                <h1 className="mt-1 font-serif text-xl sm:text-3xl font-medium text-charcoal break-words">
                  Reference:{" "}
                  <span
                    data-testid="booking-reference-code"
                    className="font-mono text-terracotta-hover break-all"
                  >
                    {booking.reference}
                  </span>
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-charcoal/85 leading-relaxed">
                  {booking.status === "on-request"
                    ? "Demo quote request saved in this browser — no payment was charged and no request or email was sent to the operator."
                    : isCancelled
                      ? "Demo cancellation saved in this browser — no operator booking or email was affected."
                      : "Demo reservation saved in this browser — no payment was charged and no booking or email was sent to the operator."}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
              <Button
                variant="outline"
                size="md"
                data-testid="print-voucher-btn"
                onClick={handlePrint}
                className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
              >
                <Printer className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                Print Voucher
              </Button>
              <Button
                variant="primary"
                size="md"
                data-testid="download-voucher-btn"
                onClick={handleDownloadVoucher}
                className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
              >
                <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                Download Demo Voucher
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Demo Voucher */}
      <article
        aria-label={`Excursion voucher ${booking.reference}`}
        className="print-voucher rounded-[4px] border border-sand bg-ivory p-4 sm:p-8 space-y-6"
      >
        {/* Demo Watermark Banner */}
        <div
          data-testid="voucher-demo-watermark"
          className="rounded-[3px] border border-mediterranean/35 bg-mediterranean/10 px-4 py-2.5 text-xs text-mediterranean flex flex-wrap items-center justify-between gap-2"
        >
          <span className="font-mono font-semibold uppercase tracking-[0.1em]">
            Demo Voucher · Saved in This Browser Only
          </span>
          <span>No payment charged · Not sent to operator</span>
        </div>

        {/* Voucher Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-sand pb-5">
          <div className="space-y-2">
            <BrandLogo variant="horizontal" tone="dark" />
            <p className="text-xs text-slate">
              {brandConfig.legalName}
              {brandConfig.hasConfiguredContact ? (
                <>
                  {brandConfig.supportEmail
                    ? ` · ${brandConfig.supportEmail}`
                    : ""}
                  {brandConfig.supportPhone ? (
                    <>
                      {" · "}
                      <span className="font-mono">
                        {brandConfig.supportPhone}
                      </span>
                    </>
                  ) : null}
                </>
              ) : (
                " · Preview mode — operator contact details pending confirmation"
              )}
            </p>
          </div>

          <div className="sm:text-right space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
              Demo Voucher Reference
            </p>
            <p className="font-mono text-xl font-semibold text-charcoal">
              {booking.reference}
            </p>
            <div className="flex flex-wrap sm:justify-end gap-2">
              <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
              <Badge tone={paymentMeta.tone}>{paymentMeta.label}</Badge>
            </div>
          </div>
        </div>

        {/* Excursion Headline & Thumbnail */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center rounded-[3px] border border-sand bg-linen/55 p-4 sm:p-5">
          {coverImage && (
            <div className="relative aspect-[16/10] sm:col-span-4 overflow-hidden rounded-[3px] border border-sand bg-linen no-print">
              <Image
                src={coverImage.src}
                alt={coverImage.alt}
                fill
                sizes="(max-width: 640px) 100vw, 240px"
                className="object-cover"
              />
            </div>
          )}
          <div className={coverImage ? "sm:col-span-8 space-y-2" : "sm:col-span-12 space-y-2"}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="ivory">
                {booking.tourType === "private"
                  ? "Private Excursion"
                  : "Shared Group"}
              </Badge>
              {booking.isDemoSeed && (
                <Badge tone="sand">Pre-Seeded Demo Sample</Badge>
              )}
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-charcoal">
              {booking.tourTitle}
            </h2>
            <p className="text-sm text-slate">{booking.variantTitle}</p>
            {tour && (
              <div className="no-print pt-1">
                <Link
                  href={`/tours/${tour.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-mediterranean hover:text-terracotta"
                >
                  View full excursion itinerary
                  <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Two-column Details: Schedule/Pickup & Customer */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Departure & Pickup */}
          <div className="rounded-[3px] border border-sand bg-linen/40 p-4 sm:p-5 space-y-3">
            <h3 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
              Schedule & Pickup Details
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                  Travel Date
                </dt>
                <dd className="font-mono font-medium text-charcoal text-right">
                  {formatDisplayDate(booking.date)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                  Departure / Return
                </dt>
                <dd className="font-mono text-charcoal text-right">
                  {booking.departureTime} – {booking.returnTime}
                  {durationText ? ` (${durationText})` : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate">Departure City</dt>
                <dd className="font-medium text-charcoal text-right">
                  {hubMeta?.name ?? booking.departureCitySlug}
                </dd>
              </div>
              {pickupLocation && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate">Pickup Zone</dt>
                  <dd className="text-charcoal text-right">
                    {pickupLocation.name} (
                    <span className="font-mono">
                      {pickupLocation.pickupWindow}
                    </span>
                    )
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3 border-t border-sand/70 pt-2">
                <dt className="text-slate shrink-0">Hotel / Address</dt>
                <dd className="font-medium text-charcoal text-right min-w-0 break-words">
                  {booking.pickupHotel}
                </dd>
              </div>
            </dl>
          </div>

          {/* Customer & Travellers */}
          <div className="rounded-[3px] border border-sand bg-linen/40 p-4 sm:p-5 space-y-3">
            <h3 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
              <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
              Lead Traveller & Party
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate">Lead Guest</dt>
                <dd className="font-medium text-charcoal text-right">
                  {booking.leadTraveller.firstName}{" "}
                  {booking.leadTraveller.lastName}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate">Email</dt>
                <dd className="text-charcoal text-right break-all">
                  {booking.leadTraveller.email}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate">Phone</dt>
                <dd className="font-mono text-charcoal text-right">
                  {booking.leadTraveller.phone}
                </dd>
              </div>
              {booking.leadTraveller.nationality && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate">Nationality</dt>
                  <dd className="text-charcoal text-right">
                    {booking.leadTraveller.nationality}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3 border-t border-sand/70 pt-2">
                <dt className="text-slate">Participants</dt>
                <dd className="font-medium text-charcoal text-right">
                  {booking.adults} Adult{booking.adults > 1 ? "s" : ""}
                  {booking.children > 0
                    ? `, ${booking.children} Child${
                        booking.children > 1 ? "ren" : ""
                      }`
                    : ""}
                  {booking.infants > 0
                    ? `, ${booking.infants} Infant${
                        booking.infants > 1 ? "s" : ""
                      }`
                    : ""}
                </dd>
              </div>
              {booking.specialRequests && (
                <div className="border-t border-sand/70 pt-2">
                  <dt className="text-xs text-slate">Special Requests</dt>
                  <dd className="mt-0.5 text-xs text-charcoal">
                    {booking.specialRequests}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Extras & Payment Breakdown */}
        <div className="rounded-[3px] border border-sand bg-linen/40 p-4 sm:p-5 space-y-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
            Payment & Extras Breakdown
          </h3>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-slate">
                Excursion Base (
                {PRICING_BASIS_DISPLAY_LABELS[booking.pricingSummary.basis]})
              </span>
              <span className="font-mono text-charcoal">
                {booking.pricingSummary.isOnRequest
                  ? "On request"
                  : formatPrice(
                      booking.pricingSummary.baseTotal,
                      booking.pricingSummary.currency,
                    )}
              </span>
            </div>

            {booking.selectedExtras.map((extra) => (
              <div
                key={extra.extraId}
                className="flex justify-between gap-3 text-xs"
              >
                <span className="text-slate">
                  {extra.title} ({extra.quantity} ×{" "}
                  {formatPrice(
                    extra.unitPrice,
                    booking.pricingSummary.currency,
                  )}
                  )
                </span>
                <span className="font-mono text-charcoal">
                  {formatPrice(
                    extra.lineTotal,
                    booking.pricingSummary.currency,
                  )}
                </span>
              </div>
            ))}

            <div className="flex justify-between gap-3 border-t border-sand pt-2.5 font-semibold">
              <span className="text-charcoal">Total Reservation Value</span>
              <span className="font-mono text-base text-charcoal">
                {booking.pricingSummary.isOnRequest
                  ? "On request"
                  : formatPrice(
                      booking.pricingSummary.total,
                      booking.pricingSummary.currency,
                    )}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 divide-sand/60 gap-3 rounded-[3px] border border-sand bg-ivory p-3.5 text-xs">
              <div className="pt-0">
                <span className="block text-slate">Payment Mode</span>
                <span className="font-semibold text-charcoal">
                  {booking.payment.mode === "deposit"
                    ? `Deposit (${booking.payment.depositPercentage}%)`
                    : PAYMENT_MODE_LABELS[booking.payment.mode]}
                </span>
              </div>
              <div className="pt-2.5 sm:pt-0">
                <span className="block text-slate">
                  Simulated Amount (Not Charged)
                </span>
                <span className="font-mono font-semibold text-olive">
                  {booking.pricingSummary.isOnRequest
                    ? "On request"
                    : formatPrice(
                        booking.payment.amountDueNow,
                        booking.payment.currency,
                      )}
                </span>
              </div>
              <div className="pt-2.5 sm:pt-0">
                <span className="block text-slate">Remaining Balance</span>
                <span className="font-mono font-semibold text-charcoal">
                  {booking.pricingSummary.isOnRequest
                    ? "On request"
                    : formatPrice(
                        booking.payment.amountRemaining,
                        booking.payment.currency,
                      )}
                </span>
              </div>
            </div>

            {booking.payment.transactionReference && (
              <p className="font-mono text-[11px] text-slate">
                Demo Transaction ID: {booking.payment.transactionReference} ·
                Issued: {booking.createdAt.slice(0, 10)}
              </p>
            )}
          </div>
        </div>

        {/* Policy & Disclaimer Footer */}
        <div className="border-t border-sand pt-4 text-xs text-slate space-y-2">
          {tour?.cancellationPolicy && (
            <p className="flex items-start gap-2">
              <ShieldCheck
                className="h-4 w-4 text-olive shrink-0 mt-0.5"
                strokeWidth={1.75}
              />
              <span>
                <strong className="text-charcoal">
                  Illustrative cancellation policy:
                </strong>{" "}
                {tour.cancellationPolicy}
              </span>
            </p>
          )}
          <p>{brandConfig.demoDisclaimer}</p>
        </div>
      </article>

      {/* Bottom Action Links (hidden in print) */}
      <div className="no-print flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 rounded-[4px] border border-sand bg-linen/50 p-4 sm:p-5">
        <p className="text-xs sm:text-sm text-slate">
          Need to review, reschedule, or cancel this demo reservation?
        </p>
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
          <Link
            href={`/booking/manage?ref=${encodeURIComponent(booking.reference)}`}
            data-testid="manage-booking-link"
            className={buttonVariants({
              variant: "mediterranean",
              size: "md",
              className: "min-h-[44px] w-full sm:w-auto whitespace-normal text-center",
            })}
          >
            Manage Booking ({booking.reference})
          </Link>
          <Link
            href="/tours"
            className={buttonVariants({
              variant: "outline",
              size: "md",
              className: "min-h-[44px] w-full sm:w-auto whitespace-normal text-center",
            })}
          >
            Explore More Excursions
          </Link>
        </div>
      </div>
    </div>
  );
}

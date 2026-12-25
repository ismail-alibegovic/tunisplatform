"use client";

import { pickupTimeLine } from "@/lib/pickupDisplay";
import { useMemo, useSyncExternalStore } from "react";
import Image from "next/image";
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
  Tag,
  Users,
} from "lucide-react";
import {
  buildDownloadableVoucherHtml,
  resolveBookingDisplayData,
} from "@/components/booking/bookingDisplay";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { CheckoutStepper } from "@/components/checkout/CheckoutStepper";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { InclusionList } from "@/components/ui/InclusionList";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig, getBrandCopy } from "@/config/brand";
import { useLocale } from "@/context/LocaleContext";
import { getCheckoutCopy } from "@/lib/i18n/checkoutCopy";
import {
  formatDateLocalized,
  formatDurationLocalized,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { getVipPath } from "@/lib/inclusions";
import { bookingService } from "@/lib/services/bookingService";
import type { PickupLocation, Tour } from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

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
  const { locale, messages } = useLocale();
  const v = messages.booking.voucher;
  const vCopy = getCheckoutCopy(locale).voucher;
  const brand = getBrandCopy(locale);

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
    ? formatDurationLocalized(
        departureOption.schedule.durationHours,
        departureOption.schedule.durationDays,
        locale,
      )
    : undefined;

  const resolved = useMemo(() => {
    if (!booking) return undefined;
    return resolveBookingDisplayData(booking, locale, tour);
  }, [booking, locale, tour]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadVoucher = () => {
    if (!booking) return;
    const html = buildDownloadableVoucherHtml(
      booking,
      pickupLocation,
      durationText,
      { locale, localizedTour: tour },
    );
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `discover-your-trip-voucher-${booking.reference}-${locale}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-24 rounded-[1.25rem] bg-linen animate-pulse" />
        <div className="mt-6 h-96 rounded-[1.25rem] bg-linen animate-pulse" />
      </div>
    );
  }

  if (!booking || !resolved) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title={`${v.notFoundTitle} (${reference})`}
          description={v.notFoundDesc}
          actionLabel={v.manageLookupBtn}
          actionHref="/booking/manage"
          secondaryAction={
            <LocaleLink
              href="/tours"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              {v.browseToursBtn}
            </LocaleLink>
          }
        />
      </div>
    );
  }

  const coverImage =
    tour?.images.find((img) => img.isPrimary) ?? tour?.images[0] ?? null;

  const isCancelled = booking.status === "cancelled";
  const discountAmount =
    booking.discountAmount ?? booking.pricingSummary.discountAmount ?? 0;
  const promoCode = booking.promoCode ?? booking.pricingSummary.promoCode;
  const companionNames =
    booking.travellers.length > 1
      ? booking.travellers
          .map((t) =>
            t.fullName
              ? t.fullName
              : `${t.firstName ?? ""} ${t.lastName ?? ""}`.trim(),
          )
          .filter(Boolean)
          .join(", ")
      : null;

  return (
    <div className="bg-ivory">
      {/* 7-Step Completed Strip (hidden in print) */}
      <div className="no-print border-b border-ink/10 bg-linen">
        <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 lg:px-8">
          <CheckoutStepper currentStep={7} maxReachableStep={1} />
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6">
        {/* Confirmation Banner (hidden in print) */}
        <div
          data-testid="booking-confirmation-banner"
          className={
            isCancelled
              ? "no-print rounded-2xl bg-terracotta/15 p-5 sm:p-6"
              : "no-print rounded-[1.5rem] bg-linen p-5 sm:p-6"
          }
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              {isCancelled ? (
                <AlertCircle
                  className="h-6 w-6 text-accent shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
              ) : (
                <CheckCircle2
                  className="h-6 w-6 text-olive shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
              )}
              <div>
                <p className="tabular-nums text-[13px] text-petrol">
                  {booking.status === "on-request"
                    ? v.bannerOnRequest
                    : booking.status === "pending-confirmation"
                      ? v.bannerPending
                      : isCancelled
                        ? v.bannerCancelled
                        : v.bannerConfirmed}
                </p>
                <h1 className="mt-1 text-2xl leading-tight text-ink sm:text-3xl">
                  {v.referenceLabel}:{" "}
                  <span
                    data-testid="booking-reference-code"
                    className="inline-block whitespace-nowrap tabular-nums text-accent"
                  >
                    {booking.reference}
                  </span>
                </h1>
                <p className="mt-1.5 text-sm text-ink/85 leading-relaxed">
                  {booking.status === "on-request"
                    ? v.descOnRequest
                    : isCancelled
                      ? v.descCancelled
                      : v.descConfirmed}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
              <Button
                variant="outline"
                size="md"
                data-testid="print-voucher-btn"
                onClick={handlePrint}
                className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
              >
                <Printer className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                {v.printBtn}
              </Button>
              <Button
                variant="primary"
                size="md"
                data-testid="download-voucher-btn"
                onClick={handleDownloadVoucher}
                className="min-h-[44px] w-full sm:w-auto whitespace-normal text-center"
              >
                <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                {v.downloadBtn}
              </Button>
            </div>
          </div>
        </div>

        {/* Printable Discover Your Trip Demo Voucher */}
        <article
          aria-label={`${v.htmlTitlePrefix} ${booking.reference}`}
          className="print-voucher overflow-hidden rounded-2xl bg-paper"
        >
          {/* Deep Petrol Editorial Voucher Banner */}
          <div className="bg-petrol px-5 py-6 sm:px-8 sm:py-7 text-ivory">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="space-y-2">
                <BrandLogo
                  variant="horizontal"
                  tone="light"
                  showSubtitle
                />
                <p className="font-display italic text-sm text-aqua">
                  {brand.tagline}
                </p>
                <p className="text-sm text-ivory/75">
                  {brandConfig.legalName}
                  {brandConfig.hasConfiguredContact ? (
                    <>
                      {brandConfig.supportEmail
                        ? ` · ${brandConfig.supportEmail}`
                        : ""}
                      {brandConfig.supportPhone ? (
                        <>
                          {" · "}
                          <span className="tabular-nums">
                            {brandConfig.supportPhone}
                          </span>
                        </>
                      ) : null}
                    </>
                  ) : (
                    ` · ${brand.contactPlaceholder}`
                  )}
                </p>
              </div>

              <div className="sm:text-right space-y-2">
                <p className="tabular-nums text-[13px] text-aqua">
                  {v.voucherRefLabel}
                </p>
                <p className="tabular-nums text-xl sm:text-2xl font-semibold text-ivory">
                  {booking.reference}
                </p>
                <div className="flex flex-wrap sm:justify-end gap-2">
                  <Badge
                    tone="aqua"
                    className="bg-petrol-deep text-ivory border-aqua/40"
                  >
                    {resolved.statusMeta.label}
                  </Badge>
                  <Badge
                    tone="aqua"
                    className="bg-ivory/10 text-aqua border-aqua/35"
                  >
                    {resolved.paymentStatusMeta.label}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-8 space-y-6">
            {/* Demo Watermark Banner */}
            <div
              data-testid="voucher-demo-watermark"
              className="rounded-2xl bg-linen px-4 py-2.5 text-sm text-petrol flex flex-wrap items-center justify-between gap-2"
            >
              <span className="tabular-nums font-semibold">
                {v.demoBannerTitle}
              </span>
              <span>{v.demoBannerSubtitle}</span>
            </div>

            {/* Excursion Headline & Thumbnail */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center rounded-[1.25rem] bg-linen p-4 sm:p-5">
              {coverImage && (
                <div className="relative aspect-[16/10] sm:col-span-4 overflow-hidden rounded-[1.25rem] bg-linen no-print">
                  <Image
                    src={coverImage.src}
                    alt={coverImage.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, 240px"
                    className="object-cover"
                  />
                </div>
              )}
              <div
                className={
                  coverImage
                    ? "sm:col-span-8 space-y-2"
                    : "sm:col-span-12 space-y-2"
                }
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={booking.tourType === "private" ? "petrol" : "ivory"}
                    data-testid="voucher-experience-tier"
                  >
                    {resolved.displayExperienceTier}
                  </Badge>
                  {booking.isDemoSeed && (
                    <Badge tone="sand">
                      {messages.booking.manage.demoSeedBadge}
                    </Badge>
                  )}
                </div>
                <h2 className="font-display text-xl sm:text-[1.32rem] leading-tight text-ink">
                  {resolved.displayTourTitle}
                </h2>
                <p className="text-sm text-slate">
                  {resolved.displayVariantTitle}
                </p>
                {tour && (
                  <div className="no-print pt-1">
                    <LocaleLink
                      href={booking.vipOnly ? getVipPath(tour.slug) : `/tours/${tour.slug}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-petrol hover:text-accent"
                    >
                      {v.viewItinerary}
                      <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                    </LocaleLink>
                  </div>
                )}
              </div>
            </div>

            {/* Two-column Details: Schedule/Pickup & Customer */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Departure & Pickup */}
              <div className="rounded-[1.25rem] bg-linen p-4 sm:p-5 space-y-3">
                <h3 className="flex items-center gap-2 tabular-nums text-[13px] text-petrol">
                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {v.schedulePickupTitle}
                </h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate inline-flex items-center gap-1.5">
                      <Calendar
                        className="h-3.5 w-3.5 text-accent"
                        strokeWidth={1.75}
                      />
                      {v.travelDate}
                    </dt>
                    <dd className="tabular-nums font-medium text-ink text-right">
                      {resolved.formattedDate}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate inline-flex items-center gap-1.5">
                      <Clock
                        className="h-3.5 w-3.5 text-accent"
                        strokeWidth={1.75}
                      />
                      {v.departureReturn}
                    </dt>
                    <dd className="tabular-nums text-ink text-right">
                      {booking.departureTime} – {booking.returnTime}
                      {durationText ? ` (${durationText})` : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate">{v.departureCity}</dt>
                    <dd className="font-medium text-ink text-right">
                      {resolved.cityName}
                    </dd>
                  </div>
                  {pickupLocation && !booking.pickupTimeStatus && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate">{v.pickupZone}</dt>
                      <dd className="text-ink text-right">
                        {pickupLocation.name} (
                        <span className="tabular-nums">
                          {pickupLocation.pickupWindow}
                        </span>
                        )
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-3 border-t border-ink/10 pt-2">
                    <dt className="text-slate shrink-0">{v.hotelAddress}</dt>
                    <dd className="font-medium text-ink text-right min-w-0 break-words">
                      {booking.hotelName ?? booking.pickupHotel}
                    </dd>
                  </div>
                  {pickupTimeLine(locale, booking) && (
                    <div
                      data-testid="voucher-pickup-time"
                      className="flex justify-between gap-3 border-t border-ink/10 pt-2"
                    >
                      <dt className="text-slate shrink-0">{tx(locale, "Pickup time", "Godzina odbioru")}</dt>
                      <dd className="font-medium text-ink text-right min-w-0 break-words">
                        {pickupTimeLine(locale, booking)}
                      </dd>
                    </div>
                  )}
                  {resolved.guidingLanguageLabel && (
                    <div
                      data-testid="voucher-guiding-language"
                      className="flex justify-between gap-3 border-t border-ink/10 pt-2"
                    >
                      <dt className="text-slate shrink-0">
                        {vCopy.guidingLanguageLabel}
                      </dt>
                      <dd className="font-medium text-ink text-right">
                        {resolved.guidingLanguageLabel}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* Customer & Travellers */}
              <div className="rounded-[1.25rem] bg-linen p-4 sm:p-5 space-y-3">
                <h3 className="flex items-center gap-2 tabular-nums text-[13px] text-petrol">
                  <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {v.leadTravellerTitle}
                </h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate">{v.leadGuest}</dt>
                    <dd className="font-medium text-ink text-right">
                      {booking.leadTraveller.firstName}{" "}
                      {booking.leadTraveller.lastName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate">{v.email}</dt>
                    <dd className="text-ink text-right break-all">
                      {booking.leadTraveller.email}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate">{v.phone}</dt>
                    <dd className="tabular-nums text-ink text-right">
                      {booking.leadTraveller.phone}
                    </dd>
                  </div>
                  {booking.leadTraveller.nationality && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate">{v.nationality}</dt>
                      <dd className="text-ink text-right">
                        {booking.leadTraveller.nationality}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-3 border-t border-ink/10 pt-2">
                    <dt className="text-slate">{v.participants}</dt>
                    <dd className="font-medium text-ink text-right">
                      {resolved.partySummary}
                    </dd>
                  </div>
                  {companionNames && (
                    <div className="flex justify-between gap-3 text-sm">
                      <dt className="text-slate shrink-0">
                        {tx(locale, "Travellers", "Uczestnicy")}
                      </dt>
                      <dd className="text-ink text-right min-w-0 break-words">
                        {companionNames}
                      </dd>
                    </div>
                  )}
                  {booking.specialRequests && (
                    <div className="border-t border-ink/10 pt-2">
                      <dt className="text-sm text-slate">
                        {v.specialRequests}
                      </dt>
                      <dd className="mt-0.5 text-sm text-ink">
                        {booking.specialRequests}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {/* What the booked package covers */}
            <div
              data-testid="voucher-inclusions"
              className="rounded-[1.25rem] bg-linen p-4 sm:p-5 space-y-4"
            >
              <h3 className="text-[13px] text-petrol">
                {tx(locale, "What this package includes", "Co zawiera ten pakiet")} · {resolved.displayExperienceTier}
              </h3>
              <InclusionList
                slug={booking.tourSlug}
                tier={resolved.tier}
                value={resolved.inclusions}
                locale={locale}
              />
              {resolved.lists && (
                <div className="grid gap-5 text-sm md:grid-cols-2">
                  {[
                    [tx(locale, "Included", "W cenie"), resolved.lists.included],
                    [tx(locale, "Not included", "Poza ceną"), resolved.lists.excluded],
                  ].map(([title, items]) => (
                    <div key={title as string}>
                      <h4 className="font-semibold text-ink">{title}</h4>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-ink/85">
                        {(items as string[]).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Promo Discount & Payment Breakdown */}
            <div className="rounded-[1.25rem] bg-linen p-4 sm:p-5 space-y-4">
              <h3 className="tabular-nums text-[13px] text-petrol">
                {v.paymentBreakdownTitle}
              </h3>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-slate">
                    {v.excursionBase} ({resolved.pricingBasisLabel})
                  </span>
                  <span className="tabular-nums text-ink">
                    {booking.pricingSummary.isOnRequest
                      ? resolved.onRequestLabel
                      : formatPriceEur(
                          booking.pricingSummary.baseTotal,
                          locale,
                        )}
                  </span>
                </div>

                {!booking.pricingSummary.isOnRequest &&
                  resolved.adultUnitPrice !== null &&
                  resolved.adultSubtotal !== null && (
                    <div
                      data-testid="voucher-adults-subtotal"
                      className="flex justify-between gap-3 text-sm text-slate"
                    >
                      <span>
                        {vCopy.adultsSubtotal} ({booking.adults} ×{" "}
                        {formatPriceEur(resolved.adultUnitPrice, locale)})
                      </span>
                      <span className="tabular-nums text-ink">
                        {formatPriceEur(resolved.adultSubtotal, locale)}
                      </span>
                    </div>
                  )}

                {!booking.pricingSummary.isOnRequest &&
                  resolved.chargeableChildren > 0 &&
                  resolved.childUnitPrice !== null &&
                  resolved.childSubtotal !== null && (
                    <div
                      data-testid="voucher-children-subtotal"
                      className="flex justify-between gap-3 text-sm text-slate"
                    >
                      <span>
                        {vCopy.childrenSubtotal} ({resolved.chargeableChildren} ×{" "}
                        {formatPriceEur(resolved.childUnitPrice, locale)})
                      </span>
                      <span className="tabular-nums text-ink">
                        {formatPriceEur(resolved.childSubtotal, locale)}
                      </span>
                    </div>
                  )}

                {!booking.pricingSummary.isOnRequest &&
                  booking.children + booking.infants > 0 &&
                  resolved.childUnitPrice === null && (
                    <div
                      data-testid="voucher-child-pending"
                      className="flex justify-between gap-3 text-sm text-slate"
                    >
                      <span>{vCopy.childrenSubtotal}</span>
                      <span className="text-ink">
                        {tx(locale, "rate with your quote", "cena w wycenie")}
                      </span>
                    </div>
                  )}

                {!booking.pricingSummary.isOnRequest && discountAmount > 0 && (
                  <div
                    data-testid="voucher-discount-row"
                    className="flex justify-between gap-3 text-sm font-semibold text-olive"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5 shrink-0" />
                      {v.discountLabel}
                      {promoCode ? ` (${promoCode})` : ""}
                    </span>
                    <span className="tabular-nums">
                      −{formatPriceEur(discountAmount, locale)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between gap-3 border-t border-ink/10 pt-2.5 font-semibold">
                  <span className="text-ink">{v.totalValue}</span>
                  <span className="tabular-nums text-base text-ink">
                    {booking.pricingSummary.isOnRequest
                      ? resolved.onRequestLabel
                      : formatPriceEur(booking.pricingSummary.total, locale)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 divide-sand/60 gap-3 rounded-2xl bg-paper p-3.5 text-sm">
                  <div className="pt-0">
                    <span className="block text-slate">{v.paymentMode}</span>
                    <span className="font-semibold text-ink">
                      {resolved.paymentModeLabel}
                    </span>
                  </div>
                  <div className="pt-2.5 sm:pt-0">
                    <span className="block text-slate">
                      {v.simulatedAmount}
                    </span>
                    <span className="tabular-nums font-semibold text-olive">
                      {booking.pricingSummary.isOnRequest
                        ? resolved.onRequestLabel
                        : formatPriceEur(booking.payment.amountDueNow, locale)}
                    </span>
                  </div>
                  <div className="pt-2.5 sm:pt-0">
                    <span className="block text-slate">
                      {v.remainingBalance}
                    </span>
                    <span className="tabular-nums font-semibold text-ink">
                      {booking.pricingSummary.isOnRequest
                        ? resolved.onRequestLabel
                        : formatPriceEur(
                            booking.payment.amountRemaining,
                            locale,
                          )}
                    </span>
                  </div>
                </div>

                {booking.payment.transactionReference && (
                  <p className="tabular-nums text-[13px] text-slate">
                    {v.demoTxnId}: {booking.payment.transactionReference} ·{" "}
                    {v.issuedOn}:{" "}
                    {formatDateLocalized(booking.createdAt.slice(0, 10), locale)}
                  </p>
                )}
              </div>
            </div>

            {/* Policy & Disclaimer Footer */}
            <div className="border-t border-ink/10 pt-4 text-sm text-slate space-y-2">
              {tour?.cancellationPolicy && (
                <p className="flex items-start gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-olive shrink-0 mt-0.5"
                    strokeWidth={1.75}
                  />
                  <span>
                    <strong className="text-ink">
                      {v.cancellationPolicyLabel}
                    </strong>{" "}
                    {tour.cancellationPolicy}
                  </span>
                </p>
              )}
              <p>{brand.demoContactNotice}</p>
              <p>{brand.demoDisclaimer}</p>
            </div>
          </div>
        </article>

        {/* Bottom Action Links (hidden in print) */}
        <div className="no-print flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 rounded-[1.25rem] bg-linen p-4 sm:p-5">
          <p className="text-sm text-slate">{v.needChangesText}</p>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            <LocaleLink
              href={`/booking/manage?ref=${encodeURIComponent(booking.reference)}`}
              data-testid="manage-booking-link"
              className={buttonVariants({
                variant: "petrol",
                size: "md",
                className:
                  "min-h-[44px] w-full sm:w-auto whitespace-normal text-center",
              })}
            >
              {v.manageBtn} ({booking.reference})
            </LocaleLink>
            <LocaleLink
              href={booking.vipOnly ? "/vip" : "/tours"}
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className:
                  "min-h-[44px] w-full sm:w-auto whitespace-normal text-center",
              })}
            >
              {v.exploreMoreBtn}
            </LocaleLink>
          </div>
        </div>
      </div>
    </div>
  );
}

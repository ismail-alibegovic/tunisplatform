import { formatGuideLanguages } from "@/components/about/GuideCard";
import type { BadgeTone } from "@/components/ui/Badge";
import { brandConfig, getBrandCopy } from "@/config/brand";
import type { ActiveLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import { getMessages } from "@/lib/i18n";
import { getCheckoutCopy } from "@/lib/i18n/checkoutCopy";
import {
  formatDateLocalized,
  formatPartySummary,
  formatPriceEur,
} from "@/lib/i18n/formatting";
import { calculateBookingPrice } from "@/lib/pricing";
import {
  getBookingStatusMeta,
  getExperienceTierLabel,
  getPaymentModeLabel,
  getPaymentStatusMeta,
  getPricingBasisLabel,
  normalizeVipDisplayCopy,
} from "@/lib/terminology";
import type {
  Booking,
  BookingStatus,
  PaymentMode,
  PaymentStatus,
  PickupLocation,
  PricingBasis,
  Tour,
} from "@/types/domain";

export const PRICING_BASIS_DISPLAY_LABELS: Record<PricingBasis, string> = {
  "per-person": "per person",
  "on-request": "price on request",
};

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; tone: BadgeTone }
> = {
  confirmed: { label: "Confirmed (Demo)", tone: "olive" },
  "pending-confirmation": {
    label: "Pending Confirmation",
    tone: "mediterranean",
  },
  "on-request": { label: "On-Request Quote", tone: "mediterranean" },
  cancelled: { label: "Cancelled (Demo)", tone: "terracotta" },
  completed: { label: "Completed", tone: "charcoal" },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; tone: BadgeTone }
> = {
  paid: { label: "Simulated Full Payment", tone: "olive" },
  "deposit-paid": { label: "Simulated Deposit", tone: "olive" },
  "pay-on-arrival": { label: "Pay on Arrival (Demo)", tone: "mediterranean" },
  "on-request-quote": { label: "Quote Request (Demo)", tone: "mediterranean" },
  pending: { label: "Pending (Demo)", tone: "sand" },
  refunded: { label: "Simulated Refund", tone: "linen" },
  cancelled: { label: "Cancelled (Demo)", tone: "terracotta" },
};

export const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  full: "Full Payment (100%)",
  deposit: "Deposit Payment",
  "pay-later": "Pay Later / Request Confirmation",
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface ResolvedBookingDisplay {
  cityName: string;
  displayTourTitle: string;
  displayVariantTitle: string;
  displayExperienceTier: string;
  displayExtras: Booking["selectedExtras"];
  statusMeta: { label: string; tone: BadgeTone };
  paymentStatusMeta: { label: string; tone: BadgeTone };
  paymentModeLabel: string;
  pricingBasisLabel: string;
  formattedDate: string;
  partySummary: string;
  onRequestLabel: string;
  guidingLanguageLabel: string | null;
  adultUnitPrice: number | null;
  childUnitPrice: number | null;
  adultSubtotal: number | null;
  childSubtotal: number | null;
  chargeableChildren: number;
  freeChildren: number;
  freeUnderAge?: number;
  childRateUnconfirmed: boolean;
}

export function resolveBookingDisplayData(
  booking: Booking,
  locale: ActiveLocale,
  localizedTour?: Tour,
): ResolvedBookingDisplay {
  const messages = getMessages(locale);
  const depOption = localizedTour?.departureOptions.find(
    (opt) => opt.citySlug === booking.departureCitySlug,
  );
  const matchedVariant =
    depOption?.variants.find((variant) => variant.id === booking.variantId) ??
    depOption?.variants.find(
      (variant) => variant.tourType === booking.tourType,
    );

  const displayTourTitle =
    localizedTour?.title ?? normalizeVipDisplayCopy(booking.tourTitle, locale);
  const displayVariantTitle =
    matchedVariant?.title ??
    normalizeVipDisplayCopy(booking.variantTitle, locale);

  const displayExperienceTier =
    booking.locale === locale && booking.experienceTierLabel
      ? normalizeVipDisplayCopy(booking.experienceTierLabel, locale)
      : getExperienceTierLabel(booking.tourType, locale);

  const displayExtras = booking.selectedExtras.map((extra) => {
    const localizedExtra = localizedTour?.optionalExtras.find(
      (item) => item.id === extra.extraId,
    );
    return {
      ...extra,
      title:
        localizedExtra?.title ?? normalizeVipDisplayCopy(extra.title, locale),
    };
  });

  const cityName =
    getDepartureHubMeta(booking.departureCitySlug, locale)?.name ??
    booking.departureCitySlug;

  const guidingLanguageLabel = booking.guidingLanguage
    ? formatGuideLanguages([booking.guidingLanguage], locale)
    : null;

  let adultUnitPrice: number | null = null;
  let childUnitPrice: number | null = null;
  let adultSubtotal: number | null = null;
  let childSubtotal: number | null = null;
  let chargeableChildren = booking.children;
  let freeChildren = 0;
  let freeUnderAge: number | undefined;
  let childRateUnconfirmed = false;

  if (!booking.pricingSummary.isOnRequest) {
    if (matchedVariant) {
      const calc = calculateBookingPrice({
        priceRule: matchedVariant.priceRule,
        adults: booking.adults,
        children: booking.children,
        infants: booking.infants,
        childAges: booking.childAges,
        locale,
      });
      adultUnitPrice = calc.adultUnitPrice;
      childUnitPrice = calc.childUnitPrice;
      adultSubtotal = calc.adultSubtotal;
      childSubtotal = calc.childSubtotal;
      chargeableChildren = calc.chargeableChildren;
      freeChildren = calc.freeChildren;
      freeUnderAge = matchedVariant.priceRule.freeUnderAge;
      childRateUnconfirmed =
        calc.chargeableChildren > 0 &&
        (matchedVariant.priceRule.childPrice === null ||
          matchedVariant.priceRule.childPrice === undefined);
    } else if (
      booking.children === 0 &&
      booking.pricingSummary.baseTotal !== null &&
      booking.adults > 0
    ) {
      adultSubtotal = booking.pricingSummary.baseTotal;
      adultUnitPrice =
        Math.round((booking.pricingSummary.baseTotal / booking.adults) * 100) /
        100;
    }
  }

  return {
    cityName,
    displayTourTitle,
    displayVariantTitle,
    displayExperienceTier,
    displayExtras,
    statusMeta: getBookingStatusMeta(booking.status, locale),
    paymentStatusMeta: getPaymentStatusMeta(booking.payment.status, locale),
    paymentModeLabel: getPaymentModeLabel(
      booking.payment.mode,
      locale,
      booking.payment.depositPercentage,
    ),
    pricingBasisLabel: getPricingBasisLabel(
      booking.pricingSummary.basis,
      locale,
    ),
    formattedDate: formatDateLocalized(booking.date, locale),
    partySummary: formatPartySummary(
      booking.adults,
      booking.children,
      booking.infants,
      locale,
    ),
    onRequestLabel: messages.availability.onRequest,
    guidingLanguageLabel,
    adultUnitPrice,
    childUnitPrice,
    adultSubtotal,
    childSubtotal,
    chargeableChildren,
    freeChildren,
    freeUnderAge,
    childRateUnconfirmed,
  };
}

export function buildDownloadableVoucherHtml(
  booking: Booking,
  pickupLocation?: PickupLocation,
  durationLabel?: string,
  options?: { locale?: ActiveLocale; localizedTour?: Tour },
): string {
  const displayLocale: ActiveLocale =
    options?.locale ?? (booking.locale === "pl" ? "pl" : "en");
  const messages = getMessages(displayLocale);
  const v = messages.booking.voucher;
  const vCopy = getCheckoutCopy(displayLocale).voucher;
  const brand = getBrandCopy(displayLocale);

  const resolved = resolveBookingDisplayData(
    booking,
    displayLocale,
    options?.localizedTour,
  );

  const configuredContacts = [
    brandConfig.supportEmail,
    brandConfig.supportPhone,
    brandConfig.whatsappNumber
      ? `WhatsApp: ${brandConfig.whatsappNumber}`
      : null,
  ].filter((value): value is string => Boolean(value));

  const supportFooterHtml =
    brandConfig.hasConfiguredContact && configuredContacts.length > 0
      ? `<p><strong>${escapeHtml(v.htmlOperatorContact)}:</strong> ${configuredContacts
          .map(escapeHtml)
          .join(" · ")}</p>`
      : `<p><strong>${escapeHtml(v.htmlOperatorContact)}:</strong> ${escapeHtml(
          brand.demoContactNotice,
        )}</p>`;

  const extrasRows =
    resolved.displayExtras.length > 0
      ? resolved.displayExtras
          .map(
            (ex) => `
          <tr>
            <td>${escapeHtml(ex.title)} (${ex.quantity} × ${escapeHtml(
              formatPriceEur(ex.unitPrice, displayLocale),
            )})</td>
            <td class="mono right">${escapeHtml(
              formatPriceEur(ex.lineTotal, displayLocale),
            )}</td>
          </tr>`,
          )
          .join("")
      : `<tr><td colspan="2" class="muted">${escapeHtml(v.optionalExtrasNone)}</td></tr>`;

  const discountAmount =
    booking.discountAmount ?? booking.pricingSummary.discountAmount ?? 0;
  const promoCode = booking.promoCode ?? booking.pricingSummary.promoCode;
  const discountRowHtml =
    !booking.pricingSummary.isOnRequest && discountAmount > 0
      ? `<tr class="discount-row">
          <td>${escapeHtml(v.discountLabel)}${promoCode ? ` (${escapeHtml(promoCode)})` : ""}</td>
          <td class="mono right">−${escapeHtml(formatPriceEur(discountAmount, displayLocale))}</td>
        </tr>`
      : "";

  const amountDueDisplay = booking.pricingSummary.isOnRequest
    ? resolved.onRequestLabel
    : formatPriceEur(booking.payment.amountDueNow, displayLocale);
  const amountRemainingDisplay = booking.pricingSummary.isOnRequest
    ? resolved.onRequestLabel
    : formatPriceEur(booking.payment.amountRemaining, displayLocale);
  const totalDisplay = booking.pricingSummary.isOnRequest
    ? resolved.onRequestLabel
    : formatPriceEur(booking.pricingSummary.total, displayLocale);
  const baseDisplay = booking.pricingSummary.isOnRequest
    ? resolved.onRequestLabel
    : formatPriceEur(booking.pricingSummary.baseTotal, displayLocale);

  const companionsText =
    booking.travellers.length > 1
      ? booking.travellers
          .map((t) =>
            t.fullName
              ? t.fullName
              : `${t.firstName ?? ""} ${t.lastName ?? ""}`.trim(),
          )
          .filter(Boolean)
          .join(", ")
      : "";

  return `<!DOCTYPE html>
<html lang="${displayLocale}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(brandConfig.name)} ${escapeHtml(v.htmlTitlePrefix)} — ${escapeHtml(booking.reference)}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #F5F0E6;
      color: #202521;
      margin: 0;
      padding: 32px 16px;
      line-height: 1.55;
    }
    .voucher {
      max-width: 780px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1px solid #D9CEBC;
      border-radius: 4px;
      overflow: hidden;
    }
    .petrol-banner {
      background: #073D45;
      color: #F5F0E6;
      padding: 26px 32px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .brand {
      font-family: Georgia, serif;
      font-size: 28px;
      letter-spacing: -0.02em;
      margin: 0;
      color: #F5F0E6;
    }
    .slogan {
      font-family: Georgia, serif;
      font-style: italic;
      font-size: 13px;
      color: #82BFC0;
      margin-top: 2px;
    }
    .subbrand {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.14em;
      color: rgba(245, 240, 230, 0.75);
      margin-top: 8px;
    }
    .ref-box {
      text-align: right;
    }
    .ref-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #82BFC0;
    }
    .ref-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 18px;
      font-weight: 700;
      color: #F5F0E6;
      margin-top: 2px;
    }
    .content {
      padding: 28px 32px 32px;
    }
    .watermark {
      border: 1px solid rgba(7, 61, 69, 0.25);
      background: #EDE5D6;
      color: #073D45;
      padding: 10px 14px;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-bottom: 22px;
      border-radius: 3px;
    }
    h1 {
      font-family: Georgia, serif;
      font-size: 24px;
      font-weight: 400;
      margin: 0 0 6px 0;
      color: #202521;
    }
    .badge {
      display: inline-block;
      border: 1px solid #D9CEBC;
      background: #EDE5D6;
      color: #202521;
      padding: 3px 9px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      border-radius: 2px;
    }
    .badge-petrol {
      background: rgba(130, 191, 192, 0.16);
      border-color: rgba(130, 191, 192, 0.45);
      color: #F5F0E6;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      margin: 22px 0;
    }
    .panel {
      background: #F5F0E6;
      border: 1px solid #D9CEBC;
      padding: 16px;
      border-radius: 3px;
    }
    .panel h2 {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #073D45;
      margin: 0 0 10px 0;
    }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      margin-bottom: 6px;
    }
    .row > span:last-child {
      text-align: right;
      overflow-wrap: anywhere;
    }
    .muted { color: #4D544E; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .right { text-align: right; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      margin-top: 8px;
    }
    td {
      padding: 7px 0;
      border-bottom: 1px solid #EDE5D6;
      vertical-align: top;
      overflow-wrap: anywhere;
    }
    td.right {
      padding-left: 12px;
      white-space: nowrap;
    }
    .discount-row td {
      color: #5E6D4D;
      font-weight: 600;
    }
    .total-row td {
      border-top: 1px solid #D9CEBC;
      border-bottom: none;
      font-weight: 700;
      font-size: 15px;
      padding-top: 10px;
    }
    .footer {
      margin-top: 24px;
      padding-top: 14px;
      border-top: 1px solid #D9CEBC;
      font-size: 11px;
      color: #4D544E;
    }
    @media (max-width: 600px) {
      body { padding: 12px; }
      .petrol-banner { flex-direction: column; padding: 20px; }
      .content { padding: 20px; }
      .ref-box { text-align: left; }
      .grid { grid-template-columns: 1fr; gap: 12px; }
      .row { flex-wrap: wrap; gap: 4px 12px; }
      td.right { white-space: normal; }
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .voucher { border: 1px solid #D9CEBC; }
    }
  </style>
</head>
<body>
  <div class="voucher">
    <div class="petrol-banner">
      <div>
        <p class="brand">${escapeHtml(brandConfig.name)}</p>
        <div class="slogan">${escapeHtml(brand.tagline)}</div>
        <div class="subbrand">${escapeHtml(brand.operatorRegion)} ${escapeHtml(v.htmlSubbrandExcursions)} · ${escapeHtml(brandConfig.legalName)}</div>
      </div>
      <div class="ref-box">
        <div class="ref-label">${escapeHtml(v.referenceLabel)}</div>
        <div class="ref-code">${escapeHtml(booking.reference)}</div>
        <div style="margin-top: 8px;"><span class="badge badge-petrol">${escapeHtml(resolved.statusMeta.label)}</span></div>
      </div>
    </div>

    <div class="content">
      <div class="watermark">
        ${escapeHtml(v.htmlWatermark)}
      </div>

      <h1>${escapeHtml(resolved.displayTourTitle)}</h1>
      <div class="muted" style="font-size: 13px;">${escapeHtml(resolved.displayVariantTitle)} · ${escapeHtml(resolved.displayExperienceTier)}</div>

      <div class="grid">
        <div class="panel">
          <h2>${escapeHtml(v.schedulePickupTitle)}</h2>
          <div class="row"><span class="muted">${escapeHtml(v.travelDate)}</span><span class="mono">${escapeHtml(resolved.formattedDate)}</span></div>
          <div class="row"><span class="muted">${escapeHtml(v.departureCity)}</span><span>${escapeHtml(resolved.cityName)}</span></div>
          <div class="row"><span class="muted">${escapeHtml(v.departureReturn)}</span><span class="mono">${escapeHtml(booking.departureTime)} – ${escapeHtml(booking.returnTime)}${durationLabel ? ` (${escapeHtml(durationLabel)})` : ""}</span></div>
          ${pickupLocation ? `<div class="row"><span class="muted">${escapeHtml(v.pickupZone)}</span><span>${escapeHtml(pickupLocation.name)} (${escapeHtml(pickupLocation.pickupWindow)})</span></div>` : ""}
          <div class="row"><span class="muted">${escapeHtml(v.hotelAddress)}</span><span>${escapeHtml(booking.hotelName ?? booking.pickupHotel)}</span></div>
          ${resolved.guidingLanguageLabel ? `<div class="row"><span class="muted">${escapeHtml(vCopy.guidingLanguageLabel)}</span><span>${escapeHtml(resolved.guidingLanguageLabel)}</span></div>` : ""}
        </div>

        <div class="panel">
          <h2>${escapeHtml(v.leadTravellerTitle)}</h2>
          <div class="row"><span class="muted">${escapeHtml(v.leadGuest)}</span><span>${escapeHtml(booking.leadTraveller.firstName)} ${escapeHtml(booking.leadTraveller.lastName)}</span></div>
          <div class="row"><span class="muted">${escapeHtml(v.email)}</span><span>${escapeHtml(booking.leadTraveller.email)}</span></div>
          <div class="row"><span class="muted">${escapeHtml(v.phone)}</span><span class="mono">${escapeHtml(booking.leadTraveller.phone)}</span></div>
          ${booking.leadTraveller.nationality ? `<div class="row"><span class="muted">${escapeHtml(v.nationality)}</span><span>${escapeHtml(booking.leadTraveller.nationality)}</span></div>` : ""}
          <div class="row"><span class="muted">${escapeHtml(v.participants)}</span><span>${escapeHtml(resolved.partySummary)}</span></div>
          ${companionsText ? `<div class="row"><span class="muted">${displayLocale === "pl" ? "Lista osób" : "Travellers"}</span><span>${escapeHtml(companionsText)}</span></div>` : ""}
          ${booking.specialRequests ? `<div class="row"><span class="muted">${escapeHtml(v.specialRequests)}</span><span>${escapeHtml(booking.specialRequests)}</span></div>` : ""}
        </div>
      </div>

      <div class="panel">
        <h2>${escapeHtml(v.paymentBreakdownTitle)}</h2>
        <table>
          <tr>
            <td>${escapeHtml(v.excursionBase)} (${escapeHtml(resolved.pricingBasisLabel)})</td>
            <td class="mono right">${escapeHtml(baseDisplay)}</td>
          </tr>
          ${
            !booking.pricingSummary.isOnRequest &&
            resolved.adultUnitPrice !== null &&
            resolved.adultSubtotal !== null
              ? `<tr>
            <td class="muted">${escapeHtml(vCopy.adultsSubtotal)} (${booking.adults} × ${escapeHtml(formatPriceEur(resolved.adultUnitPrice, displayLocale))})</td>
            <td class="mono right">${escapeHtml(formatPriceEur(resolved.adultSubtotal, displayLocale))}</td>
          </tr>`
              : ""
          }
          ${
            !booking.pricingSummary.isOnRequest &&
            resolved.chargeableChildren > 0 &&
            resolved.childUnitPrice !== null &&
            resolved.childSubtotal !== null
              ? `<tr>
            <td class="muted">${escapeHtml(vCopy.childrenSubtotal)} (${resolved.chargeableChildren} × ${escapeHtml(formatPriceEur(resolved.childUnitPrice, displayLocale))})</td>
            <td class="mono right">${escapeHtml(formatPriceEur(resolved.childSubtotal, displayLocale))}</td>
          </tr>`
              : ""
          }
          ${
            resolved.childRateUnconfirmed
              ? `<tr><td colspan="2" class="muted" style="font-size: 11px;">${escapeHtml(vCopy.childRateToBeConfirmed)}</td></tr>`
              : ""
          }
          ${extrasRows}
          ${discountRowHtml}
          <tr class="total-row">
            <td>${escapeHtml(v.totalValue)}</td>
            <td class="mono right">${escapeHtml(totalDisplay)}</td>
          </tr>
          <tr>
            <td>${escapeHtml(v.paymentMode)} · ${escapeHtml(resolved.paymentModeLabel)}</td>
            <td class="right"><span class="badge">${escapeHtml(resolved.paymentStatusMeta.label)}</span></td>
          </tr>
          <tr>
            <td>${escapeHtml(v.simulatedAmount)}</td>
            <td class="mono right">${escapeHtml(amountDueDisplay)}</td>
          </tr>
          <tr>
            <td>${escapeHtml(v.remainingBalance)}</td>
            <td class="mono right">${escapeHtml(amountRemainingDisplay)}</td>
          </tr>
          ${booking.payment.transactionReference ? `<tr><td class="muted">${escapeHtml(v.demoTxnId)} · ${escapeHtml(v.issuedOn)}: ${escapeHtml(formatDateLocalized(booking.createdAt.slice(0, 10), displayLocale))}</td><td class="mono right muted">${escapeHtml(booking.payment.transactionReference)}</td></tr>` : ""}
        </table>
      </div>

      <div class="footer">
        ${supportFooterHtml}
        <p>${escapeHtml(brand.demoDisclaimer)}</p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

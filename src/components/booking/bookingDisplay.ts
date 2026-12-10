import type { BadgeTone } from "@/components/ui/Badge";
import { brandConfig } from "@/config/brand";
import { getDepartureHubMeta } from "@/config/navigation";
import { formatPrice } from "@/lib/currency";
import { formatDisplayDate } from "@/lib/utils";
import type {
  Booking,
  BookingStatus,
  PaymentMode,
  PaymentStatus,
  PickupLocation,
  PricingBasis,
} from "@/types/domain";

export const PRICING_BASIS_DISPLAY_LABELS: Record<PricingBasis, string> = {
  "per-person": "per person",
  "per-vehicle": "per vehicle (flat rate)",
  "per-group": "per group (flat rate)",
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

export function buildDownloadableVoucherHtml(
  booking: Booking,
  pickupLocation?: PickupLocation,
  durationLabel?: string,
): string {
  const cityName =
    getDepartureHubMeta(booking.departureCitySlug)?.name ??
    booking.departureCitySlug;
  const statusLabel = BOOKING_STATUS_META[booking.status].label;
  const paymentStatusLabel = PAYMENT_STATUS_META[booking.payment.status].label;
  const paymentModeLabel =
    booking.payment.mode === "deposit"
      ? `Deposit (${booking.payment.depositPercentage}%)`
      : PAYMENT_MODE_LABELS[booking.payment.mode];
  const pricingBasisLabel =
    PRICING_BASIS_DISPLAY_LABELS[booking.pricingSummary.basis];

  const configuredContacts = [
    brandConfig.supportEmail,
    brandConfig.supportPhone,
    brandConfig.whatsappNumber
      ? `WhatsApp: ${brandConfig.whatsappNumber}`
      : null,
  ].filter((value): value is string => Boolean(value));

  const supportFooterHtml =
    brandConfig.hasConfiguredContact && configuredContacts.length > 0
      ? `<p><strong>Operator Contact:</strong> ${configuredContacts
          .map(escapeHtml)
          .join(" · ")}</p>`
      : `<p><strong>Operator Contact:</strong> ${escapeHtml(
          brandConfig.demoContactNotice,
        )}</p>`;

  const extrasRows =
    booking.selectedExtras.length > 0
      ? booking.selectedExtras
          .map(
            (ex) => `
          <tr>
            <td>${escapeHtml(ex.title)} (${ex.quantity} × ${escapeHtml(
              formatPrice(ex.unitPrice, booking.pricingSummary.currency),
            )})</td>
            <td class="mono right">${escapeHtml(
              formatPrice(ex.lineTotal, booking.pricingSummary.currency),
            )}</td>
          </tr>`,
          )
          .join("")
      : `<tr><td colspan="2" class="muted">No optional extras selected</td></tr>`;

  const amountDueDisplay = booking.pricingSummary.isOnRequest
    ? "On request"
    : formatPrice(booking.payment.amountDueNow, booking.payment.currency);
  const amountRemainingDisplay = booking.pricingSummary.isOnRequest
    ? "On request"
    : formatPrice(booking.payment.amountRemaining, booking.payment.currency);
  const totalDisplay = booking.pricingSummary.isOnRequest
    ? "On request"
    : formatPrice(booking.pricingSummary.total, booking.pricingSummary.currency);
  const baseDisplay = booking.pricingSummary.isOnRequest
    ? "On request"
    : formatPrice(
        booking.pricingSummary.baseTotal,
        booking.pricingSummary.currency,
      );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(brandConfig.name)} Demo Voucher — ${escapeHtml(booking.reference)}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #F7F3EB;
      color: #242723;
      margin: 0;
      padding: 32px 16px;
      line-height: 1.55;
    }
    .voucher {
      max-width: 780px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1px solid #DCC9AA;
      border-radius: 4px;
      padding: 32px;
    }
    .watermark {
      border: 1px solid #174B63;
      background: #EEF4F6;
      color: #174B63;
      padding: 10px 14px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      margin-bottom: 24px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 1px solid #DCC9AA;
      padding-bottom: 18px;
      margin-bottom: 22px;
    }
    .brand {
      font-family: Georgia, serif;
      font-size: 24px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      margin: 0;
    }
    .subbrand {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.16em;
      color: #5A5D56;
      margin-top: 4px;
    }
    .ref-box {
      text-align: right;
    }
    .ref-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #5A5D56;
    }
    .ref-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 18px;
      font-weight: 700;
      color: #B85F41;
    }
    h1 {
      font-family: Georgia, serif;
      font-size: 22px;
      margin: 0 0 6px 0;
    }
    .badge {
      display: inline-block;
      border: 1px solid #DCC9AA;
      background: #EFE9DC;
      padding: 3px 9px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      border-radius: 2px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      margin: 22px 0;
    }
    .panel {
      background: #F7F3EB;
      border: 1px solid #DCC9AA;
      padding: 14px 16px;
      border-radius: 3px;
    }
    .panel h2 {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #174B63;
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
    .muted { color: #5A5D56; }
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
      border-bottom: 1px solid #EFE9DC;
      vertical-align: top;
      overflow-wrap: anywhere;
    }
    td.right {
      padding-left: 12px;
      white-space: nowrap;
    }
    .total-row td {
      border-top: 1px solid #DCC9AA;
      border-bottom: none;
      font-weight: 700;
      font-size: 15px;
      padding-top: 10px;
    }
    .footer {
      margin-top: 24px;
      padding-top: 14px;
      border-top: 1px solid #DCC9AA;
      font-size: 11px;
      color: #5A5D56;
    }
    @media (max-width: 600px) {
      body {
        padding: 12px;
      }
      .voucher {
        padding: 18px 16px;
      }
      .header {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
      }
      .ref-box {
        text-align: left;
      }
      .brand {
        font-size: 20px;
      }
      h1 {
        font-size: 19px;
      }
      .grid {
        grid-template-columns: 1fr;
        gap: 12px;
      }
      .row {
        flex-wrap: wrap;
        gap: 4px 12px;
      }
      td.right {
        white-space: normal;
      }
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .voucher { border: 1px solid #DCC9AA; }
    }
  </style>
</head>
<body>
  <div class="voucher">
    <div class="watermark">
      DEMO VOUCHER · SAVED IN THIS BROWSER ONLY — NO PAYMENT CHARGED &amp; NO BOOKING SENT TO THE OPERATOR
    </div>

    <div class="header">
      <div>
        <p class="brand">${escapeHtml(brandConfig.name)}</p>
        <div class="subbrand">${escapeHtml(brandConfig.operatorRegion)} Excursions · ${escapeHtml(brandConfig.legalName)}</div>
      </div>
      <div class="ref-box">
        <div class="ref-label">Booking Reference</div>
        <div class="ref-code">${escapeHtml(booking.reference)}</div>
        <div style="margin-top: 6px;"><span class="badge">${escapeHtml(statusLabel)}</span></div>
      </div>
    </div>

    <h1>${escapeHtml(booking.tourTitle)}</h1>
    <div class="muted" style="font-size: 13px;">${escapeHtml(booking.variantTitle)} · ${booking.tourType === "private" ? "Private Tier" : "Shared Group"}</div>

    <div class="grid">
      <div class="panel">
        <h2>Departure & Pickup</h2>
        <div class="row"><span class="muted">Date</span><span class="mono">${escapeHtml(formatDisplayDate(booking.date))}</span></div>
        <div class="row"><span class="muted">Departure City</span><span>${escapeHtml(cityName)}</span></div>
        <div class="row"><span class="muted">Schedule</span><span class="mono">${escapeHtml(booking.departureTime)} – ${escapeHtml(booking.returnTime)}${durationLabel ? ` (${escapeHtml(durationLabel)})` : ""}</span></div>
        ${pickupLocation ? `<div class="row"><span class="muted">Pickup Zone</span><span>${escapeHtml(pickupLocation.name)} (${escapeHtml(pickupLocation.pickupWindow)})</span></div>` : ""}
        <div class="row"><span class="muted">Hotel / Address</span><span>${escapeHtml(booking.pickupHotel)}</span></div>
      </div>

      <div class="panel">
        <h2>Lead Traveller</h2>
        <div class="row"><span class="muted">Name</span><span>${escapeHtml(booking.leadTraveller.firstName)} ${escapeHtml(booking.leadTraveller.lastName)}</span></div>
        <div class="row"><span class="muted">Email</span><span>${escapeHtml(booking.leadTraveller.email)}</span></div>
        <div class="row"><span class="muted">Phone</span><span class="mono">${escapeHtml(booking.leadTraveller.phone)}</span></div>
        <div class="row"><span class="muted">Party Size</span><span>${booking.adults} Adults${booking.children > 0 ? `, ${booking.children} Children` : ""}${booking.infants > 0 ? `, ${booking.infants} Infants` : ""}</span></div>
        ${booking.specialRequests ? `<div class="row"><span class="muted">Notes</span><span>${escapeHtml(booking.specialRequests)}</span></div>` : ""}
      </div>
    </div>

    <div class="panel">
      <h2>Pricing & Payment Summary</h2>
      <table>
        <tr>
          <td>Excursion Base (${escapeHtml(pricingBasisLabel)})</td>
          <td class="mono right">${escapeHtml(baseDisplay)}</td>
        </tr>
        ${extrasRows}
        <tr class="total-row">
          <td>Total Reservation Value</td>
          <td class="mono right">${escapeHtml(totalDisplay)}</td>
        </tr>
        <tr>
          <td>Payment Mode · ${escapeHtml(paymentModeLabel)}</td>
          <td class="right"><span class="badge">${escapeHtml(paymentStatusLabel)}</span></td>
        </tr>
        <tr>
          <td>Simulated Amount (Not Charged)</td>
          <td class="mono right">${escapeHtml(amountDueDisplay)}</td>
        </tr>
        <tr>
          <td>Balance Remaining</td>
          <td class="mono right">${escapeHtml(amountRemainingDisplay)}</td>
        </tr>
        ${booking.payment.transactionReference ? `<tr><td class="muted">Demo Transaction Ref</td><td class="mono right muted">${escapeHtml(booking.payment.transactionReference)}</td></tr>` : ""}
      </table>
    </div>

    <div class="footer">
      ${supportFooterHtml}
      <p>${escapeHtml(brandConfig.demoDisclaimer)}</p>
    </div>
  </div>
</body>
</html>`;
}

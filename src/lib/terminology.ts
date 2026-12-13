import type { BadgeTone } from "@/components/ui/Badge";
import type { ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import type {
  BookingStatus,
  PaymentMode,
  PaymentStatus,
  PricingBasis,
  TourType,
} from "@/types/domain";

export type ExperienceTier = "standard" | "vip";

export function getExperienceTierFromTourType(
  tourType: TourType,
): ExperienceTier {
  return tourType === "private" ? "vip" : "standard";
}

export function getExperienceTierLabel(
  tourType: TourType,
  locale: ActiveLocale = "en",
): string {
  const msg = getMessages(locale);
  return tourType === "private"
    ? msg.terminology.vipExperience
    : msg.terminology.standardExperience;
}

export function getOptionTierBadgeLabel(
  tourType: TourType,
  locale: ActiveLocale = "en",
): string {
  const msg = getMessages(locale);
  return tourType === "private"
    ? msg.terminology.vipOption
    : msg.terminology.standardOption;
}

export function getPricingBasisLabel(
  basis: PricingBasis,
  locale: ActiveLocale = "en",
): string {
  const msg = getMessages(locale);
  switch (basis) {
    case "per-person":
      return msg.terminology.perPerson;
    case "per-vehicle":
      return msg.terminology.flatVehicle;
    case "per-group":
      return msg.terminology.flatGroup;
    case "on-request":
      return msg.terminology.priceOnRequest;
  }
}

export function getBookingStatusMeta(
  status: BookingStatus,
  locale: ActiveLocale = "en",
): { label: string; tone: BadgeTone } {
  const s = getMessages(locale).booking.statuses;
  switch (status) {
    case "confirmed":
      return { label: s.confirmed, tone: "olive" };
    case "pending-confirmation":
      return { label: s.pendingConfirmation, tone: "mediterranean" };
    case "on-request":
      return { label: s.onRequest, tone: "mediterranean" };
    case "cancelled":
      return { label: s.cancelled, tone: "terracotta" };
    case "completed":
      return { label: s.completed, tone: "charcoal" };
  }
}

export function getPaymentStatusMeta(
  status: PaymentStatus,
  locale: ActiveLocale = "en",
): { label: string; tone: BadgeTone } {
  const p = getMessages(locale).booking.paymentStatuses;
  switch (status) {
    case "paid":
      return { label: p.paid, tone: "olive" };
    case "deposit-paid":
      return { label: p.depositPaid, tone: "olive" };
    case "pay-on-arrival":
      return { label: p.payOnArrival, tone: "mediterranean" };
    case "on-request-quote":
      return { label: p.onRequestQuote, tone: "mediterranean" };
    case "pending":
      return { label: p.pending, tone: "sand" };
    case "refunded":
      return { label: p.refunded, tone: "linen" };
    case "cancelled":
      return { label: p.cancelled, tone: "terracotta" };
  }
}

export function getPaymentModeLabel(
  mode: PaymentMode,
  locale: ActiveLocale = "en",
  depositPercentage?: number,
): string {
  const m = getMessages(locale).booking.paymentModes;
  if (mode === "deposit" && typeof depositPercentage === "number") {
    return `${m.deposit} (${depositPercentage}%)`;
  }
  switch (mode) {
    case "full":
      return m.full;
    case "deposit":
      return m.deposit;
    case "pay-later":
      return m.payLater;
  }
}

/**
 * Ensures any legacy "Private Tour / Private Option / Private Booking" strings
 * in display copy are normalized to customer-facing VIP terminology.
 */
export function normalizeVipDisplayCopy(
  text: string,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return text
      .replace(/Prywatna wycieczka/gi, "Wycieczka VIP")
      .replace(/Opcja prywatna/gi, "Opcja VIP")
      .replace(/Rezerwacja prywatna/gi, "Rezerwacja VIP")
      .replace(/Transfer prywatny/gi, "Transfer VIP");
  }
  return text
    .replace(/\bPrivate Tours?\b/gi, "VIP Experience")
    .replace(/\bPrivate Options?\b/gi, "VIP Option")
    .replace(/\bPrivate Bookings?\b/gi, "VIP Booking")
    .replace(/\bPrivate Experiences?\b/gi, "VIP Experience");
}

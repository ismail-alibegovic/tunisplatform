import type { ActiveLocale } from "@/config/locales";
import type { GuideLanguage } from "@/types/domain";
import { pickCopy } from "./catalog";

/** Languages the team guides in — shared across booking panel & checkout. */
export const CHECKOUT_GUIDE_LANGUAGES: readonly GuideLanguage[] = [
  "pl",
  "en",
  "de",
  "fr",
  "bs",
  "sr",
] as const;

const en = {
  voucher: {
    title: ["Your booking", "voucher."],
    guidingLanguageLabel: "Guiding language",
    guidingLanguageNote: "Preference — confirmed by the local team",
    adultsSubtotal: "Adults",
    childrenSubtotal: "Children 0–12",
    freeCount: "{n} free",
    travellersLabel: "Travellers",
  },
  manage: {
    title: ["Manage your", "booking."],
    guidingLanguageLabel: "Guiding language",
    adultsSubtotal: "Adults",
    childrenSubtotal: "Children 0–12",
    priceBreakdownTitle: "Price breakdown",
  },
};

export type CheckoutCopy = typeof en;

const pl: CheckoutCopy = {
  voucher: {
    title: ["Twój voucher", "rezerwacji."],
    guidingLanguageLabel: "Język przewodnika",
    guidingLanguageNote: "Preferencja — potwierdzana przez lokalny zespół",
    adultsSubtotal: "Dorośli",
    childrenSubtotal: "Dzieci 0–12 lat",
    freeCount: "{n} gratis",
    travellersLabel: "Uczestnicy",
  },
  manage: {
    title: ["Zarządzaj", "rezerwacją."],
    guidingLanguageLabel: "Język przewodnika",
    adultsSubtotal: "Dorośli",
    childrenSubtotal: "Dzieci 0–12 lat",
    priceBreakdownTitle: "Rozbicie ceny",
  },
};

export function getCheckoutCopy(locale: ActiveLocale): CheckoutCopy {
  return pickCopy(locale, en, pl, "checkout");
}

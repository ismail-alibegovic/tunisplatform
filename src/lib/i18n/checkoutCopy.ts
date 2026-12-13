import type { ActiveLocale } from "@/config/locales";
import type { GuideLanguage } from "@/types/domain";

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
  checkout: {
    title: ["Complete your", "reservation."],
    subtitle:
      "Review your excursion, party subtotals, guiding language and hotel pickup before simulated payment.",
    backToExcursion: "Back to excursion",
    demoBadge: "Demo flow · No real charges",
    guidingLanguageLabel: "Preferred guiding language",
    guidingLanguageNone: "No preference",
    guidingLanguageNote:
      "A preference — the local team confirms your guide's language with your booking.",
    guidingLanguageSummaryLabel: "Guiding language",
    adultsSubtotal: "Adults",
    childrenSubtotal: "Children",
    childRateToBeConfirmed:
      "Child rate still to be confirmed for this excursion — children are currently priced at the adult rate.",
    childFreeNote: "Children under {age} travel free",
    freeChildrenRow: "Free child allowance (under {age})",
    freeCount: "{n} free",
    subtotalBeforeDiscount: "Subtotal",
    baseExcursionTotal: "Excursion subtotal",
    perPersonNote: "Standard and VIP are priced per person.",
  },
  payment: {
    title: ["Simulated", "payment."],
    subtitle:
      "Preview full payment, 30% deposit or pay-later confirmation. Nothing is charged.",
    stepBadge: "Step 06 · Sandbox simulation",
    guidingLanguageLabel: "Guiding language",
    adultsSubtotal: "Adults",
    childrenSubtotal: "Children",
    childRateToBeConfirmed:
      "Child rate still to be confirmed — priced at the adult rate.",
    subtotalLabel: "Subtotal",
    extrasLabel: "Optional extras",
  },
  voucher: {
    title: ["Your booking", "voucher."],
    guidingLanguageLabel: "Guiding language",
    guidingLanguageNote: "Preference — confirmed by the local team",
    adultsSubtotal: "Adults",
    childrenSubtotal: "Children",
    childRateToBeConfirmed:
      "Child rate still to be confirmed for this excursion — children are charged at the adult rate.",
    freeChildrenRow: "Free child allowance (under {age})",
    freeCount: "{n} free",
    travellersLabel: "Travellers",
  },
  manage: {
    title: ["Manage your", "booking."],
    guidingLanguageLabel: "Guiding language",
    adultsSubtotal: "Adults",
    childrenSubtotal: "Children",
    childRateToBeConfirmed:
      "Child rate still to be confirmed — priced at the adult rate.",
    priceBreakdownTitle: "Price breakdown",
  },
};

export type CheckoutCopy = typeof en;

const pl: CheckoutCopy = {
  checkout: {
    title: ["Dokończ swoją", "rezerwację."],
    subtitle:
      "Sprawdź wycieczkę, podsumowanie cen dla dorosłych i dzieci, język przewodnika oraz odbiór z hotelu przed symulacją płatności.",
    backToExcursion: "Wróć do wycieczki",
    demoBadge: "Tryb podglądu · Bez opłat",
    guidingLanguageLabel: "Preferowany język przewodnika",
    guidingLanguageNone: "Bez preferencji",
    guidingLanguageNote:
      "To preferencja — lokalny zespół potwierdza język przewodnika przy rezerwacji.",
    guidingLanguageSummaryLabel: "Język przewodnika",
    adultsSubtotal: "Dorośli",
    childrenSubtotal: "Dzieci",
    childRateToBeConfirmed:
      "Cena dla dzieci dla tej wycieczki jest jeszcze do potwierdzenia — dzieci są obecnie liczone w cenie dorosłego.",
    childFreeNote: "Dzieci poniżej {age} lat podróżują bezpłatnie",
    freeChildrenRow: "Bezpłatny udział dzieci (poniżej {age} lat)",
    freeCount: "{n} gratis",
    subtotalBeforeDiscount: "Suma częściowa",
    baseExcursionTotal: "Wycieczka (razem)",
    perPersonNote: "Warianty Standard i VIP wyceniane są za osobę.",
  },
  payment: {
    title: ["Symulacja", "płatności."],
    subtitle:
      "Przetestuj pełną płatność, zaliczkę 30% lub płatność na miejscu. Żadna kwota nie zostanie pobrana.",
    stepBadge: "Krok 06 · Symulacja testowa",
    guidingLanguageLabel: "Język przewodnika",
    adultsSubtotal: "Dorośli",
    childrenSubtotal: "Dzieci",
    childRateToBeConfirmed:
      "Cena dla dzieci do potwierdzenia — policzono według stawki dla dorosłego.",
    subtotalLabel: "Suma częściowa",
    extrasLabel: "Dodatki opcjonalne",
  },
  voucher: {
    title: ["Twój voucher", "rezerwacji."],
    guidingLanguageLabel: "Język przewodnika",
    guidingLanguageNote: "Preferencja — potwierdzana przez lokalny zespół",
    adultsSubtotal: "Dorośli",
    childrenSubtotal: "Dzieci",
    childRateToBeConfirmed:
      "Cena dla dzieci dla tej wycieczki jest jeszcze do potwierdzenia — dzieci zostały policzone w cenie dorosłego.",
    freeChildrenRow: "Bezpłatny udział dzieci (poniżej {age} lat)",
    freeCount: "{n} gratis",
    travellersLabel: "Uczestnicy",
  },
  manage: {
    title: ["Zarządzaj", "rezerwacją."],
    guidingLanguageLabel: "Język przewodnika",
    adultsSubtotal: "Dorośli",
    childrenSubtotal: "Dzieci",
    childRateToBeConfirmed:
      "Cena dla dzieci do potwierdzenia — policzono według stawki dla dorosłego.",
    priceBreakdownTitle: "Rozbicie ceny",
  },
};

const BY_LOCALE: Record<ActiveLocale, CheckoutCopy> = { en, pl };

export function getCheckoutCopy(locale: ActiveLocale): CheckoutCopy {
  return BY_LOCALE[locale];
}

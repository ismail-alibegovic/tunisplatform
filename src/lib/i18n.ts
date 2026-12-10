import { ACTIVE_LOCALE, type SupportedLocale } from "@/config/locales";

export interface TranslationDictionary {
  nav: {
    excursions: string;
    collections: string;
    departures: string;
    buildTrip: string;
    customRequest: string;
    bookings: string;
    saved: string;
  };
  pricing: {
    from: string;
    perPerson: string;
    perGroup: string;
    perVehicle: string;
    onRequest: string;
    depositDueNow: string;
    remainingBalance: string;
    payLater: string;
    fullPayment: string;
  };
  availability: {
    available: string;
    unavailable: string;
    pastDate: string;
    outOfSeason: string;
    blackoutDate: string;
    dayNotOperated: string;
    instantConfirmation: string;
  };
  booking: {
    confirmed: string;
    pendingConfirmation: string;
    onRequest: string;
    cancelled: string;
    completed: string;
  };
  common: {
    adults: string;
    children: string;
    infants: string;
    departureHub: string;
    saveTour: string;
    savedTour: string;
    bookNow: string;
    requestQuote: string;
  };
}

const EN_DICTIONARY: TranslationDictionary = {
  nav: {
    excursions: "Excursions",
    collections: "Collections",
    departures: "Departure Cities",
    buildTrip: "Build Your Trip",
    customRequest: "Custom Request",
    bookings: "My Bookings",
    saved: "Saved",
  },
  pricing: {
    from: "From",
    perPerson: "per person",
    perGroup: "per group",
    perVehicle: "per vehicle",
    onRequest: "Price on request",
    depositDueNow: "Deposit due now",
    remainingBalance: "Remaining balance",
    payLater: "Pay on pickup / later",
    fullPayment: "Pay in full",
  },
  availability: {
    available: "Available for selected date",
    unavailable: "Unavailable on selected date",
    pastDate: "Please select today or a future date",
    outOfSeason: "Outside the seasonal operating window",
    blackoutDate: "Not operating on this date",
    dayNotOperated: "Does not depart on this day of the week",
    instantConfirmation: "Instant confirmation",
  },
  booking: {
    confirmed: "Confirmed",
    pendingConfirmation: "Pending Confirmation",
    onRequest: "Quote Requested",
    cancelled: "Cancelled",
    completed: "Completed",
  },
  common: {
    adults: "Adults",
    children: "Children",
    infants: "Infants",
    departureHub: "Departure city",
    saveTour: "Save",
    savedTour: "Saved",
    bookNow: "Reserve excursion",
    requestQuote: "Request private quote",
  },
};

/**
 * Locale registry ready for progressive expansion (`pl`, `bs`, `fr`, `de`, `it`).
 * Unpopulated keys safely fall back to English (`en`).
 */
const PARTIAL_DICTIONARIES: Partial<
  Record<SupportedLocale, Partial<TranslationDictionary>>
> = {
  en: EN_DICTIONARY,
  pl: {},
  bs: {},
  fr: {},
  de: {},
  it: {},
};

export function getDictionary(
  locale: SupportedLocale = ACTIVE_LOCALE,
): TranslationDictionary {
  const override = PARTIAL_DICTIONARIES[locale];
  if (!override || locale === "en") return EN_DICTIONARY;
  return {
    nav: { ...EN_DICTIONARY.nav, ...override.nav },
    pricing: { ...EN_DICTIONARY.pricing, ...override.pricing },
    availability: { ...EN_DICTIONARY.availability, ...override.availability },
    booking: { ...EN_DICTIONARY.booking, ...override.booking },
    common: { ...EN_DICTIONARY.common, ...override.common },
  };
}

export function t(
  path: string,
  locale: SupportedLocale = ACTIVE_LOCALE,
): string {
  const dict = getDictionary(locale);
  const parts = path.split(".");
  let cursor: unknown = dict;
  for (const part of parts) {
    if (cursor && typeof cursor === "object" && part in cursor) {
      cursor = (cursor as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof cursor === "string" ? cursor : path;
}

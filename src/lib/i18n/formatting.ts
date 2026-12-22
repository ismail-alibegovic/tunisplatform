import { HALF_DAY_MAX_HOURS } from "@/lib/dayline";
import { type ActiveLocale, LOCALE_REGISTRY } from "@/config/locales";
import type { DateValidationResult } from "@/lib/availability";
import { parseIsoDate } from "@/lib/utils";
import type { Season, SeasonFilter, Tour } from "@/types/domain";
import { enMessages } from "./messages.en";
import { plMessages } from "./messages.pl";
import { pickCopy, tx } from "@/lib/i18n/catalog";

function getMessagesForLocale(locale: ActiveLocale) {
  return pickCopy(locale, enMessages, plMessages, "messages");
}

/**
 * Formats an ISO YYYY-MM-DD date string using Intl.DateTimeFormat for the active locale.
 */
export function formatDateLocalized(
  isoDate: string,
  locale: ActiveLocale = "en",
  options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  },
): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;
  const intlLocale = LOCALE_REGISTRY[locale]?.intlLocale ?? "en-GB";
  return new Intl.DateTimeFormat(intlLocale, options).format(parsed);
}

/**
 * Formats EUR prices cleanly without converting EUR to PLN.
 * Keeps € currency across both EN and PL views as required.
 */
export function formatPriceEur(
  amount: number | null | undefined,
  locale: ActiveLocale = "en",
  options: {
    showDecimals?: boolean;
    onRequestLabel?: string;
  } = {},
): string {
  const msg = getMessagesForLocale(locale);
  const { showDecimals, onRequestLabel = msg.terminology.priceOnRequest } =
    options;

  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return onRequestLabel;
  }

  const hasFraction = Math.abs(amount % 1) > 0.001;
  const useDecimals = showDecimals ?? hasFraction;
  const intlLocale = locale === "en" ? "en-IE" : LOCALE_REGISTRY[locale].intlLocale;

  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: useDecimals ? 2 : 0,
    maximumFractionDigits: useDecimals ? 2 : 0,
  }).format(amount);
}

/**
 * Standard Polish pluralization helper (1 -> one, 2-4 -> few except 12-14, else -> many).
 */
export function pluralizePl(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const abs = Math.abs(Math.trunc(count));
  if (abs === 1) return one;
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return few;
  }
  return many;
}

export function pluralizeEn(
  count: number,
  one: string,
  many: string,
): string {
  return Math.abs(Math.trunc(count)) === 1 ? one : many;
}

export function formatAdultsCount(
  count: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${count} ${pluralizePl(count, "osoba dorosła", "osoby dorosłe", "osób dorosłych")}`;
  }
  if (locale === "en") return `${count} ${pluralizeEn(count, "Adult", "Adults")}`;
  return tx(locale, "{0, plural, one {# Adult} other {# Adults}}", undefined, count);
}

export function formatChildrenCount(
  count: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${count} ${pluralizePl(count, "dziecko", "dzieci", "dzieci")}`;
  }
  if (locale === "en") return `${count} ${pluralizeEn(count, "Child", "Children")}`;
  return tx(locale, "{0, plural, one {# Child} other {# Children}}", undefined, count);
}

export function formatInfantsCount(
  count: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${count} ${pluralizePl(count, "niemowlę", "niemowlęta", "niemowląt")}`;
  }
  if (locale === "en") return `${count} ${pluralizeEn(count, "Infant", "Infants")}`;
  return tx(locale, "{0, plural, one {# Infant} other {# Infants}}", undefined, count);
}

export function formatToursCount(
  count: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${count} ${pluralizePl(count, "wycieczka", "wycieczki", "wycieczek")}`;
  }
  if (locale === "en") return `${count} ${pluralizeEn(count, "excursion", "excursions")}`;
  return tx(locale, "{0, plural, one {# excursion} other {# excursions}}", undefined, count);
}

export function formatHoursCount(
  hours: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    if (!Number.isInteger(hours)) {
      return `${hours.toString().replace(".", ",")} godz.`;
    }
    return `${hours} ${pluralizePl(hours, "godzina", "godziny", "godzin")}`;
  }
  if (locale === "en") return `${hours} ${pluralizeEn(hours, "hour", "hours")}`;
  return tx(locale, "{0, plural, one {# hour} other {# hours}}", undefined, hours);
}

export function formatDaysCount(
  days: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${days} ${pluralizePl(days, "dzień", "dni", "dni")}`;
  }
  if (locale === "en") return `${days} ${pluralizeEn(days, "day", "days")}`;
  return tx(locale, "{0, plural, one {# day} other {# days}}", undefined, days);
}

export function formatNightsCount(
  nights: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${nights} ${pluralizePl(nights, "noc", "noce", "nocy")}`;
  }
  if (locale === "en") return `${nights} ${pluralizeEn(nights, "night", "nights")}`;
  return tx(locale, "{0, plural, one {# night} other {# nights}}", undefined, nights);
}

export function formatStopsCount(
  stops: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${stops} ${pluralizePl(stops, "przystanek", "przystanki", "przystanków")}`;
  }
  if (locale === "en") return `${stops} ${pluralizeEn(stops, "stop", "stops")}`;
  return tx(locale, "{0, plural, one {# stop} other {# stops}}", undefined, stops);
}

export function formatPartySummary(
  adults: number,
  children: number,
  infants: number,
  locale: ActiveLocale = "en",
): string {
  const parts = [formatAdultsCount(adults, locale)];
  if (children > 0) parts.push(formatChildrenCount(children, locale));
  if (infants > 0) parts.push(formatInfantsCount(infants, locale));
  return parts.join(", ");
}

export function formatDurationLocalized(
  hours: number,
  days = 1,
  locale: ActiveLocale = "en",
): string {
  if (days >= 2) {
    const nights = days - 1;
    return `${formatDaysCount(days, locale)} · ${formatNightsCount(nights, locale)}`;
  }
  // "About" needs no minutes: a full day is told to the nearest half hour.
  const about = Math.round(hours * 2) / 2;
  if (locale === "pl") {
    if (hours >= 8) {
      return `Cały dzień · ~${about.toString().replace(".", ",")} godz.`;
    }
    if (Number.isInteger(hours)) {
      return `${hours} godz.`;
    }
    const whole = Math.floor(hours);
    const mins = Math.round((hours - whole) * 60);
    return `${whole} godz. ${mins} min`;
  }
  if (locale !== "en") {
    const number = new Intl.NumberFormat(LOCALE_REGISTRY[locale].intlLocale, { maximumFractionDigits: 1 });
    if (hours >= 8) return tx(locale, "Full day · ~{0}h", undefined, number.format(about));
    if (Number.isInteger(hours)) return tx(locale, "{0}h", undefined, hours);
    const whole = Math.floor(hours);
    return tx(locale, "{0}h {1}m", undefined, whole, Math.round((hours - whole) * 60));
  }
  if (hours >= 8) {
    return `Full day · ~${about}h`;
  }
  if (Number.isInteger(hours)) {
    return `${hours}h`;
  }
  const wholeHours = Math.floor(hours);
  const mins = Math.round((hours - wholeHours) * 60);
  return `${wholeHours}h ${mins}m`;
}

export function formatDurationBadge(
  tour: Pick<Tour, "durationHours" | "durationDays"> &
    Partial<Pick<Tour, "category">>,
  locale: ActiveLocale = "en",
): string {
  if (tour.durationDays >= 3) {
    return formatDaysCount(tour.durationDays, locale);
  }
  if (tour.durationDays === 2) {
    if (tour.category && tour.category !== "sahara-desert") {
      return formatDaysCount(2, locale);
    }
    return tx(locale, "Two-Day Sahara", "Dwudniowa Sahara");
  }
  if (tour.durationHours <= 3) {
    return tx(locale, "1–3 Hours", "1–3 godziny");
  }
  if (tour.durationHours <= HALF_DAY_MAX_HOURS) {
    return tx(locale, "Half Day", "Pół dnia");
  }
  return tx(locale, "Full Day", "Cały dzień");
}

/**
 * Normalizes `(+1 day)` .. `(+13 days)` suffixes inside returnTime strings for Polish views.
 */
export function formatReturnDayOffset(
  returnTime: string,
  locale: ActiveLocale = "en",
): string {
  if (locale === "en") return returnTime;
  return returnTime.replace(/\(\+(\d+)\s*days?\)/gi, (_, rawDays: string) => {
    const n = Number(rawDays);
    return `(+${formatDaysCount(n, locale)})`;
  });
}

export function formatChildDiscountLabel(
  locale: ActiveLocale = "en",
  maxAge = 12,
): string {
  return tx(locale, "Children up to {0}: half price", "Dzieci do {0} lat: połowa ceny", maxAge);
}

export function formatMinutesLocalized(
  minutes: number,
  locale: ActiveLocale = "en",
): string {
  if (minutes <= 0) {
    return tx(locale, "Quick stop", "Krótki postój");
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === "pl") {
    return m === 0 ? `${h} godz.` : `${h} godz. ${m} min`;
  }
  if (locale !== "en") return m === 0 ? tx(locale, "{0}h", undefined, h) : tx(locale, "{0}h {1}m", undefined, h, m);
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatSeasonLabel(
  season: Season | SeasonFilter,
  locale: ActiveLocale = "en",
  short = false,
): string {
  const msg = getMessagesForLocale(locale);
  return short ? msg.availability.seasonShort[season] : msg.availability.seasons[season];
}

/** The circuit-season refusal in the page language. */
export function circuitSeasonReason(
  violation: "starts-out-of-season" | "ends-out-of-season",
  locale: ActiveLocale = "en",
): string {
  return violation === "ends-out-of-season"
    ? tx(
        locale,
        "Circuits run from November to April only, and this date would end the circuit after 30 April.",
        "Objazdy odbywają się wyłącznie od listopada do kwietnia, a przy tej dacie objazd kończyłby się po 30 kwietnia.",
      )
    : tx(
        locale,
        "Circuits run from November to April only.",
        "Objazdy odbywają się wyłącznie od listopada do kwietnia.",
      );
}

/** Why a trip with a camp night is refused, in the page language. */
export function campSeasonReason(
  violation: "starts-out-of-season" | "ends-out-of-season",
  locale: ActiveLocale = "en",
): string {
  return violation === "ends-out-of-season"
    ? tx(
        locale,
        "Nights in a desert camp are available from December to March only, and this trip would end after 31 March.",
        "Noclegi w obozie na pustyni są dostępne tylko od grudnia do marca, a ta wycieczka kończyłaby się po 31 marca.",
      )
    : tx(
        locale,
        "Nights in a desert camp are available from December to March only.",
        "Noclegi w obozie na pustyni są dostępne tylko od grudnia do marca.",
      );
}

/** Circuits: who arranges pickup and the day's timings. */
export function guidePickupText(locale: ActiveLocale = "en"): string {
  return tx(
    locale,
    "Pickup arrangements and daily timings will be coordinated directly with your guide.",
    "Szczegóły odbioru i godziny poszczególnych dni ustalisz bezpośrednio ze swoim przewodnikiem.",
  );
}

/** Circuits: meals included stay as listed; when and where lunch is taken is agreed on the road. */
export function guideMealsText(locale: ActiveLocale = "en"): string {
  return tx(
    locale,
    "Meal arrangements and lunch stops will be discussed with your guide.",
    "Posiłki i przerwy na obiad omówisz ze swoim przewodnikiem.",
  );
}

/** The short season label every circuit carries; with a camp night the season is shorter. */
export function circuitSeasonLabel(locale: ActiveLocale = "en", campNight = false): string {
  if (campNight) return tx(locale, "Available December–March", "Dostępne od grudnia do marca");
  return tx(locale, "Available November–April", "Dostępne od listopada do kwietnia");
}

export function localizeAvailabilityResult(
  result: DateValidationResult,
  locale: ActiveLocale = "en",
  date?: string,
): DateValidationResult {
  if (locale === "en") return result;

  const msg = getMessagesForLocale(locale).availability;

  let statusLabel = msg.available;
  if (result.status === "out-of-season") statusLabel = msg.outOfSeason;
  else if (result.status === "no-scheduled-departure") statusLabel = msg.dayNotOperated;
  else if (result.status === "on-request") statusLabel = msg.onRequest;
  else if (result.status === "to-be-confirmed") statusLabel = msg.toBeConfirmed;
  else if (result.status === "sold-out") statusLabel = msg.soldOut;

  let reason = result.reason;
  if (!result.available && result.code) {
    switch (result.code) {
      case "INVALID_DATE":
        reason = msg.invalidDate;
        break;
      case "PAST_DATE":
        reason = msg.pastDate;
        break;
      case "OUT_OF_SEASON":
        reason = result.campSeason
          ? campSeasonReason(result.campSeason, locale)
          : result.circuitSeason
          ? circuitSeasonReason(result.circuitSeason, locale)
          : date
          ? tx(
              locale,
              "This excursion does not run in this season ({0}).",
              "Wycieczka nie kursuje w tym sezonie ({0}).",
              formatDateLocalized(date, locale),
            )
          : msg.outOfSeason;
        break;
      case "BLACKOUT_DATE":
        reason = msg.blackoutDate;
        break;
      case "DAY_OF_WEEK_UNAVAILABLE":
        reason = msg.dayNotOperated;
        break;
      case "MIN_ADVANCE_NOT_MET":
        reason = msg.minAdvanceNotMet;
        break;
      case "MAX_ADVANCE_EXCEEDED":
        reason = msg.maxAdvanceExceeded;
        break;
      case "CITY_NOT_SUPPORTED":
        reason = msg.cityNotSupported;
        break;
      case "SOLD_OUT":
        reason = msg.soldOut;
        break;
    }
  }

  return {
    ...result,
    statusLabel,
    reason,
  };
}

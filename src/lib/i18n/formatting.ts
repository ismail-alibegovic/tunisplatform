import { HALF_DAY_MAX_HOURS } from "@/lib/dayline";
import { type ActiveLocale, LOCALE_REGISTRY } from "@/config/locales";
import type { DateValidationResult } from "@/lib/availability";
import { parseIsoDate } from "@/lib/utils";
import type { Season, SeasonFilter, Tour } from "@/types/domain";
import { enMessages } from "./messages.en";
import { plMessages } from "./messages.pl";

function getMessagesForLocale(locale: ActiveLocale) {
  return locale === "pl" ? plMessages : enMessages;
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
  const intlLocale = locale === "pl" ? "pl-PL" : "en-IE";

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
  return `${count} ${pluralizeEn(count, "Adult", "Adults")}`;
}

export function formatChildrenCount(
  count: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${count} ${pluralizePl(count, "dziecko", "dzieci", "dzieci")}`;
  }
  return `${count} ${pluralizeEn(count, "Child", "Children")}`;
}

export function formatInfantsCount(
  count: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${count} ${pluralizePl(count, "niemowlę", "niemowlęta", "niemowląt")}`;
  }
  return `${count} ${pluralizeEn(count, "Infant", "Infants")}`;
}

export function formatToursCount(
  count: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${count} ${pluralizePl(count, "wycieczka", "wycieczki", "wycieczek")}`;
  }
  return `${count} ${pluralizeEn(count, "excursion", "excursions")}`;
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
  return `${hours} ${pluralizeEn(hours, "hour", "hours")}`;
}

export function formatDaysCount(
  days: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${days} ${pluralizePl(days, "dzień", "dni", "dni")}`;
  }
  return `${days} ${pluralizeEn(days, "day", "days")}`;
}

export function formatNightsCount(
  nights: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${nights} ${pluralizePl(nights, "noc", "noce", "nocy")}`;
  }
  return `${nights} ${pluralizeEn(nights, "night", "nights")}`;
}

export function formatStopsCount(
  stops: number,
  locale: ActiveLocale = "en",
): string {
  if (locale === "pl") {
    return `${stops} ${pluralizePl(stops, "przystanek", "przystanki", "przystanków")}`;
  }
  return `${stops} ${pluralizeEn(stops, "stop", "stops")}`;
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
    return locale === "pl" ? "Dwudniowa Sahara" : "Two-Day Sahara";
  }
  if (tour.durationHours <= 3) {
    return locale === "pl" ? "1–3 godziny" : "1–3 Hours";
  }
  if (tour.durationHours <= HALF_DAY_MAX_HOURS) {
    return locale === "pl" ? "Pół dnia" : "Half Day";
  }
  return locale === "pl" ? "Cały dzień" : "Full Day";
}

/**
 * Normalizes `(+1 day)` .. `(+13 days)` suffixes inside returnTime strings for Polish views.
 */
export function formatReturnDayOffset(
  returnTime: string,
  locale: ActiveLocale = "en",
): string {
  if (locale !== "pl") return returnTime;
  return returnTime.replace(/\(\+(\d+)\s*days?\)/gi, (_, rawDays: string) => {
    const n = Number(rawDays);
    return `(+${formatDaysCount(n, "pl")})`;
  });
}

export function formatChildDiscountLabel(
  locale: ActiveLocale = "en",
  maxAge = 12,
): string {
  return locale === "pl"
    ? `Dzieci do ${maxAge} lat: cena w wycenie`
    : `Children up to ${maxAge}: rate with your quote`;
}

export function formatMinutesLocalized(
  minutes: number,
  locale: ActiveLocale = "en",
): string {
  if (minutes <= 0) {
    return locale === "pl" ? "Krótki postój" : "Quick stop";
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === "pl") {
    return m === 0 ? `${h} godz.` : `${h} godz. ${m} min`;
  }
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

export function localizeAvailabilityResult(
  result: DateValidationResult,
  locale: ActiveLocale = "en",
  date?: string,
): DateValidationResult {
  if (locale === "en") return result;

  const msg = plMessages.availability;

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
        reason = date
          ? `Wycieczka nie kursuje w tym sezonie (${formatDateLocalized(date, "pl")}).`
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

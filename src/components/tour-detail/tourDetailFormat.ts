import type { ActiveLocale } from "@/config/locales";
import { getSeasonShortLabel } from "@/lib/availability";
import { formatDaysCount, formatNightsCount } from "@/lib/i18n/formatting";
import type {
  ConfirmationStatus,
  Season,
  Tour,
  TourDepartureOption,
  WeatherDependencyLevel,
} from "@/types/domain";

const CANONICAL_SEASON_ORDER: readonly Season[] = [
  "spring",
  "summer",
  "autumn",
  "winter",
];

const SHORT_MONTH_NAMES_BY_LOCALE: Record<ActiveLocale, readonly string[]> = {
  en: [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ],
  pl: [
    "sty",
    "lut",
    "mar",
    "kwi",
    "maj",
    "cze",
    "lip",
    "sie",
    "wrz",
    "paź",
    "lis",
    "gru",
  ],
};

export const ILLUSTRATIVE_SEASONAL_NOTICE =
  "Illustrative seasonal availability — subject to operator confirmation.";

export const UNCONFIRMED_CANCELLATION_NOTICE =
  "Cancellation terms are confirmed by the operator prior to booking.";

export function getIllustrativeSeasonalNotice(
  locale: ActiveLocale = "en",
): string {
  return locale === "pl"
    ? "Orientacyjna dostępność sezonowa — wymaga potwierdzenia przez lokalnego organizatora."
    : ILLUSTRATIVE_SEASONAL_NOTICE;
}

export function getUnconfirmedCancellationNotice(
  locale: ActiveLocale = "en",
): string {
  return locale === "pl"
    ? "Warunki anulacji są potwierdzane przez organizatora przed dokonaniem rezerwacji."
    : UNCONFIRMED_CANCELLATION_NOTICE;
}

/**
 * Normalizes "+1 day" / "+2 days" suffixes inside returnTime strings for Polish views.
 */
export function formatReturnTime(
  returnTime: string,
  locale: ActiveLocale = "en",
): string {
  if (locale !== "pl") return returnTime;
  return returnTime
    .replace(/\(\+1 day\)/gi, "(+1 dzień)")
    .replace(/\(\+2 days\)/gi, "(+2 dni)");
}

/**
 * Computes a duration label strictly aligned with the active departure option's
 * schedule (durationDays & durationHours) so duration and departure/return
 * times always match when switching departure cities.
 */
export function formatActiveDuration(
  tour: Pick<Tour, "durationLabel" | "durationHours" | "durationDays">,
  activeOption: Pick<TourDepartureOption, "schedule">,
  locale: ActiveLocale = "en",
): string {
  const { durationDays, durationHours } = activeOption.schedule;

  if (durationDays >= 2) {
    const nights = durationDays - 1;
    return `${formatDaysCount(durationDays, locale)} / ${formatNightsCount(nights, locale)}`;
  }

  if (
    tour.durationLabel &&
    Math.abs(durationHours - tour.durationHours) < 0.01
  ) {
    return tour.durationLabel;
  }

  const wholeHours = Math.floor(durationHours);
  const mins = Math.round((durationHours - wholeHours) * 60);
  const adjustedHours = mins === 60 ? wholeHours + 1 : wholeHours;
  const adjustedMins = mins === 60 ? 0 : mins;

  if (locale === "pl") {
    const timePart =
      adjustedMins > 0
        ? `${adjustedHours} godz. ${adjustedMins} min`
        : `${adjustedHours} godz.`;
    const band =
      durationHours >= 6.5
        ? "Cały dzień"
        : durationHours >= 3.5
          ? "Pół dnia"
          : "Krótka wycieczka";
    return `${band} · ${timePart}`;
  }

  const timePart =
    adjustedMins > 0 ? `${adjustedHours}h ${adjustedMins}m` : `${adjustedHours}h`;

  const band =
    durationHours >= 6.5
      ? "Full-Day"
      : durationHours >= 3.5
        ? "Half-Day"
        : "Short";

  return `${band} · ${timePart}`;
}

/**
 * Formats a list of operating months (1–12) into a concise human-readable range
 * such as "May–Oct" / "maj–paź" or "Jan–Dec" / "sty–gru".
 */
export function formatOperatingMonths(
  months?: number[],
  locale: ActiveLocale = "en",
): string | null {
  if (!months || months.length === 0) return null;

  const shortMonthNames = SHORT_MONTH_NAMES_BY_LOCALE[locale];
  const uniqueSorted = Array.from(
    new Set(months.filter((m) => Number.isInteger(m) && m >= 1 && m <= 12)),
  ).sort((a, b) => a - b);

  if (uniqueSorted.length === 0) return null;
  if (uniqueSorted.length === 12) {
    return `${shortMonthNames[0]}–${shortMonthNames[11]}`;
  }

  const ranges: string[] = [];
  let start = uniqueSorted[0];
  let prev = uniqueSorted[0];

  for (let i = 1; i < uniqueSorted.length; i += 1) {
    const curr = uniqueSorted[i];
    if (curr === prev + 1) {
      prev = curr;
    } else {
      ranges.push(
        start === prev
          ? shortMonthNames[start - 1]
          : `${shortMonthNames[start - 1]}–${shortMonthNames[prev - 1]}`,
      );
      start = curr;
      prev = curr;
    }
  }

  ranges.push(
    start === prev
      ? shortMonthNames[start - 1]
      : `${shortMonthNames[start - 1]}–${shortMonthNames[prev - 1]}`,
  );

  return ranges.join(", ");
}

/**
 * Formats a list of seasons in natural calendar progression.
 */
export function formatSeasonList(
  seasons: Season[],
  options: { condenseAll?: boolean; locale?: ActiveLocale } = {},
): string {
  const locale = options.locale ?? "en";
  const unique = CANONICAL_SEASON_ORDER.filter((s) => seasons.includes(s));
  if (unique.length === 0) {
    return locale === "pl" ? "Sezonowo" : "Seasonal";
  }
  if (unique.length === 4 && options.condenseAll) {
    return locale === "pl"
      ? "Cały rok (wszystkie 4 pory roku)"
      : "Year-round (all 4 seasons)";
  }
  return unique.map((s) => getSeasonShortLabel(s, locale)).join(", ");
}

export function getEffectiveSeasonsAndMonths(
  tour: Pick<Tour, "availableSeasons" | "operatingMonths">,
  activeOption: Pick<TourDepartureOption, "availability">,
): {
  availableSeasons: Season[];
  operatingMonths?: number[];
  isYearRound: boolean;
} {
  const availableSeasons =
    activeOption.availability.availableSeasons ?? tour.availableSeasons;
  const operatingMonths =
    activeOption.availability.operatingMonths ?? tour.operatingMonths;
  const isYearRound =
    availableSeasons.length === 4 &&
    (!operatingMonths || operatingMonths.length === 12);

  return {
    availableSeasons,
    operatingMonths,
    isYearRound,
  };
}

export function getWeatherDependencyMeta(
  level: WeatherDependencyLevel,
  locale: ActiveLocale = "en",
): {
  label: string;
  shortLabel: string;
  toneClass: string;
} {
  if (locale === "pl") {
    switch (level) {
      case "high":
        return {
          label: "Wysoka zależność od pogody",
          shortLabel: "Wysoka (pogoda i warunki morskie)",
          toneClass:
            "border-terracotta/40 bg-terracotta/10 text-terracotta-hover",
        };
      case "moderate":
        return {
          label: "Umiarkowana zależność od pogody",
          shortLabel: "Umiarkowana",
          toneClass:
            "border-mediterranean/35 bg-mediterranean/10 text-mediterranean",
        };
      case "low":
      default:
        return {
          label: "Niska zależność od pogody",
          shortLabel: "Niska",
          toneClass: "border-olive/35 bg-olive/10 text-olive",
        };
    }
  }

  switch (level) {
    case "high":
      return {
        label: "High weather dependency",
        shortLabel: "High (weather & sea sensitive)",
        toneClass: "border-terracotta/40 bg-terracotta/10 text-terracotta-hover",
      };
    case "moderate":
      return {
        label: "Moderate weather dependency",
        shortLabel: "Moderate",
        toneClass:
          "border-mediterranean/35 bg-mediterranean/10 text-mediterranean",
      };
    case "low":
    default:
      return {
        label: "Low weather dependency",
        shortLabel: "Low",
        toneClass: "border-olive/35 bg-olive/10 text-olive",
      };
  }
}

export function getCancellationSummary(
  tour: Pick<Tour, "confirmationStatus" | "cancellationPolicy">,
  locale: ActiveLocale = "en",
): string {
  if (tour.confirmationStatus === "sample-unconfirmed") {
    return getUnconfirmedCancellationNotice(locale);
  }
  const trimmed = tour.cancellationPolicy?.trim();
  return trimmed && trimmed.length > 0
    ? trimmed
    : getUnconfirmedCancellationNotice(locale);
}

export function getConfirmationBadgeMeta(
  status: ConfirmationStatus,
  locale: ActiveLocale = "en",
): {
  label: string;
  shortLabel: string;
  toneClass: string;
} {
  if (locale === "pl") {
    switch (status) {
      case "sample-unconfirmed":
        return {
          label: "Program przykładowy · Wymaga potwierdzenia organizatora",
          shortLabel: "Przykładowy · Do potwierdzenia",
          toneClass:
            "border-mediterranean/35 bg-mediterranean/10 text-mediterranean",
        };
      case "operator-confirmed":
        return {
          label: "Potwierdzone przez organizatora",
          shortLabel: "Potwierdzona trasa",
          toneClass: "border-olive/35 bg-olive/10 text-olive",
        };
      case "demo-illustrative":
      default:
        return {
          label: "Orientacyjny harmonogram i cennik",
          shortLabel: "Podgląd orientacyjny",
          toneClass: "border-sand bg-linen text-slate",
        };
    }
  }

  switch (status) {
    case "sample-unconfirmed":
      return {
        label: "Sample itinerary · Operator confirmation required",
        shortLabel: "Sample · To be confirmed",
        toneClass:
          "border-mediterranean/35 bg-mediterranean/10 text-mediterranean",
      };
    case "operator-confirmed":
      return {
        label: "Operator confirmed",
        shortLabel: "Operator confirmed",
        toneClass: "border-olive/35 bg-olive/10 text-olive",
      };
    case "demo-illustrative":
    default:
      return {
        label: "Illustrative schedule & pricing",
        shortLabel: "Illustrative preview",
        toneClass: "border-sand bg-linen text-slate",
      };
  }
}

const LANGUAGE_MAP: Record<string, { en: string; pl: string }> = {
  english: { en: "English", pl: "angielski" },
  angielski: { en: "English", pl: "angielski" },
  french: { en: "French", pl: "francuski" },
  francuski: { en: "French", pl: "francuski" },
  german: { en: "German", pl: "niemiecki" },
  niemiecki: { en: "German", pl: "niemiecki" },
  polish: { en: "Polish", pl: "polski" },
  polski: { en: "Polish", pl: "polski" },
  italian: { en: "Italian", pl: "włoski" },
  włoski: { en: "Italian", pl: "włoski" },
  spanish: { en: "Spanish", pl: "hiszpański" },
  hiszpański: { en: "Spanish", pl: "hiszpański" },
  arabic: { en: "Arabic", pl: "arabski" },
  arabski: { en: "Arabic", pl: "arabski" },
};

/**
 * Localizes and deduplicates guide language names across EN/PL overlays.
 */
export function localizeGuideLanguages(
  languages: string[],
  locale: ActiveLocale = "en",
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of languages) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const mapped = LANGUAGE_MAP[trimmed.toLowerCase()];
    const display = mapped ? mapped[locale] : trimmed;
    const dedupeKey = display.toLowerCase();
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      result.push(display);
    }
  }

  return result;
}

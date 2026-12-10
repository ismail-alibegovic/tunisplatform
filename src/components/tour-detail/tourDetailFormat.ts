import { getSeasonShortLabel } from "@/lib/availability";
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

const SHORT_MONTH_NAMES = [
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
] as const;

export const ILLUSTRATIVE_SEASONAL_NOTICE =
  "Illustrative seasonal availability — subject to operator confirmation.";

export const UNCONFIRMED_CANCELLATION_NOTICE =
  "Cancellation terms are confirmed by the operator prior to booking.";

/**
 * Computes a duration label strictly aligned with the active departure option's
 * schedule (durationDays & durationHours) so duration and departure/return
 * times always match when switching departure cities.
 */
export function formatActiveDuration(
  tour: Pick<Tour, "durationLabel" | "durationHours" | "durationDays">,
  activeOption: Pick<TourDepartureOption, "schedule">,
): string {
  const { durationDays, durationHours } = activeOption.schedule;

  if (durationDays >= 2) {
    const nights = durationDays - 1;
    return `${durationDays} Days / ${nights} Night${nights > 1 ? "s" : ""}`;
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
 * such as "May–Oct" or "Jan–Dec".
 */
export function formatOperatingMonths(months?: number[]): string | null {
  if (!months || months.length === 0) return null;

  const uniqueSorted = Array.from(
    new Set(months.filter((m) => Number.isInteger(m) && m >= 1 && m <= 12)),
  ).sort((a, b) => a - b);

  if (uniqueSorted.length === 0) return null;
  if (uniqueSorted.length === 12) return "Jan–Dec";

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
          ? SHORT_MONTH_NAMES[start - 1]
          : `${SHORT_MONTH_NAMES[start - 1]}–${SHORT_MONTH_NAMES[prev - 1]}`,
      );
      start = curr;
      prev = curr;
    }
  }

  ranges.push(
    start === prev
      ? SHORT_MONTH_NAMES[start - 1]
      : `${SHORT_MONTH_NAMES[start - 1]}–${SHORT_MONTH_NAMES[prev - 1]}`,
  );

  return ranges.join(", ");
}

/**
 * Formats a list of seasons in natural calendar progression.
 */
export function formatSeasonList(
  seasons: Season[],
  options: { condenseAll?: boolean } = {},
): string {
  const unique = CANONICAL_SEASON_ORDER.filter((s) => seasons.includes(s));
  if (unique.length === 0) return "Seasonal";
  if (unique.length === 4 && options.condenseAll) {
    return "Year-round (all 4 seasons)";
  }
  return unique.map((s) => getSeasonShortLabel(s)).join(", ");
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

export function getWeatherDependencyMeta(level: WeatherDependencyLevel): {
  label: string;
  shortLabel: string;
  toneClass: string;
} {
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
        toneClass: "border-mediterranean/35 bg-mediterranean/10 text-mediterranean",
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
): string {
  if (tour.confirmationStatus === "sample-unconfirmed") {
    return UNCONFIRMED_CANCELLATION_NOTICE;
  }
  const trimmed = tour.cancellationPolicy?.trim();
  return trimmed && trimmed.length > 0
    ? trimmed
    : UNCONFIRMED_CANCELLATION_NOTICE;
}

export function getConfirmationBadgeMeta(status: ConfirmationStatus): {
  label: string;
  shortLabel: string;
  toneClass: string;
} {
  switch (status) {
    case "sample-unconfirmed":
      return {
        label: "Sample itinerary · Operator confirmation required",
        shortLabel: "Sample · To be confirmed",
        toneClass: "border-mediterranean/35 bg-mediterranean/10 text-mediterranean",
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

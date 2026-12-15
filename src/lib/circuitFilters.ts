import type { CircuitSummary } from "@/components/journeys/CircuitCard";
import { getRecommendedSeasonsForMonth } from "@/lib/availability";
import { CIRCUIT_THEMES, type CircuitTheme } from "@/lib/circuitView";

export const CIRCUIT_SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type CircuitSeason = (typeof CIRCUIT_SEASONS)[number];

export interface CircuitFilters {
  days: number | null;
  /** Recommended season; a marketing guide, not an operating rule. */
  season: CircuitSeason | null;
  theme: CircuitTheme | null;
  format: "standard" | "vip" | null;
  price: "priced" | "on-request" | null;
  /** A travel date: keeps routes whose proposed months include it. */
  date: string;
}

export const NO_CIRCUIT_FILTERS: CircuitFilters = {
  days: null,
  season: null,
  theme: null,
  format: null,
  price: null,
  date: "",
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Only the lengths some route has, so no choice leads to an empty list. */
export function getCircuitLengths(circuits: CircuitSummary[]): number[] {
  return [...new Set(circuits.map((c) => c.days))].sort((a, b) => a - b);
}

function seasonsOfDate(date: string): string[] {
  return ISO_DATE.test(date)
    ? getRecommendedSeasonsForMonth(Number(date.slice(5, 7)))
    : [];
}

/** Whether a date falls in a route's best season, its other months, or neither. */
export function getCircuitDateFit(
  circuit: CircuitSummary,
  date: string,
): "best" | "runs" | "closed" | null {
  if (!ISO_DATE.test(date)) return null;
  if (!circuit.operatingMonths.includes(Number(date.slice(5, 7)))) return "closed";
  return seasonsOfDate(date).some((s) =>
    circuit.recommendedSeasons.includes(s as CircuitSummary["recommendedSeasons"][number]),
  )
    ? "best"
    : "runs";
}

function bestIn(circuit: CircuitSummary, season: CircuitSeason): boolean {
  return circuit.recommendedSeasons.some(
    (s) => s === season || (season === "summer" && s === "peak-summer"),
  );
}

export function filterCircuits(
  circuits: CircuitSummary[],
  filters: CircuitFilters,
): CircuitSummary[] {
  return circuits.filter(
    (c) =>
      (filters.days === null || c.days === filters.days) &&
      (filters.season === null || bestIn(c, filters.season)) &&
      (filters.theme === null || c.themes.includes(filters.theme)) &&
      (filters.format === null ||
        (filters.format === "vip" ? c.hasVip : c.hasStandard)) &&
      (filters.price === null ||
        (filters.price === "priced") === (c.standard !== null || c.vip !== null)) &&
      getCircuitDateFit(c, filters.date) !== "closed",
  );
}

export function parseCircuitFilters(params: URLSearchParams): CircuitFilters {
  const days = Number(params.get("days"));
  const season = params.get("season");
  const theme = params.get("theme");
  const format = params.get("format");
  const price = params.get("price");
  const date = params.get("date") ?? "";
  return {
    days: Number.isInteger(days) && days >= 2 && days <= 14 ? days : null,
    // The homepage links with peak-summer too; the list knows it as summer.
    season:
      season === "peak-summer"
        ? "summer"
        : (CIRCUIT_SEASONS as readonly string[]).includes(season ?? "")
          ? (season as CircuitSeason)
          : null,
    theme: (CIRCUIT_THEMES as readonly string[]).includes(theme ?? "")
      ? (theme as CircuitTheme)
      : null,
    format: format === "standard" || format === "vip" ? format : null,
    price: price === "priced" || price === "on-request" ? price : null,
    date: ISO_DATE.test(date) ? date : "",
  };
}

export function serializeCircuitFilters(filters: CircuitFilters): string {
  const params = new URLSearchParams();
  if (filters.days !== null) params.set("days", String(filters.days));
  if (filters.season) params.set("season", filters.season);
  if (filters.theme) params.set("theme", filters.theme);
  if (filters.format) params.set("format", filters.format);
  if (filters.price) params.set("price", filters.price);
  if (filters.date) params.set("date", filters.date);
  return params.toString();
}

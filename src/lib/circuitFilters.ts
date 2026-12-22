import { campSeasonViolation } from "@/lib/campSeason";
import { circuitSeasonViolation } from "@/lib/circuitSeason";
import type { CircuitSummary } from "@/components/journeys/CircuitCard";
import { getRecommendedSeasonsForMonth } from "@/lib/availability";
import { CIRCUIT_THEMES, type CircuitTheme } from "@/lib/circuitView";
import { MAINLAND_HUB_SLUGS } from "@/types/domain";

/** Where a journey can start: a departure hub or airport. */
export const CIRCUIT_STARTS = [
  ...MAINLAND_HUB_SLUGS,
  "djerba",
  "monastir-airport",
  "enfidha-airport",
  "tunis-airport",
  "djerba-airport",
] as const;
export type CircuitStart = (typeof CIRCUIT_STARTS)[number];

export const CIRCUIT_STAYS = ["hotel", "guesthouse", "camp"] as const;
export type CircuitStayKind = (typeof CIRCUIT_STAYS)[number];

export const CIRCUIT_BUDGETS = ["to-500", "500-1000", "from-1000"] as const;
export type CircuitBudget = (typeof CIRCUIT_BUDGETS)[number];

/** Ready-made selections of the same routes, never copies of them. */
export const CIRCUIT_COLLECTIONS = [
  "first-visit",
  "sahara",
  "heritage",
  "villages",
  "beach",
] as const;
export type CircuitCollection = (typeof CIRCUIT_COLLECTIONS)[number];

/** The routes we suggest to someone who has not seen Tunisia before. */
const FIRST_VISIT = new Set([
  "three-day-grand-sahara-tozeur-oases-circuit",
  "five-day-authentic-tunisia-zaghouan-carthage-cap-bon",
  "five-day-star-wars-unesco-grand-tunisia-circuit",
  "seven-day-north-to-south-grand-circuit",
  "eleven-day-classic-grand-tour-cap-bon-zaghouan",
]);

export function inCollection(c: CircuitSummary, collection: CircuitCollection): boolean {
  switch (collection) {
    case "first-visit":
      return FIRST_VISIT.has(c.slug);
    case "sahara":
      return c.themes.includes("sahara");
    case "heritage":
      return c.themes.includes("heritage");
    case "villages":
      return c.themes.includes("rural") || c.themes.includes("berber");
    case "beach":
      return c.beach && c.days >= 3 && c.days <= 8;
  }
}

/** Collections in the order that suits the season: desert first in winter, the sea in summer. */
export function collectionsForSeason(season: string): CircuitCollection[] {
  if (season === "summer" || season === "peak-summer") {
    return ["beach", "first-visit", "heritage", "villages", "sahara"];
  }
  if (season === "autumn" || season === "winter") {
    return ["sahara", "heritage", "first-visit", "villages", "beach"];
  }
  return [...CIRCUIT_COLLECTIONS];
}

function inBudget(c: CircuitSummary, budget: CircuitBudget): boolean {
  const price = c.standard ?? c.vip;
  if (price === null) return false;
  if (budget === "to-500") return price <= 500;
  if (budget === "500-1000") return price > 500 && price <= 1000;
  return price > 1000;
}

/** Circuits run November–April, so summer is not offered as a circuit season. */
export const CIRCUIT_SEASONS = ["autumn", "winter", "spring"] as const;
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
  start: CircuitStart | null;
  stay: CircuitStayKind | null;
  budget: CircuitBudget | null;
  collection: CircuitCollection | null;
}

export const NO_CIRCUIT_FILTERS: CircuitFilters = {
  days: null,
  season: null,
  theme: null,
  format: null,
  price: null,
  date: "",
  start: null,
  stay: null,
  budget: null,
  collection: null,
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
  // November–April for every day of the trip, not only the first.
  if (circuitSeasonViolation(date, circuit.days)) return "closed";
  if (circuit.campNight && campSeasonViolation(date, circuit.days)) return "closed";
  return seasonsOfDate(date).some((s) =>
    circuit.recommendedSeasons.includes(s as CircuitSummary["recommendedSeasons"][number]),
  )
    ? "best"
    : "runs";
}

function bestIn(circuit: CircuitSummary, season: CircuitSeason): boolean {
  return circuit.recommendedSeasons.some(
    (s) => s === season,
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
      getCircuitDateFit(c, filters.date) !== "closed" &&
      (filters.start === null || c.starts.includes(filters.start)) &&
      (filters.stay === null || c.stays.includes(filters.stay)) &&
      (filters.budget === null || inBudget(c, filters.budget)) &&
      (filters.collection === null || inCollection(c, filters.collection)),
  );
}

export function parseCircuitFilters(params: URLSearchParams): CircuitFilters {
  const days = Number(params.get("days"));
  const season = params.get("season");
  const theme = params.get("theme");
  const format = params.get("format");
  const price = params.get("price");
  const date = params.get("date") ?? "";
  const pick = <T extends string>(list: readonly T[], key: string): T | null =>
    (list as readonly string[]).includes(params.get(key) ?? "") ? (params.get(key) as T) : null;
  return {
    days: Number.isInteger(days) && days >= 2 && days <= 14 ? days : null,
    // Summer is outside the circuit season (November–April): an old summer link shows every route.
    season: (CIRCUIT_SEASONS as readonly string[]).includes(season ?? "")
      ? (season as CircuitSeason)
      : null,
    theme: (CIRCUIT_THEMES as readonly string[]).includes(theme ?? "")
      ? (theme as CircuitTheme)
      : null,
    format: format === "standard" || format === "vip" ? format : null,
    price: price === "priced" || price === "on-request" ? price : null,
    date: ISO_DATE.test(date) ? date : "",
    start: pick(CIRCUIT_STARTS, "from"),
    stay: pick(CIRCUIT_STAYS, "stay"),
    budget: pick(CIRCUIT_BUDGETS, "budget"),
    collection: pick(CIRCUIT_COLLECTIONS, "collection"),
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
  if (filters.start) params.set("from", filters.start);
  if (filters.stay) params.set("stay", filters.stay);
  if (filters.budget) params.set("budget", filters.budget);
  if (filters.collection) params.set("collection", filters.collection);
  return params.toString();
}

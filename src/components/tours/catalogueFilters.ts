import { PUBLIC_DURATIONS, type PublicDuration } from "@/lib/publicCatalogue";
import { RETURN_BY_VALUES, type ReturnBy } from "@/lib/dayline";
import { CATALOGUE_PICKS, type CataloguePick } from "@/lib/themes";
import { addDaysToIsoDate } from "@/lib/utils";
import { DEFAULT_COUNTRY_SLUG, getActiveCountries } from "@/config/countries";
import {
  DEPARTURE_HUB_SLUGS,
  EXPERIENCE_CATEGORY_SLUGS,
  SEASON_FILTERS,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type SeasonFilter,
  type TourType,
} from "@/types/domain";

export type CatalogueSeasonFilter = SeasonFilter | "off-season" | "year-round";

/** Excursions shown at once; "Show more" adds another page. */
export const CATALOGUE_PAGE = 24;

/** Longest stay the "until" date can cover, counting both ends. */
export const MAX_HOLIDAY_DAYS = 21;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The days of a stay, from the chosen date to the optional last day. With no
 * valid last day (missing, before the start, or past MAX_HOLIDAY_DAYS) the
 * search is for the single date, as before.
 */
export function getHolidayDays(date: string, until: string): string[] {
  if (!ISO_DATE.test(date)) return [];
  if (!ISO_DATE.test(until) || until <= date) return [date];
  const days = [date];
  while (days.length < MAX_HOLIDAY_DAYS) {
    const next = addDaysToIsoDate(days[days.length - 1], 1);
    if (!next || next > until) break;
    days.push(next);
  }
  return days[days.length - 1] === until ? days : [date];
}

/** The last day only when it makes a valid stay with the first one. */
export function validHolidayEnd(date: string, until: string): string {
  return getHolidayDays(date, until).length > 1 ? until : "";
}

export type DurationFilter = "all" | PublicDuration;
export const DURATION_FILTERS = ["all", ...PUBLIC_DURATIONS] as const;

export type DifficultyFilter = "all" | "easy" | "moderate" | "active";
export type SortOption =
  | "recommended"
  | "price-asc"
  | "price-desc"
  | "duration";

export interface InitialCatalogueFilters {
  country: string;
  city: DepartureHubSlug | "all";
  date: string;
  /** Optional last day of the stay; only used together with date. */
  until: string;
  season: CatalogueSeasonFilter;
  category: ExperienceCategorySlug | "all";
  duration: DurationFilter;
  /** Back at the hotel by this time, per the demo schedule of each departure. */
  returnBy: ReturnBy;
  pick: CataloguePick | "all";
  q: string;
  tourType: TourType | "all";
  maxPrice: string;
  includeOnRequest: boolean;
  family: boolean;
  difficulty: DifficultyFilter;
  language: string;
  travellers: string;
  /** Party carried through to tour pages; with children the adults are 13+. */
  adults: string;
  children: string;
  sort: SortOption;
  view: "grid" | "list";
  /** How many excursions are listed; grows with "Show more". */
  show: number;
}

export function parseInitialCatalogueFilters(
  rawParams: Record<string, string | string[] | undefined>,
): InitialCatalogueFilters {
  const first = (key: string): string => {
    const val = rawParams[key];
    return Array.isArray(val) ? (val[0] ?? "") : (val ?? "");
  };

  const activeCountrySlugs = getActiveCountries().map((c) => c.slug);
  const rawCountry = first("country").trim().toLowerCase();
  const country = activeCountrySlugs.includes(rawCountry)
    ? rawCountry
    : DEFAULT_COUNTRY_SLUG;

  const rawCity = first("city");
  const city = (DEPARTURE_HUB_SLUGS as readonly string[]).includes(rawCity)
    ? (rawCity as DepartureHubSlug)
    : "all";

  const rawSeason = first("season").toLowerCase();
  const season: CatalogueSeasonFilter =
    rawSeason === "off-season" || rawSeason === "year-round"
      ? rawSeason
      : (SEASON_FILTERS as readonly string[]).includes(rawSeason)
        ? (rawSeason as SeasonFilter)
        : "all";

  const rawCategory = first("category");
  const category = (EXPERIENCE_CATEGORY_SLUGS as readonly string[]).includes(
    rawCategory,
  )
    ? (rawCategory as ExperienceCategorySlug)
    : "all";

  const rawDuration = first("duration");
  const duration: DurationFilter =
    rawDuration === "short" || rawDuration === "short-half"
      ? "half-day"
      : (DURATION_FILTERS.find((value) => value === rawDuration) ?? "all");

  // Accept canonical "format=standard|vip" as well as "group|private" and legacy "tourType"
  const rawFormat = (first("format") || first("tourType")).toLowerCase();
  const tourType: TourType | "all" =
    rawFormat === "group" || rawFormat === "standard"
      ? "group"
      : rawFormat === "private" || rawFormat === "vip"
        ? "private"
        : "all";

  const rawDifficulty = first("difficulty");
  const difficulty: DifficultyFilter =
    rawDifficulty === "easy" ||
    rawDifficulty === "moderate" ||
    rawDifficulty === "active"
      ? rawDifficulty
      : "all";

  const rawSort = first("sort");
  const sort: SortOption =
    rawSort === "price-asc" ||
    rawSort === "price-desc" ||
    rawSort === "duration"
      ? rawSort
      : "recommended";

  const view: "grid" | "list" = first("view") === "list" ? "list" : "grid";

  const count = (key: string) =>
    /^\d{1,2}$/.test(first(key)) ? String(Number(first(key))) : "";
  const adults = count("adults");
  const children = count("children");
  const party = Number(adults) + Number(children);

  return {
    country,
    city,
    date: ISO_DATE.test(first("date")) ? first("date") : "",
    until: ISO_DATE.test(first("date"))
      ? validHolidayEnd(first("date"), first("until"))
      : "",
    season,
    category,
    duration,
    returnBy:
      RETURN_BY_VALUES.find((value) => value === first("backBy")) ?? "any",
    pick: CATALOGUE_PICKS.find((value) => value === first("pick")) ?? "all",
    q: first("q"),
    tourType,
    maxPrice: /^\d+$/.test(first("maxPrice")) ? first("maxPrice") : "",
    includeOnRequest:
      first("includeOnRequest") === "true" ||
      first("includeOnRequest") === "1",
    family: first("family") === "true" || first("family") === "1",
    difficulty,
    language: first("language") || "all",
    travellers: /^\d+$/.test(first("travellers"))
      ? first("travellers")
      : party > 0
        ? String(party)
        : "",
    adults,
    children,
    sort,
    view,
    show: /^\d{2,3}$/.test(first("show"))
      ? Math.max(CATALOGUE_PAGE, Number(first("show")))
      : CATALOGUE_PAGE,
  };
}

export function serializeCatalogueFilters(
  filters: InitialCatalogueFilters,
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.country && filters.country !== DEFAULT_COUNTRY_SLUG) {
    params.set("country", filters.country);
  }
  if (filters.city !== "all") params.set("city", filters.city);
  if (filters.date) params.set("date", filters.date);
  const until = validHolidayEnd(filters.date, filters.until);
  if (until) params.set("until", until);
  if (filters.season !== "all") params.set("season", filters.season);
  if (filters.category !== "all") params.set("category", filters.category);
  if (filters.duration !== "all") params.set("duration", filters.duration);
  if (filters.returnBy !== "any") params.set("backBy", filters.returnBy);
  if (filters.pick !== "all") params.set("pick", filters.pick);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.tourType !== "all") {
    params.set("format", filters.tourType === "private" ? "vip" : "standard");
  }
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
  if (filters.maxPrice && filters.includeOnRequest) {
    params.set("includeOnRequest", "true");
  }
  if (filters.family) params.set("family", "true");
  if (filters.difficulty !== "all") params.set("difficulty", filters.difficulty);
  if (filters.language !== "all") params.set("language", filters.language);
  if (filters.adults) params.set("adults", filters.adults);
  if (filters.children) params.set("children", filters.children);
  if (filters.travellers && !filters.adults) {
    params.set("travellers", filters.travellers);
  }
  if (filters.sort !== "recommended") params.set("sort", filters.sort);
  if (filters.view !== "grid") params.set("view", filters.view);
  if (filters.show > CATALOGUE_PAGE) params.set("show", String(filters.show));
  return params;
}

/** Query for a tour link, so the booking panel opens with the same party and date. */
export function getTourQuery(
  filters: Pick<
    InitialCatalogueFilters,
    "city" | "date" | "adults" | "children" | "tourType"
  >,
): string {
  const params = new URLSearchParams();
  if (filters.date) params.set("date", filters.date);
  if (filters.adults) params.set("adults", filters.adults);
  if (Number(filters.children) > 0) params.set("children", filters.children);
  if (filters.tourType !== "all") {
    params.set("tier", filters.tourType === "private" ? "vip" : "standard");
  }
  if (filters.city !== "all") params.set("city", filters.city);
  return params.toString();
}

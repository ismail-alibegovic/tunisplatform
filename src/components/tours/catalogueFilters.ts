import {
  DEPARTURE_HUB_SLUGS,
  EXPERIENCE_CATEGORY_SLUGS,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type TourType,
} from "@/types/domain";

export type DurationFilter =
  | "all"
  | "short"
  | "half-day"
  | "full-day"
  | "two-day";

export type DifficultyFilter = "all" | "easy" | "moderate" | "active";
export type SortOption = "recommended" | "price-asc" | "price-desc" | "duration";

export interface InitialCatalogueFilters {
  city: DepartureHubSlug | "all";
  date: string;
  category: ExperienceCategorySlug | "all";
  duration: DurationFilter;
  q: string;
  tourType: TourType | "all";
  maxPrice: string;
  family: boolean;
  difficulty: DifficultyFilter;
  language: string;
  travellers: string;
  sort: SortOption;
  view: "grid" | "list";
}

export function parseInitialCatalogueFilters(
  rawParams: Record<string, string | string[] | undefined>,
): InitialCatalogueFilters {
  const first = (key: string): string => {
    const val = rawParams[key];
    return Array.isArray(val) ? (val[0] ?? "") : (val ?? "");
  };

  const rawCity = first("city");
  const city = (DEPARTURE_HUB_SLUGS as readonly string[]).includes(rawCity)
    ? (rawCity as DepartureHubSlug)
    : "all";

  const rawCategory = first("category");
  const category = (EXPERIENCE_CATEGORY_SLUGS as readonly string[]).includes(
    rawCategory,
  )
    ? (rawCategory as ExperienceCategorySlug)
    : "all";

  const rawDuration = first("duration");
  const duration: DurationFilter =
    rawDuration === "short" ||
    rawDuration === "half-day" ||
    rawDuration === "full-day" ||
    rawDuration === "two-day"
      ? rawDuration
      : "all";

  const rawTourType = first("tourType");
  const tourType: TourType | "all" =
    rawTourType === "group" || rawTourType === "private" ? rawTourType : "all";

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

  return {
    city,
    date: /^\d{4}-\d{2}-\d{2}$/.test(first("date")) ? first("date") : "",
    category,
    duration,
    q: first("q"),
    tourType,
    maxPrice: /^\d+$/.test(first("maxPrice")) ? first("maxPrice") : "",
    family: first("family") === "true" || first("family") === "1",
    difficulty,
    language: first("language") || "all",
    travellers: /^\d+$/.test(first("travellers")) ? first("travellers") : "",
    sort,
    view,
  };
}

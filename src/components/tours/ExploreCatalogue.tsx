"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  Info,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react";
import { TourCard } from "@/components/tours/TourCard";
import {
  parseInitialCatalogueFilters,
  serializeCatalogueFilters,
  type DifficultyFilter,
  type DurationFilter,
  type InitialCatalogueFilters,
  type SortOption,
} from "@/components/tours/catalogueFilters";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  DEPARTURE_HUBS,
  EXPERIENCE_CATEGORIES,
  getCategoryMeta,
  getDepartureHubMeta,
} from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  SEASON_LABELS,
  SEASON_SHORT_LABELS,
  checkDateSeasonContradiction,
  getNextAvailableDates,
  getSeasonShortLabel,
  isDateAvailableForTour,
  isTourAvailableInSeason,
  type AvailabilityResult,
  type AvailabilityStatus,
} from "@/lib/availability";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn, toIsoDateString } from "@/lib/utils";
import {
  SEASONS,
  type DepartureCity,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type SeasonFilter,
  type Tour,
  type TourType,
} from "@/types/domain";

export type {
  DifficultyFilter,
  DurationFilter,
  InitialCatalogueFilters,
  SortOption,
};

export interface ExploreCatalogueProps {
  tours: Tour[];
  cities: DepartureCity[];
  initialFilters: InitialCatalogueFilters;
}

interface FilterDraftState {
  city: DepartureHubSlug | "all";
  date: string;
  season: SeasonFilter;
  category: ExperienceCategorySlug | "all";
  duration: DurationFilter;
  q: string;
  tourType: TourType | "all";
  maxPrice: string;
  includeOnRequest: boolean;
  family: boolean;
  difficulty: DifficultyFilter;
  language: string;
  travellers: string;
}

const EMPTY_DRAFT: FilterDraftState = {
  city: "all",
  date: "",
  season: "all",
  category: "all",
  duration: "all",
  q: "",
  tourType: "all",
  maxPrice: "",
  includeOnRequest: false,
  family: false,
  difficulty: "all",
  language: "all",
  travellers: "",
};

const DURATION_OPTIONS: { value: DurationFilter; label: string }[] = [
  { value: "all", label: "All durations" },
  { value: "short", label: "Short (1 – 3 hours)" },
  { value: "half-day", label: "Half-Day (3.5 – 5.5 hours)" },
  { value: "full-day", label: "Full-Day (6 – 9.5 hours)" },
  { value: "two-day", label: "2-Day Sahara (2 days / 1 night)" },
];

const MAX_PRICE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Any budget" },
  { value: "50", label: "Up to €50" },
  { value: "100", label: "Up to €100" },
  { value: "180", label: "Up to €180" },
  { value: "300", label: "Up to €300" },
  { value: "600", label: "Up to €600" },
];

const DIFFICULTY_OPTIONS: { value: DifficultyFilter; label: string }[] = [
  { value: "all", label: "All activity levels" },
  { value: "easy", label: "Easy · Relaxed pace" },
  { value: "moderate", label: "Moderate · Light walking / riding" },
  { value: "active", label: "Active · Mountain / full outdoor" },
];

const SEASON_PILLS: { value: SeasonFilter; label: string }[] = [
  { value: "all", label: SEASON_SHORT_LABELS.all },
  ...SEASONS.map((s) => ({ value: s, label: SEASON_SHORT_LABELS[s] })),
];

function matchesDuration(tour: Tour, duration: DurationFilter): boolean {
  if (duration === "all") return true;
  if (duration === "two-day") return tour.durationDays === 2;
  if (duration === "short") {
    return tour.durationDays === 1 && tour.durationHours <= 3;
  }
  if (duration === "half-day") {
    return (
      tour.durationDays === 1 &&
      tour.durationHours > 3 &&
      tour.durationHours <= 5.5
    );
  }
  return tour.durationDays === 1 && tour.durationHours > 5.5;
}

function evaluateTourDateAvailability(
  tour: Tour,
  isoDate: string,
  city: DepartureHubSlug | "all",
): AvailabilityResult {
  if (city !== "all") {
    return isDateAvailableForTour(tour, isoDate, city);
  }
  const activeOptions = tour.departureOptions.filter((opt) => opt.isAvailable);
  if (activeOptions.length === 0) {
    return isDateAvailableForTour(tour, isoDate);
  }
  let bestUnavailable: AvailabilityResult | null = null;
  for (const opt of activeOptions) {
    const res = isDateAvailableForTour(tour, isoDate, opt.citySlug);
    if (res.available) {
      return res;
    }
    if (
      !bestUnavailable ||
      res.status === "out-of-season" ||
      res.status === "sold-out"
    ) {
      bestUnavailable = res;
    }
  }
  return bestUnavailable ?? isDateAvailableForTour(tour, isoDate);
}

interface CatalogueEvaluation {
  availableTours: { tour: Tour; dateAvailability?: AvailabilityResult }[];
  unavailableOnDate: {
    tour: Tour;
    dateAvailability: AvailabilityResult;
    nextAvailableDate: string | null;
  }[];
  hiddenOnRequestCount: number;
}

function sortToursList<T extends { tour: Tour }>(
  entries: T[],
  sortBy: SortOption,
  activeCityFilter: DepartureHubSlug | undefined,
): T[] {
  return [...entries].sort((aEntry, bEntry) => {
    const a = aEntry.tour;
    const b = bEntry.tour;

    if (sortBy === "duration") {
      return (
        a.durationDays * 24 +
        a.durationHours -
        (b.durationDays * 24 + b.durationHours)
      );
    }
    if (sortBy === "price-asc" || sortBy === "price-desc") {
      const pa = getStartingPriceForTour(a, activeCityFilter).amount ?? 999999;
      const pb = getStartingPriceForTour(b, activeCityFilter).amount ?? 999999;
      return sortBy === "price-asc" ? pa - pb : pb - pa;
    }

    const fa = a.featured ? (a.featuredPriority ?? 50) : 999;
    const fb = b.featured ? (b.featuredPriority ?? 50) : 999;
    if (fa !== fb) return fa - fb;
    return a.title.localeCompare(b.title);
  });
}

function evaluateCatalogue(
  tours: Tour[],
  filters: FilterDraftState,
  sortBy: SortOption,
): CatalogueEvaluation {
  const qLower = filters.q.trim().toLowerCase();
  const maxPriceNum = filters.maxPrice ? Number(filters.maxPrice) : null;
  const minTravellersNum = filters.travellers
    ? Number(filters.travellers)
    : null;
  const activeCityFilter = filters.city !== "all" ? filters.city : undefined;

  let hiddenOnRequestCount = 0;
  const availableEntries: {
    tour: Tour;
    dateAvailability?: AvailabilityResult;
  }[] = [];
  const unavailableEntries: {
    tour: Tour;
    dateAvailability: AvailabilityResult;
    nextAvailableDate: string | null;
  }[] = [];

  for (const tour of tours) {
    if (
      activeCityFilter &&
      !tour.departureCitySlugs.includes(activeCityFilter)
    ) {
      continue;
    }

    if (
      filters.category !== "all" &&
      tour.category !== filters.category &&
      !tour.secondaryCategories.includes(filters.category)
    ) {
      continue;
    }

    if (
      filters.season !== "all" &&
      !isTourAvailableInSeason(tour, filters.season, activeCityFilter)
    ) {
      continue;
    }

    if (!matchesDuration(tour, filters.duration)) {
      continue;
    }

    if (
      filters.tourType !== "all" &&
      !tour.tourTypes.includes(filters.tourType)
    ) {
      continue;
    }

    if (filters.family && !tour.familyFriendly) {
      continue;
    }

    if (
      filters.difficulty !== "all" &&
      tour.difficulty !== filters.difficulty
    ) {
      continue;
    }

    if (
      filters.language !== "all" &&
      !tour.languages.includes(filters.language)
    ) {
      continue;
    }

    if (minTravellersNum !== null && !Number.isNaN(minTravellersNum)) {
      const candidateOpts = activeCityFilter
        ? tour.departureOptions.filter((o) => o.citySlug === activeCityFilter)
        : tour.departureOptions;
      const supportsPartySize = candidateOpts.some((opt) =>
        opt.variants.some(
          (v) => v.priceRule.maxParticipants >= minTravellersNum,
        ),
      );
      if (!supportsPartySize) {
        continue;
      }
    }

    if (qLower) {
      const haystack = [
        tour.title,
        tour.subtitle,
        tour.summary,
        tour.destinationRegion,
        tour.category,
        ...tour.secondaryCategories,
        ...tour.highlights,
        ...tour.departureCitySlugs,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(qLower)) {
        continue;
      }
    }

    if (maxPriceNum !== null && !Number.isNaN(maxPriceNum)) {
      const sp = getStartingPriceForTour(tour, activeCityFilter);
      if (sp.isOnRequest || sp.amount === null) {
        if (!filters.includeOnRequest) {
          hiddenOnRequestCount += 1;
          continue;
        }
      } else if (sp.amount > maxPriceNum) {
        continue;
      }
    }

    if (filters.date) {
      const check = evaluateTourDateAvailability(
        tour,
        filters.date,
        filters.city,
      );
      if (check.available) {
        availableEntries.push({ tour, dateAvailability: check });
      } else {
        const nextDates = getNextAvailableDates(tour, activeCityFilter, 1);
        unavailableEntries.push({
          tour,
          dateAvailability: check,
          nextAvailableDate: nextDates[0] ?? null,
        });
      }
    } else {
      availableEntries.push({ tour });
    }
  }

  return {
    availableTours: sortToursList(availableEntries, sortBy, activeCityFilter),
    unavailableOnDate: sortToursList(
      unavailableEntries,
      sortBy,
      activeCityFilter,
    ),
    hiddenOnRequestCount,
  };
}

function getAvailabilityBadgeTone(
  status: AvailabilityStatus,
): "olive" | "mediterranean" | "terracotta" | "linen" {
  switch (status) {
    case "available":
      return "olive";
    case "on-request":
      return "mediterranean";
    case "out-of-season":
    case "sold-out":
      return "terracotta";
    default:
      return "linen";
  }
}

export function ExploreCatalogue({
  tours,
  cities,
  initialFilters,
}: ExploreCatalogueProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const [city, setCity] = useState<DepartureHubSlug | "all">(
    initialFilters.city,
  );
  const [date, setDate] = useState<string>(initialFilters.date);
  const [season, setSeason] = useState<SeasonFilter>(initialFilters.season);
  const [category, setCategory] = useState<ExperienceCategorySlug | "all">(
    initialFilters.category,
  );
  const [duration, setDuration] = useState<DurationFilter>(
    initialFilters.duration,
  );
  const [query, setQuery] = useState<string>(initialFilters.q);
  const [tourType, setTourType] = useState<TourType | "all">(
    initialFilters.tourType,
  );
  const [maxPrice, setMaxPrice] = useState<string>(initialFilters.maxPrice);
  const [includeOnRequest, setIncludeOnRequest] = useState<boolean>(
    initialFilters.includeOnRequest,
  );
  const [familyOnly, setFamilyOnly] = useState<boolean>(initialFilters.family);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>(
    initialFilters.difficulty,
  );
  const [language, setLanguage] = useState<string>(initialFilters.language);
  const [travellers, setTravellers] = useState<string>(
    initialFilters.travellers,
  );
  const [sortBy, setSortBy] = useState<SortOption>(initialFilters.sort);
  const [viewMode, setViewMode] = useState<"grid" | "list">(
    initialFilters.view,
  );
  const [unavailableExpanded, setUnavailableExpanded] =
    useState<boolean>(false);

  // Mobile BottomSheet draft state (isolated so closing never drops applied state)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const [draft, setDraft] = useState<FilterDraftState>(() => ({
    city: initialFilters.city,
    date: initialFilters.date,
    season: initialFilters.season,
    category: initialFilters.category,
    duration: initialFilters.duration,
    q: initialFilters.q,
    tourType: initialFilters.tourType,
    maxPrice: initialFilters.maxPrice,
    includeOnRequest: initialFilters.includeOnRequest,
    family: initialFilters.family,
    difficulty: initialFilters.difficulty,
    language: initialFilters.language,
    travellers: initialFilters.travellers,
  }));

  // Sync local state when URL changes externally (footer/header links or back/forward)
  const currentUrlQs = searchParams.toString();
  const [prevUrlQs, setPrevUrlQs] = useState<string>(currentUrlQs);
  const [recentPushedQs, setRecentPushedQs] = useState<string[]>([]);

  if (currentUrlQs !== prevUrlQs) {
    setPrevUrlQs(currentUrlQs);
    if (recentPushedQs.includes(currentUrlQs)) {
      setRecentPushedQs((prev) => prev.filter((item) => item !== currentUrlQs));
    } else {
      const raw: Record<string, string> = {};
      searchParams.forEach((value, key) => {
        raw[key] = value;
      });
      const parsed = parseInitialCatalogueFilters(raw);
      setCity(parsed.city);
      setDate(parsed.date);
      setSeason(parsed.season);
      setCategory(parsed.category);
      setDuration(parsed.duration);
      setQuery(parsed.q);
      setTourType(parsed.tourType);
      setMaxPrice(parsed.maxPrice);
      setIncludeOnRequest(parsed.includeOnRequest);
      setFamilyOnly(parsed.family);
      setDifficulty(parsed.difficulty);
      setLanguage(parsed.language);
      setTravellers(parsed.travellers);
      setSortBy(parsed.sort);
      setViewMode(parsed.view);
    }
  }

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const raw: Record<string, string> = {};
      params.forEach((value, key) => {
        raw[key] = value;
      });
      const parsed = parseInitialCatalogueFilters(raw);
      setRecentPushedQs([]);
      setCity(parsed.city);
      setDate(parsed.date);
      setSeason(parsed.season);
      setCategory(parsed.category);
      setDuration(parsed.duration);
      setQuery(parsed.q);
      setTourType(parsed.tourType);
      setMaxPrice(parsed.maxPrice);
      setIncludeOnRequest(parsed.includeOnRequest);
      setFamilyOnly(parsed.family);
      setDifficulty(parsed.difficulty);
      setLanguage(parsed.language);
      setTravellers(parsed.travellers);
      setSortBy(parsed.sort);
      setViewMode(parsed.view);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const minDate = toIsoDateString(new Date());

  const availableLanguages = useMemo(() => {
    const langSet = new Set<string>();
    for (const tour of tours) {
      for (const lang of tour.languages) {
        langSet.add(lang);
      }
    }
    return Array.from(langSet).sort();
  }, [tours]);

  const syncUrl = (nextState: Partial<InitialCatalogueFilters>) => {
    const merged: InitialCatalogueFilters = {
      city,
      date,
      season,
      category,
      duration,
      q: query,
      tourType,
      maxPrice,
      includeOnRequest,
      family: familyOnly,
      difficulty,
      language,
      travellers,
      sort: sortBy,
      view: viewMode,
      ...nextState,
    };

    const qs = serializeCatalogueFilters(merged).toString();
    setRecentPushedQs((prev) => [...prev.slice(-8), qs]);
    router.replace(qs ? `/tours?${qs}` : "/tours", { scroll: false });
  };

  const handleCityChange = (nextCity: DepartureHubSlug | "all") => {
    setCity(nextCity);
    if (nextCity !== "all") {
      setPreferredDepartureCity(nextCity);
    }
    syncUrl({ city: nextCity });
  };

  const handleSeasonChange = (nextSeason: SeasonFilter) => {
    setSeason(nextSeason);
    syncUrl({ season: nextSeason });
  };

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    syncUrl({ date: nextDate });
  };

  const handleClearAll = () => {
    setCity("all");
    setDate("");
    setSeason("all");
    setCategory("all");
    setDuration("all");
    setQuery("");
    setTourType("all");
    setMaxPrice("");
    setIncludeOnRequest(false);
    setFamilyOnly(false);
    setDifficulty("all");
    setLanguage("all");
    setTravellers("");
    setSortBy("recommended");
    const qs = viewMode === "list" ? "view=list" : "";
    setRecentPushedQs((prev) => [...prev.slice(-8), qs]);
    router.replace(qs ? `/tours?${qs}` : "/tours", { scroll: false });
  };

  const openMobileFilters = () => {
    setDraft({
      city,
      date,
      season,
      category,
      duration,
      q: query,
      tourType,
      maxPrice,
      includeOnRequest,
      family: familyOnly,
      difficulty,
      language,
      travellers,
    });
    setMobileFiltersOpen(true);
  };

  const handleApplyMobileDraft = () => {
    setCity(draft.city);
    setDate(draft.date);
    setSeason(draft.season);
    setCategory(draft.category);
    setDuration(draft.duration);
    setQuery(draft.q);
    setTourType(draft.tourType);
    setMaxPrice(draft.maxPrice);
    setIncludeOnRequest(draft.includeOnRequest);
    setFamilyOnly(draft.family);
    setDifficulty(draft.difficulty);
    setLanguage(draft.language);
    setTravellers(draft.travellers);

    if (draft.city !== "all") {
      setPreferredDepartureCity(draft.city);
    }

    syncUrl({
      city: draft.city,
      date: draft.date,
      season: draft.season,
      category: draft.category,
      duration: draft.duration,
      q: draft.q,
      tourType: draft.tourType,
      maxPrice: draft.maxPrice,
      includeOnRequest: draft.includeOnRequest,
      family: draft.family,
      difficulty: draft.difficulty,
      language: draft.language,
      travellers: draft.travellers,
    });

    setMobileFiltersOpen(false);
  };

  const handleClearMobileDraft = () => {
    setDraft(EMPTY_DRAFT);
  };

  const committedFilters = useMemo<FilterDraftState>(
    () => ({
      city,
      date,
      season,
      category,
      duration,
      q: query,
      tourType,
      maxPrice,
      includeOnRequest,
      family: familyOnly,
      difficulty,
      language,
      travellers,
    }),
    [
      city,
      date,
      season,
      category,
      duration,
      query,
      tourType,
      maxPrice,
      includeOnRequest,
      familyOnly,
      difficulty,
      language,
      travellers,
    ],
  );

  const evaluation = useMemo(
    () => evaluateCatalogue(tours, committedFilters, sortBy),
    [tours, committedFilters, sortBy],
  );

  const filteredTours = evaluation.availableTours;
  const unavailableOnDate = evaluation.unavailableOnDate;
  const hiddenOnRequestCount = evaluation.hiddenOnRequestCount;

  const draftFilteredCount = useMemo(
    () =>
      mobileFiltersOpen
        ? evaluateCatalogue(tours, draft, sortBy).availableTours.length
        : filteredTours.length,
    [tours, draft, sortBy, mobileFiltersOpen, filteredTours.length],
  );

  const dateSeasonContradiction = useMemo(
    () => checkDateSeasonContradiction(date || undefined, season),
    [date, season],
  );

  const activePills: { key: string; label: string; onRemove: () => void }[] =
    [];
  if (city !== "all") {
    activePills.push({
      key: "city",
      label: `City: ${getDepartureHubMeta(city)?.name ?? city}`,
      onRemove: () => handleCityChange("all"),
    });
  }
  if (season !== "all") {
    activePills.push({
      key: "season",
      label: `Season: ${getSeasonShortLabel(season)}`,
      onRemove: () => handleSeasonChange("all"),
    });
  }
  if (date) {
    activePills.push({
      key: "date",
      label: `Date: ${date}`,
      onRemove: () => handleDateChange(""),
    });
  }
  if (category !== "all") {
    activePills.push({
      key: "category",
      label: `Category: ${getCategoryMeta(category)?.shortName ?? category}`,
      onRemove: () => {
        setCategory("all");
        syncUrl({ category: "all" });
      },
    });
  }
  if (duration !== "all") {
    activePills.push({
      key: "duration",
      label: `Duration: ${duration}`,
      onRemove: () => {
        setDuration("all");
        syncUrl({ duration: "all" });
      },
    });
  }
  if (tourType !== "all") {
    activePills.push({
      key: "tourType",
      label: `Format: ${tourType === "private" ? "Private" : "Shared Group"}`,
      onRemove: () => {
        setTourType("all");
        syncUrl({ tourType: "all" });
      },
    });
  }
  if (maxPrice) {
    activePills.push({
      key: "maxPrice",
      label: `Max: €${maxPrice}`,
      onRemove: () => {
        setMaxPrice("");
        setIncludeOnRequest(false);
        syncUrl({ maxPrice: "", includeOnRequest: false });
      },
    });
  }
  if (familyOnly) {
    activePills.push({
      key: "family",
      label: "Family-friendly",
      onRemove: () => {
        setFamilyOnly(false);
        syncUrl({ family: false });
      },
    });
  }
  if (difficulty !== "all") {
    activePills.push({
      key: "difficulty",
      label: `Level: ${difficulty}`,
      onRemove: () => {
        setDifficulty("all");
        syncUrl({ difficulty: "all" });
      },
    });
  }
  if (language !== "all") {
    activePills.push({
      key: "language",
      label: `Guide: ${language}`,
      onRemove: () => {
        setLanguage("all");
        syncUrl({ language: "all" });
      },
    });
  }
  if (travellers) {
    activePills.push({
      key: "travellers",
      label: `Guests: ${travellers}+`,
      onRemove: () => {
        setTravellers("");
        syncUrl({ travellers: "" });
      },
    });
  }
  if (query.trim()) {
    activePills.push({
      key: "q",
      label: `Search: "${query.trim()}"`,
      onRemove: () => {
        setQuery("");
        syncUrl({ q: "" });
      },
    });
  }

  const activeContextCity = isHydrated ? preferredDepartureCity : "monastir";
  const activeContextCityName =
    getDepartureHubMeta(activeContextCity)?.name ?? "Monastir";

  const showUnavailablePanel =
    unavailableOnDate.length > 0 &&
    (unavailableExpanded || filteredTours.length === 0);

  const renderFilterFields = (mode: "desktop" | "mobile") => {
    const isMobile = mode === "mobile";
    const state = isMobile ? draft : committedFilters;
    const prefix = isMobile ? "mobile-" : "";
    const inputClass = isMobile
      ? "min-h-[44px] h-11 w-full rounded-[3px] border border-sand bg-ivory px-3 text-base font-medium text-charcoal focus:border-mediterranean"
      : "h-10 w-full rounded-[3px] border border-sand bg-ivory px-3 text-sm font-medium text-charcoal focus:border-mediterranean";

    return (
      <div className="space-y-4 sm:space-y-5">
        {/* Keyword Search */}
        <div>
          <label
            htmlFor={`${prefix}catalogue-q`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Keyword Search
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate"
              strokeWidth={1.75}
            />
            <input
              id={`${prefix}catalogue-q`}
              type="search"
              data-testid={
                isMobile
                  ? "mobile-catalogue-search-input"
                  : "catalogue-search-input"
              }
              placeholder="El Jem, Kuriat, Matmata..."
              value={state.q}
              onChange={(e) => {
                const val = e.target.value;
                if (isMobile) {
                  setDraft((prev) => ({ ...prev, q: val }));
                } else {
                  setQuery(val);
                  syncUrl({ q: val });
                }
              }}
              className={cn(
                isMobile ? "min-h-[44px] h-11 text-base" : "h-10 text-sm",
                "w-full rounded-[3px] border border-sand bg-ivory pl-9 pr-3 text-charcoal placeholder:text-slate/70 focus:border-mediterranean",
              )}
            />
          </div>
        </div>

        {/* Departure City */}
        <div>
          <label
            htmlFor={`${prefix}filter-city`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Departure City
          </label>
          <select
            id={`${prefix}filter-city`}
            data-testid={`${prefix}filter-city`}
            value={state.city}
            onChange={(e) => {
              const val = e.target.value as DepartureHubSlug | "all";
              if (isMobile) {
                setDraft((prev) => ({ ...prev, city: val }));
              } else {
                handleCityChange(val);
              }
            }}
            className={inputClass}
          >
            <option value="all">All 6 Departure Cities</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
                {c.isPrimaryHub ? " (Primary)" : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Season */}
        <div>
          <label
            htmlFor={`${prefix}filter-season`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Season
          </label>
          <select
            id={`${prefix}filter-season`}
            data-testid={`${prefix}filter-season`}
            value={state.season}
            onChange={(e) => {
              const val = e.target.value as SeasonFilter;
              if (isMobile) {
                setDraft((prev) => ({ ...prev, season: val }));
              } else {
                handleSeasonChange(val);
              }
            }}
            className={inputClass}
          >
            <option value="all">{SEASON_LABELS.all}</option>
            {SEASONS.map((s) => (
              <option key={s} value={s}>
                {SEASON_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        {/* Date Availability */}
        <div>
          <label
            htmlFor={`${prefix}filter-date`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Travel Date
          </label>
          <input
            id={`${prefix}filter-date`}
            type="date"
            min={minDate}
            data-testid={`${prefix}filter-date`}
            value={state.date}
            onChange={(e) => {
              const val = e.target.value;
              if (isMobile) {
                setDraft((prev) => ({ ...prev, date: val }));
              } else {
                handleDateChange(val);
              }
            }}
            className={cn(inputClass, "min-w-0 font-normal")}
          />
          <p className="mt-1 text-[11px] text-slate">
            Checks seasonal operating months, weekdays, and date exceptions.
          </p>
        </div>

        {/* Category */}
        <div>
          <label
            htmlFor={`${prefix}filter-category`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Experience Category
          </label>
          <select
            id={`${prefix}filter-category`}
            data-testid={`${prefix}filter-category`}
            value={state.category}
            onChange={(e) => {
              const val = e.target.value as ExperienceCategorySlug | "all";
              if (isMobile) {
                setDraft((prev) => ({ ...prev, category: val }));
              } else {
                setCategory(val);
                syncUrl({ category: val });
              }
            }}
            className={inputClass}
          >
            <option value="all">All 5 Categories</option>
            {EXPERIENCE_CATEGORIES.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Duration */}
        <div>
          <label
            htmlFor={`${prefix}filter-duration`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Duration
          </label>
          <select
            id={`${prefix}filter-duration`}
            data-testid={`${prefix}filter-duration`}
            value={state.duration}
            onChange={(e) => {
              const val = e.target.value as DurationFilter;
              if (isMobile) {
                setDraft((prev) => ({ ...prev, duration: val }));
              } else {
                setDuration(val);
                syncUrl({ duration: val });
              }
            }}
            className={inputClass}
          >
            {DURATION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Tour Format */}
        <div>
          <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate">
            Tour Format
          </span>
          <div
            className="grid grid-cols-3 gap-1.5"
            data-testid={`${prefix}filter-tour-type`}
          >
            {(
              [
                { value: "all", label: "All" },
                { value: "group", label: "Group" },
                { value: "private", label: "Private" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-testid={`${prefix}filter-tour-type-${opt.value}`}
                onClick={() => {
                  if (isMobile) {
                    setDraft((prev) => ({ ...prev, tourType: opt.value }));
                  } else {
                    setTourType(opt.value);
                    syncUrl({ tourType: opt.value });
                  }
                }}
                className={cn(
                  "rounded-[3px] border font-medium transition-colors cursor-pointer",
                  isMobile ? "min-h-[44px] py-2.5 text-sm" : "py-2 text-xs",
                  state.tourType === opt.value
                    ? "border-charcoal bg-charcoal text-ivory"
                    : "border-sand bg-ivory text-charcoal hover:bg-linen",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Max Price */}
        <div>
          <label
            htmlFor={`${prefix}filter-max-price`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Max Starting Price (EUR)
          </label>
          <select
            id={`${prefix}filter-max-price`}
            data-testid={`${prefix}filter-max-price`}
            value={state.maxPrice}
            onChange={(e) => {
              const val = e.target.value;
              if (isMobile) {
                setDraft((prev) => ({
                  ...prev,
                  maxPrice: val,
                  includeOnRequest: val ? prev.includeOnRequest : false,
                }));
              } else {
                setMaxPrice(val);
                if (!val) setIncludeOnRequest(false);
                syncUrl({
                  maxPrice: val,
                  includeOnRequest: val ? includeOnRequest : false,
                });
              }
            }}
            className={inputClass}
          >
            {MAX_PRICE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {state.maxPrice && (
            <label className="mt-2 flex min-h-[44px] sm:min-h-0 items-center justify-between gap-2 rounded-[3px] border border-sand bg-ivory px-3 py-2 text-xs cursor-pointer">
              <span className="text-charcoal">
                Include &ldquo;Price on request&rdquo;
              </span>
              <input
                type="checkbox"
                data-testid={`${prefix}filter-include-on-request`}
                checked={state.includeOnRequest}
                onChange={(e) => {
                  const checked = e.target.checked;
                  if (isMobile) {
                    setDraft((prev) => ({
                      ...prev,
                      includeOnRequest: checked,
                    }));
                  } else {
                    setIncludeOnRequest(checked);
                    syncUrl({ includeOnRequest: checked });
                  }
                }}
                className="h-4 w-4 accent-terracotta cursor-pointer"
              />
            </label>
          )}
        </div>

        {/* Activity Level */}
        <div>
          <label
            htmlFor={`${prefix}filter-difficulty`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Activity Level
          </label>
          <select
            id={`${prefix}filter-difficulty`}
            data-testid={`${prefix}filter-difficulty`}
            value={state.difficulty}
            onChange={(e) => {
              const val = e.target.value as DifficultyFilter;
              if (isMobile) {
                setDraft((prev) => ({ ...prev, difficulty: val }));
              } else {
                setDifficulty(val);
                syncUrl({ difficulty: val });
              }
            }}
            className={inputClass}
          >
            {DIFFICULTY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Guide Language */}
        <div>
          <label
            htmlFor={`${prefix}filter-language`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Guide Language
          </label>
          <select
            id={`${prefix}filter-language`}
            data-testid={`${prefix}filter-language`}
            value={state.language}
            onChange={(e) => {
              const val = e.target.value;
              if (isMobile) {
                setDraft((prev) => ({ ...prev, language: val }));
              } else {
                setLanguage(val);
                syncUrl({ language: val });
              }
            }}
            className={inputClass}
          >
            <option value="all">Any guide language</option>
            {availableLanguages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>

        {/* Family-friendly toggle */}
        <label className="flex min-h-[44px] items-center justify-between gap-3 rounded-[3px] border border-sand bg-ivory px-3.5 py-2.5 text-sm cursor-pointer">
          <span className="font-medium text-charcoal">
            Family-friendly only
          </span>
          <input
            type="checkbox"
            data-testid={`${prefix}filter-family-friendly`}
            checked={state.family}
            onChange={(e) => {
              const checked = e.target.checked;
              if (isMobile) {
                setDraft((prev) => ({ ...prev, family: checked }));
              } else {
                setFamilyOnly(checked);
                syncUrl({ family: checked });
              }
            }}
            className="h-5 w-5 accent-terracotta cursor-pointer"
          />
        </label>

        {!isMobile && activePills.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearAll}
            className="w-full"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Reset filters</span>
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      {/* Quick Departure City & Season Strips */}
      <div className="mb-4 sm:mb-6 space-y-2.5 rounded-[4px] border border-sand bg-linen/70 px-3 py-3 sm:px-4 sm:py-3.5">
        {/* Departure Cities */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.1em] text-slate">
              Departure city:
            </span>
            <button
              type="button"
              onClick={() => handleCityChange("all")}
              className={cn(
                "inline-flex min-h-[44px] lg:min-h-0 shrink-0 items-center whitespace-nowrap rounded-[2px] border px-3 py-2 lg:px-2.5 lg:py-1 text-xs font-medium transition-colors cursor-pointer",
                city === "all"
                  ? "border-charcoal bg-charcoal text-ivory"
                  : "border-sand bg-ivory text-charcoal hover:bg-linen",
              )}
            >
              All ({tours.length})
            </button>
            {DEPARTURE_HUBS.map((cityMeta) => (
              <button
                key={cityMeta.slug}
                type="button"
                onClick={() => handleCityChange(cityMeta.slug)}
                className={cn(
                  "inline-flex min-h-[44px] lg:min-h-0 shrink-0 items-center whitespace-nowrap rounded-[2px] border px-3 py-2 lg:px-2.5 lg:py-1 text-xs font-medium transition-colors cursor-pointer",
                  city === cityMeta.slug
                    ? "border-terracotta bg-terracotta text-ivory"
                    : "border-sand bg-ivory text-charcoal hover:border-charcoal/40",
                )}
              >
                {cityMeta.name}
              </button>
            ))}
          </div>

          {city === "all" && (
            <button
              type="button"
              onClick={() => handleCityChange(activeContextCity)}
              className="inline-flex min-h-[44px] lg:min-h-0 items-center self-start sm:self-auto text-xs font-semibold text-mediterranean hover:text-terracotta cursor-pointer"
            >
              Filter to {activeContextCityName} →
            </button>
          )}
        </div>

        {/* Season Filter Strip */}
        <div className="flex flex-col gap-2 border-t border-sand/70 pt-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] uppercase tracking-[0.1em] text-slate">
              <Sun className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              <span>Season:</span>
            </span>
            {SEASON_PILLS.map((pill) => (
              <button
                key={pill.value}
                type="button"
                data-testid={`season-filter-${pill.value}`}
                aria-pressed={season === pill.value}
                onClick={() => handleSeasonChange(pill.value)}
                className={cn(
                  "inline-flex min-h-[44px] lg:min-h-0 shrink-0 items-center whitespace-nowrap rounded-[2px] border px-3 py-2 lg:px-2.5 lg:py-1 text-xs font-medium transition-colors cursor-pointer",
                  season === pill.value
                    ? "border-olive bg-olive text-ivory"
                    : "border-sand bg-ivory text-charcoal hover:border-charcoal/40",
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] text-slate">
            Illustrative seasonal availability — subject to operator
            confirmation.
          </span>
        </div>
      </div>

      {/* Date + Season Contradiction Notice (never silently mutates user date/city) */}
      {dateSeasonContradiction.hasContradiction &&
        dateSeasonContradiction.dateSeason && (
          <div
            role="status"
            data-testid="date-season-contradiction"
            className="mb-5 rounded-[4px] border border-terracotta/50 bg-terracotta/10 p-4 text-sm text-charcoal"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-terracotta"
                strokeWidth={1.75}
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-charcoal">
                  Travel date and season filter do not match
                </p>
                <p className="mt-1 text-xs sm:text-sm text-charcoal/85 leading-relaxed">
                  {dateSeasonContradiction.message}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    data-testid="contradiction-switch-season"
                    onClick={() =>
                      handleSeasonChange(dateSeasonContradiction.dateSeason!)
                    }
                    className="min-h-[44px] sm:min-h-0"
                  >
                    Switch season to{" "}
                    {getSeasonShortLabel(dateSeasonContradiction.dateSeason)}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid="contradiction-all-seasons"
                    onClick={() => handleSeasonChange("all")}
                    className="min-h-[44px] sm:min-h-0 bg-ivory"
                  >
                    Show all seasons for {date}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid="contradiction-clear-date"
                    onClick={() => handleDateChange("")}
                    className="min-h-[44px] sm:min-h-0 bg-ivory"
                  >
                    Clear travel date
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Desktop Sticky Sidebar */}
        <aside
          aria-label="Catalogue filters"
          className="hidden lg:block lg:col-span-3"
        >
          <div className="sticky top-24 rounded-[4px] border border-sand bg-linen p-5">
            <div className="mb-4 flex items-center justify-between border-b border-sand pb-3">
              <h2 className="font-serif text-xl font-medium text-charcoal">
                Refine Excursions
              </h2>
              <Badge tone="ivory">{filteredTours.length}</Badge>
            </div>
            {renderFilterFields("desktop")}
          </div>
        </aside>

        {/* Main Catalogue Column */}
        <div className="min-w-0 lg:col-span-9">
          {/* Sticky Mobile Toolbar (< lg) + Desktop Header Bar (lg+) */}
          <div className="sticky top-14 sm:top-[72px] z-30 -mx-4 border-y border-sand bg-ivory/95 px-4 py-2.5 backdrop-blur-xs sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:border-t-0 lg:border-b lg:bg-transparent lg:px-0 lg:py-0 lg:pb-4 lg:backdrop-blur-none">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Mobile Filters Trigger */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="mobile-filters-open"
                onClick={openMobileFilters}
                aria-expanded={mobileFiltersOpen}
                className="min-h-[44px] px-3.5 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
                <span>Filters</span>
                {activePills.length > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-terracotta px-1.5 font-mono text-[11px] font-semibold text-ivory">
                    {activePills.length}
                  </span>
                )}
              </Button>

              {/* Results Count */}
              <p
                data-testid="catalogue-results-count"
                className="order-3 w-full pt-1 text-xs sm:text-sm text-charcoal lg:order-none lg:w-auto lg:pt-0"
              >
                <span className="font-semibold">{filteredTours.length}</span>{" "}
                <span className="text-slate">
                  excursion{filteredTours.length === 1 ? "" : "s"} found
                </span>
                {city !== "all" && (
                  <span className="text-slate">
                    {" "}
                    from{" "}
                    <strong className="font-medium text-charcoal">
                      {getDepartureHubMeta(city)?.name ?? city}
                    </strong>
                  </span>
                )}
                {season !== "all" && (
                  <span className="text-slate">
                    {" "}
                    in{" "}
                    <strong className="font-medium text-charcoal">
                      {getSeasonShortLabel(season)}
                    </strong>
                  </span>
                )}
                {date && (
                  <span className="text-slate">
                    {" "}
                    for{" "}
                    <strong className="font-medium text-charcoal">
                      {date}
                    </strong>
                  </span>
                )}
              </p>

              {/* Sort + View Toggle */}
              <div className="flex min-w-0 flex-1 items-center justify-end gap-2 lg:flex-none">
                <label htmlFor="sort-select" className="sr-only">
                  Sort excursions
                </label>
                <select
                  id="sort-select"
                  data-testid="sort-select"
                  value={sortBy}
                  onChange={(e) => {
                    const val = e.target.value as SortOption;
                    setSortBy(val);
                    syncUrl({ sort: val });
                  }}
                  className="min-h-[44px] h-11 lg:min-h-0 lg:h-9 min-w-0 flex-1 max-w-[190px] lg:max-w-none lg:flex-none rounded-[3px] border border-sand bg-ivory px-2.5 lg:px-3 text-base lg:text-xs font-medium text-charcoal focus:border-mediterranean"
                >
                  <option value="recommended">Sort: Recommended</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="duration">Duration: Shortest</option>
                </select>

                <div
                  role="group"
                  aria-label="Catalogue view mode"
                  className="inline-flex shrink-0 rounded-[3px] border border-sand bg-ivory p-0.5"
                >
                  <button
                    type="button"
                    data-testid="view-grid-btn"
                    aria-label="Editorial grid view"
                    aria-pressed={viewMode === "grid"}
                    onClick={() => {
                      setViewMode("grid");
                      syncUrl({ view: "grid" });
                    }}
                    className={cn(
                      "inline-flex h-11 w-11 lg:h-7 lg:w-8 items-center justify-center rounded-[2px] transition-colors cursor-pointer",
                      viewMode === "grid"
                        ? "bg-charcoal text-ivory"
                        : "text-slate hover:text-charcoal",
                    )}
                  >
                    <LayoutGrid
                      className="h-4 w-4 lg:h-3.5 lg:w-3.5"
                      strokeWidth={1.75}
                    />
                  </button>
                  <button
                    type="button"
                    data-testid="view-list-btn"
                    aria-label="Compact list view"
                    aria-pressed={viewMode === "list"}
                    onClick={() => {
                      setViewMode("list");
                      syncUrl({ view: "list" });
                    }}
                    className={cn(
                      "inline-flex h-11 w-11 lg:h-7 lg:w-8 items-center justify-center rounded-[2px] transition-colors cursor-pointer",
                      viewMode === "list"
                        ? "bg-charcoal text-ivory"
                        : "text-slate hover:text-charcoal",
                    )}
                  >
                    <List
                      className="h-4 w-4 lg:h-3.5 lg:w-3.5"
                      strokeWidth={1.75}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activePills.length > 0 && (
            <div className="mt-3 sm:mt-4 -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {activePills.map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={pill.onRemove}
                  className="inline-flex min-h-[44px] lg:min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-sand bg-linen px-3 py-2 lg:px-2.5 lg:py-1 text-xs font-medium text-charcoal transition-colors hover:border-terracotta hover:text-terracotta cursor-pointer"
                >
                  <span>{pill.label}</span>
                  <X className="h-3.5 w-3.5 lg:h-3 lg:w-3" strokeWidth={2} />
                </button>
              ))}
              <button
                type="button"
                data-testid="clear-filters-btn"
                onClick={handleClearAll}
                className="inline-flex min-h-[44px] lg:min-h-0 shrink-0 items-center whitespace-nowrap px-2 text-xs font-semibold text-terracotta hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          )}

          {/* Price on request notice when maxPrice excludes unpriced/sample tours */}
          {maxPrice && hiddenOnRequestCount > 0 && !includeOnRequest && (
            <div
              data-testid="on-request-price-note"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-sand bg-linen/70 px-3.5 py-2.5 text-xs text-charcoal"
            >
              <span className="inline-flex items-center gap-2 text-slate">
                <Info
                  className="h-3.5 w-3.5 shrink-0 text-mediterranean"
                  strokeWidth={1.75}
                />
                <span>
                  {hiddenOnRequestCount}{" "}
                  {hiddenOnRequestCount === 1
                    ? "excursion priced on request is"
                    : "excursions priced on request are"}{" "}
                  hidden while filtering up to €{maxPrice}.
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setIncludeOnRequest(true);
                  syncUrl({ includeOnRequest: true });
                }}
                className="inline-flex min-h-[44px] sm:min-h-0 items-center font-semibold text-mediterranean hover:text-terracotta cursor-pointer"
              >
                Show Price on request tours
              </button>
            </div>
          )}

          {/* Results Grid or Compact List */}
          {filteredTours.length === 0 ? (
            <div className="mt-8 space-y-4">
              <EmptyState
                title="No excursions are available for those exact filters"
                description="Your selected travel date and departure city have not been changed. Try one of the options below or review why matching excursions are not operating on your date."
                actionLabel="Reset filters"
                onAction={handleClearAll}
              />
              <div className="flex flex-wrap justify-center gap-2">
                {date && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDateChange("")}
                    className="min-h-[44px] sm:min-h-0"
                  >
                    Clear travel date ({date})
                  </Button>
                )}
                {season !== "all" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleSeasonChange("all")}
                    className="min-h-[44px] sm:min-h-0"
                  >
                    Show all seasons
                  </Button>
                )}
                {city !== "all" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCityChange("all")}
                    className="min-h-[44px] sm:min-h-0"
                  >
                    Show all departure cities
                  </Button>
                )}
              </div>
            </div>
          ) : viewMode === "grid" ? (
            <div
              data-testid="catalogue-results-grid"
              className="mt-5 sm:mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3"
            >
              {filteredTours.map(({ tour, dateAvailability }) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  variant="editorial"
                  preferredCitySlug={city !== "all" ? city : undefined}
                  showVerification
                  availabilityBadge={
                    date && dateAvailability
                      ? {
                          status: dateAvailability.status,
                          message: `${dateAvailability.statusLabel} · ${date}`,
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <div
              data-testid="catalogue-results-grid"
              className="mt-5 sm:mt-6 grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-1 gap-3 sm:gap-4"
            >
              {filteredTours.map(({ tour, dateAvailability }) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  variant="compact"
                  preferredCitySlug={city !== "all" ? city : undefined}
                  showVerification
                  availabilityBadge={
                    date && dateAvailability
                      ? {
                          status: dateAvailability.status,
                          message: `${dateAvailability.statusLabel} · ${date}`,
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          )}

          {/* Secondary Section: Excursions Not Available on Selected Date */}
          {date && unavailableOnDate.length > 0 && (
            <section
              data-testid="unavailable-on-date-section"
              className="mt-8 rounded-[4px] border border-sand bg-linen/70 p-4 sm:p-5"
            >
              <button
                type="button"
                aria-expanded={showUnavailablePanel}
                onClick={() => setUnavailableExpanded((prev) => !prev)}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Calendar
                    className="h-4 w-4 shrink-0 text-terracotta"
                    strokeWidth={1.75}
                  />
                  <div>
                    <h3 className="font-serif text-lg font-medium text-charcoal">
                      Not available on {date} ({unavailableOnDate.length}{" "}
                      excursion{unavailableOnDate.length === 1 ? "" : "s"})
                    </h3>
                    <p className="text-xs text-slate">
                      View why these excursions are not operating on {date} and
                      see the next illustrative date.
                    </p>
                  </div>
                </div>
                {showUnavailablePanel ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-slate" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate" />
                )}
              </button>

              {showUnavailablePanel && (
                <ul className="mt-4 divide-y divide-sand border-t border-sand">
                  {unavailableOnDate.map(
                    ({ tour, dateAvailability, nextAvailableDate }) => (
                      <li
                        key={tour.id}
                        className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/tours/${tour.slug}`}
                              className="font-serif text-base font-medium text-charcoal hover:text-terracotta"
                            >
                              {tour.title}
                            </Link>
                            <Badge
                              tone={getAvailabilityBadgeTone(
                                dateAvailability.status,
                              )}
                            >
                              {dateAvailability.statusLabel}
                            </Badge>
                          </div>
                          {dateAvailability.reason && (
                            <p className="mt-1 text-xs text-slate">
                              {dateAvailability.reason}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {nextAvailableDate && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleDateChange(nextAvailableDate)
                              }
                              className="min-h-[44px] sm:min-h-0 bg-ivory"
                            >
                              Check {nextAvailableDate}
                            </Button>
                          )}
                          <Link
                            href={`/tours/${tour.slug}`}
                            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 px-2 text-xs font-semibold text-mediterranean hover:text-terracotta"
                          >
                            <span>View tour</span>
                            <ArrowUpRight
                              className="h-3.5 w-3.5"
                              strokeWidth={1.75}
                            />
                          </Link>
                        </div>
                      </li>
                    ),
                  )}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet for Filters (draft state preserves applied filters on close) */}
      <BottomSheet
        isOpen={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Excursions"
        description="Adjust departure city, season, date, style, budget, and duration, then apply."
        dataTestId="mobile-filters-sheet"
        footer={
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              data-testid="mobile-filters-clear"
              onClick={handleClearMobileDraft}
              className="min-h-[44px] shrink-0"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              <span>Reset</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              data-testid="mobile-filters-apply"
              onClick={handleApplyMobileDraft}
              className="min-h-[44px] flex-1"
            >
              <span>Apply Filters ({draftFilteredCount})</span>
            </Button>
          </div>
        }
      >
        {renderFilterFields("mobile")}
      </BottomSheet>
    </div>
  );
}

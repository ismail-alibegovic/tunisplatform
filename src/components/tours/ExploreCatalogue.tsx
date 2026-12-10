"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { TourCard } from "@/components/tours/TourCard";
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
  isDateAvailableForTour,
  validateAvailabilityForDate,
} from "@/lib/availability";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn, toIsoDateString } from "@/lib/utils";
import {
  parseInitialCatalogueFilters,
  type DifficultyFilter,
  type DurationFilter,
  type InitialCatalogueFilters,
  type SortOption,
} from "@/components/tours/catalogueFilters";
import type {
  DepartureCity,
  DepartureHubSlug,
  ExperienceCategorySlug,
  Tour,
  TourType,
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
  category: ExperienceCategorySlug | "all";
  duration: DurationFilter;
  q: string;
  tourType: TourType | "all";
  maxPrice: string;
  family: boolean;
  difficulty: DifficultyFilter;
  language: string;
  travellers: string;
}

const EMPTY_DRAFT: FilterDraftState = {
  city: "all",
  date: "",
  category: "all",
  duration: "all",
  q: "",
  tourType: "all",
  maxPrice: "",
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
  { value: "two-day", label: "2-Day Sahara (<= 2 days)" },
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
  { value: "all", label: "All adventure levels" },
  { value: "easy", label: "Easy · Relaxed pace" },
  { value: "moderate", label: "Moderate · Light walking / riding" },
  { value: "active", label: "Active · Mountain / full outdoor" },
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

function isTourAvailableOnDate(
  tour: Tour,
  isoDate: string,
  city: DepartureHubSlug | "all",
): boolean {
  if (!isoDate) return true;
  if (city !== "all") {
    return isDateAvailableForTour(tour, isoDate, city).available;
  }
  return tour.departureOptions.some(
    (opt) =>
      opt.isAvailable &&
      validateAvailabilityForDate({
        availability: opt.availability,
        date: isoDate,
      }).available,
  );
}

function filterAndSortTours(
  tours: Tour[],
  filters: FilterDraftState,
  sortBy: SortOption,
): Tour[] {
  const qLower = filters.q.trim().toLowerCase();
  const maxPriceNum = filters.maxPrice ? Number(filters.maxPrice) : null;
  const minTravellersNum = filters.travellers ? Number(filters.travellers) : null;
  const activeCityFilter = filters.city !== "all" ? filters.city : undefined;

  const matching = tours.filter((tour) => {
    if (activeCityFilter && !tour.departureCitySlugs.includes(activeCityFilter)) {
      return false;
    }

    if (
      filters.category !== "all" &&
      tour.category !== filters.category &&
      !tour.secondaryCategories.includes(filters.category)
    ) {
      return false;
    }

    if (!matchesDuration(tour, filters.duration)) {
      return false;
    }

    if (filters.tourType !== "all" && !tour.tourTypes.includes(filters.tourType)) {
      return false;
    }

    if (filters.family && !tour.familyFriendly) {
      return false;
    }

    if (filters.difficulty !== "all" && tour.difficulty !== filters.difficulty) {
      return false;
    }

    if (filters.language !== "all" && !tour.languages.includes(filters.language)) {
      return false;
    }

    if (filters.date && !isTourAvailableOnDate(tour, filters.date, filters.city)) {
      return false;
    }

    if (maxPriceNum !== null && !Number.isNaN(maxPriceNum)) {
      const sp = getStartingPriceForTour(tour, activeCityFilter);
      if (sp.isOnRequest || sp.amount === null || sp.amount > maxPriceNum) {
        return false;
      }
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
        return false;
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
        return false;
      }
    }

    return true;
  });

  return [...matching].sort((a, b) => {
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

export function ExploreCatalogue({
  tours,
  cities,
  initialFilters,
}: ExploreCatalogueProps) {
  const router = useRouter();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const [city, setCity] = useState<DepartureHubSlug | "all">(
    initialFilters.city,
  );
  const [date, setDate] = useState<string>(initialFilters.date);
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

  // Mobile BottomSheet draft state
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const [draft, setDraft] = useState<FilterDraftState>(() => ({
    city: initialFilters.city,
    date: initialFilters.date,
    category: initialFilters.category,
    duration: initialFilters.duration,
    q: initialFilters.q,
    tourType: initialFilters.tourType,
    maxPrice: initialFilters.maxPrice,
    family: initialFilters.family,
    difficulty: initialFilters.difficulty,
    language: initialFilters.language,
    travellers: initialFilters.travellers,
  }));

  // Keep local state in sync on browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const raw: Record<string, string> = {};
      params.forEach((value, key) => {
        raw[key] = value;
      });
      const parsed = parseInitialCatalogueFilters(raw);
      setCity(parsed.city);
      setDate(parsed.date);
      setCategory(parsed.category);
      setDuration(parsed.duration);
      setQuery(parsed.q);
      setTourType(parsed.tourType);
      setMaxPrice(parsed.maxPrice);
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
      category,
      duration,
      q: query,
      tourType,
      maxPrice,
      family: familyOnly,
      difficulty,
      language,
      travellers,
      sort: sortBy,
      view: viewMode,
      ...nextState,
    };

    const params = new URLSearchParams();
    if (merged.city !== "all") params.set("city", merged.city);
    if (merged.date) params.set("date", merged.date);
    if (merged.category !== "all") params.set("category", merged.category);
    if (merged.duration !== "all") params.set("duration", merged.duration);
    if (merged.q.trim()) params.set("q", merged.q.trim());
    if (merged.tourType !== "all") params.set("tourType", merged.tourType);
    if (merged.maxPrice) params.set("maxPrice", merged.maxPrice);
    if (merged.family) params.set("family", "true");
    if (merged.difficulty !== "all") params.set("difficulty", merged.difficulty);
    if (merged.language !== "all") params.set("language", merged.language);
    if (merged.travellers) params.set("travellers", merged.travellers);
    if (merged.sort !== "recommended") params.set("sort", merged.sort);
    if (merged.view !== "grid") params.set("view", merged.view);

    const qs = params.toString();
    router.replace(qs ? `/tours?${qs}` : "/tours", { scroll: false });
  };

  const handleCityChange = (nextCity: DepartureHubSlug | "all") => {
    setCity(nextCity);
    if (nextCity !== "all") {
      setPreferredDepartureCity(nextCity);
    }
    syncUrl({ city: nextCity });
  };

  const handleClearAll = () => {
    setCity("all");
    setDate("");
    setCategory("all");
    setDuration("all");
    setQuery("");
    setTourType("all");
    setMaxPrice("");
    setFamilyOnly(false);
    setDifficulty("all");
    setLanguage("all");
    setTravellers("");
    setSortBy("recommended");
    router.replace(viewMode === "list" ? "/tours?view=list" : "/tours", {
      scroll: false,
    });
  };

  const openMobileFilters = () => {
    setDraft({
      city,
      date,
      category,
      duration,
      q: query,
      tourType,
      maxPrice,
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
    setCategory(draft.category);
    setDuration(draft.duration);
    setQuery(draft.q);
    setTourType(draft.tourType);
    setMaxPrice(draft.maxPrice);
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
      category: draft.category,
      duration: draft.duration,
      q: draft.q,
      tourType: draft.tourType,
      maxPrice: draft.maxPrice,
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
      category,
      duration,
      q: query,
      tourType,
      maxPrice,
      family: familyOnly,
      difficulty,
      language,
      travellers,
    }),
    [
      city,
      date,
      category,
      duration,
      query,
      tourType,
      maxPrice,
      familyOnly,
      difficulty,
      language,
      travellers,
    ],
  );

  const filteredTours = useMemo(
    () => filterAndSortTours(tours, committedFilters, sortBy),
    [tours, committedFilters, sortBy],
  );

  const draftFilteredCount = useMemo(
    () =>
      mobileFiltersOpen
        ? filterAndSortTours(tours, draft, sortBy).length
        : filteredTours.length,
    [tours, draft, sortBy, mobileFiltersOpen, filteredTours.length],
  );

  const activePills: { key: string; label: string; onRemove: () => void }[] = [];
  if (city !== "all") {
    activePills.push({
      key: "city",
      label: `Hub: ${getDepartureHubMeta(city)?.name ?? city}`,
      onRemove: () => handleCityChange("all"),
    });
  }
  if (date) {
    activePills.push({
      key: "date",
      label: `Date: ${date}`,
      onRemove: () => {
        setDate("");
        syncUrl({ date: "" });
      },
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
        syncUrl({ maxPrice: "" });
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
                isMobile ? "mobile-catalogue-search-input" : "catalogue-search-input"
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
            <option value="all">All 6 Departure Hubs</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
                {c.isPrimaryHub ? " (Primary Hub)" : ""}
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
            Departure Date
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
                setDate(val);
                syncUrl({ date: val });
              }
            }}
            className={cn(inputClass, "min-w-0 font-normal")}
          />
          <p className="mt-1 text-[11px] text-slate">
            Checks weekday departures, seasons, and blackout dates.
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

        {/* Tour Type */}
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
                setDraft((prev) => ({ ...prev, maxPrice: val }));
              } else {
                setMaxPrice(val);
                syncUrl({ maxPrice: val });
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
        </div>

        {/* Adventure Level */}
        <div>
          <label
            htmlFor={`${prefix}filter-difficulty`}
            className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
          >
            Adventure Level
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
          <span className="font-medium text-charcoal">Family-friendly only</span>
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
            <span>Reset All Filters</span>
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      {/* Quick Hub Strip — horizontally scrollable on mobile with 44px touch targets */}
      <div className="mb-4 sm:mb-6 rounded-[4px] border border-sand bg-linen/70 px-3 py-2.5 sm:px-4 sm:py-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.1em] text-slate">
              Hub:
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
            {DEPARTURE_HUBS.map((hub) => (
              <button
                key={hub.slug}
                type="button"
                onClick={() => handleCityChange(hub.slug)}
                className={cn(
                  "inline-flex min-h-[44px] lg:min-h-0 shrink-0 items-center whitespace-nowrap rounded-[2px] border px-3 py-2 lg:px-2.5 lg:py-1 text-xs font-medium transition-colors cursor-pointer",
                  city === hub.slug
                    ? "border-terracotta bg-terracotta text-ivory"
                    : "border-sand bg-ivory text-charcoal hover:border-charcoal/40",
                )}
              >
                {hub.name}
              </button>
            ))}
          </div>

          {city === "all" && (
            <button
              type="button"
              onClick={() => handleCityChange(activeContextCity)}
              className="inline-flex min-h-[44px] lg:min-h-0 items-center self-start sm:self-auto text-xs font-semibold text-mediterranean hover:text-terracotta cursor-pointer"
            >
              Filter to my active hub ({activeContextCityName}) →
            </button>
          )}
        </div>
      </div>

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

              {/* Results Count (single element, visible at all viewports) */}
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
                    <LayoutGrid className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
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
                    <List className="h-4 w-4 lg:h-3.5 lg:w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Active Filter Chips — horizontal scroll on mobile */}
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
                Clear all
              </button>
            </div>
          )}

          {/* Results Grid or Compact List */}
          {filteredTours.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title="No excursions match those exact filters"
                description="Try removing your date or budget constraint, switching to All Departure Hubs, or adjusting the duration filter."
                actionLabel="Reset all filters"
                onAction={handleClearAll}
              />
            </div>
          ) : viewMode === "grid" ? (
            <div
              data-testid="catalogue-results-grid"
              className="mt-5 sm:mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3"
            >
              {filteredTours.map((tour) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  variant="editorial"
                  preferredCitySlug={city !== "all" ? city : undefined}
                  showVerification
                />
              ))}
            </div>
          ) : (
            <div
              data-testid="catalogue-results-grid"
              className="mt-5 sm:mt-6 grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-1 gap-3 sm:gap-4"
            >
              {filteredTours.map((tour) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  variant="compact"
                  preferredCitySlug={city !== "all" ? city : undefined}
                  showVerification
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet for Advanced Filters (draft state, Apply + Clear All) */}
      <BottomSheet
        isOpen={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Excursions"
        description="Adjust hub, date, style, budget, and duration, then apply."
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
              <span>Clear All</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              data-testid="mobile-filters-apply"
              onClick={handleApplyMobileDraft}
              className="min-h-[44px] flex-1"
            >
              <span>
                Apply Filters ({draftFilteredCount})
              </span>
            </Button>
          </div>
        }
      >
        {renderFilterFields("mobile")}
      </BottomSheet>
    </div>
  );
}

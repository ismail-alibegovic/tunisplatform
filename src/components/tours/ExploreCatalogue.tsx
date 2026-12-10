"use client";

import { useMemo, useState } from "react";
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
import type {
  DifficultyFilter,
  DurationFilter,
  InitialCatalogueFilters,
  SortOption,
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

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
    router.replace("/tours", { scroll: false });
  };

  const filteredTours = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const maxPriceNum = maxPrice ? Number(maxPrice) : null;
    const minTravellersNum = travellers ? Number(travellers) : null;
    const activeCityFilter = city !== "all" ? city : undefined;

    const matching = tours.filter((tour) => {
      if (activeCityFilter && !tour.departureCitySlugs.includes(activeCityFilter)) {
        return false;
      }

      if (
        category !== "all" &&
        tour.category !== category &&
        !tour.secondaryCategories.includes(category)
      ) {
        return false;
      }

      if (!matchesDuration(tour, duration)) {
        return false;
      }

      if (tourType !== "all" && !tour.tourTypes.includes(tourType)) {
        return false;
      }

      if (familyOnly && !tour.familyFriendly) {
        return false;
      }

      if (difficulty !== "all" && tour.difficulty !== difficulty) {
        return false;
      }

      if (language !== "all" && !tour.languages.includes(language)) {
        return false;
      }

      if (date && !isTourAvailableOnDate(tour, date, city)) {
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
  }, [
    tours,
    city,
    category,
    duration,
    tourType,
    familyOnly,
    difficulty,
    language,
    date,
    maxPrice,
    travellers,
    query,
    sortBy,
  ]);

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

  const filterPanelContent = (
    <div className="space-y-5">
      {/* Keyword Search */}
      <div>
        <label
          htmlFor="catalogue-q"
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
            id="catalogue-q"
            type="search"
            data-testid="catalogue-search-input"
            placeholder="El Jem, Kuriat, Matmata..."
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              syncUrl({ q: val });
            }}
            className="h-10 w-full rounded-[3px] border border-sand bg-ivory pl-9 pr-3 text-sm text-charcoal placeholder:text-slate/70 focus:border-mediterranean"
          />
        </div>
      </div>

      {/* Departure City */}
      <div>
        <label
          htmlFor="filter-city"
          className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
        >
          Departure City
        </label>
        <select
          id="filter-city"
          data-testid="filter-city"
          value={city}
          onChange={(e) =>
            handleCityChange(e.target.value as DepartureHubSlug | "all")
          }
          className="h-10 w-full rounded-[3px] border border-sand bg-ivory px-3 text-sm font-medium text-charcoal focus:border-mediterranean"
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
          htmlFor="filter-date"
          className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
        >
          Departure Date
        </label>
        <input
          id="filter-date"
          type="date"
          min={minDate}
          data-testid="filter-date"
          value={date}
          onChange={(e) => {
            const val = e.target.value;
            setDate(val);
            syncUrl({ date: val });
          }}
          className="h-10 w-full rounded-[3px] border border-sand bg-ivory px-3 text-sm text-charcoal focus:border-mediterranean"
        />
        <p className="mt-1 text-[11px] text-slate">
          Checks weekday departures, seasons, and blackout dates.
        </p>
      </div>

      {/* Category */}
      <div>
        <label
          htmlFor="filter-category"
          className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
        >
          Experience Category
        </label>
        <select
          id="filter-category"
          data-testid="filter-category"
          value={category}
          onChange={(e) => {
            const val = e.target.value as ExperienceCategorySlug | "all";
            setCategory(val);
            syncUrl({ category: val });
          }}
          className="h-10 w-full rounded-[3px] border border-sand bg-ivory px-3 text-sm font-medium text-charcoal focus:border-mediterranean"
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
          htmlFor="filter-duration"
          className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
        >
          Duration
        </label>
        <select
          id="filter-duration"
          data-testid="filter-duration"
          value={duration}
          onChange={(e) => {
            const val = e.target.value as DurationFilter;
            setDuration(val);
            syncUrl({ duration: val });
          }}
          className="h-10 w-full rounded-[3px] border border-sand bg-ivory px-3 text-sm font-medium text-charcoal focus:border-mediterranean"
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
          data-testid="filter-tour-type"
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
              data-testid={`filter-tour-type-${opt.value}`}
              onClick={() => {
                setTourType(opt.value);
                syncUrl({ tourType: opt.value });
              }}
              className={cn(
                "rounded-[3px] border py-2 text-xs font-medium transition-colors cursor-pointer",
                tourType === opt.value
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
          htmlFor="filter-max-price"
          className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
        >
          Max Starting Price (EUR)
        </label>
        <select
          id="filter-max-price"
          data-testid="filter-max-price"
          value={maxPrice}
          onChange={(e) => {
            const val = e.target.value;
            setMaxPrice(val);
            syncUrl({ maxPrice: val });
          }}
          className="h-10 w-full rounded-[3px] border border-sand bg-ivory px-3 text-sm font-medium text-charcoal focus:border-mediterranean"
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
          htmlFor="filter-difficulty"
          className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
        >
          Adventure Level
        </label>
        <select
          id="filter-difficulty"
          data-testid="filter-difficulty"
          value={difficulty}
          onChange={(e) => {
            const val = e.target.value as DifficultyFilter;
            setDifficulty(val);
            syncUrl({ difficulty: val });
          }}
          className="h-10 w-full rounded-[3px] border border-sand bg-ivory px-3 text-sm font-medium text-charcoal focus:border-mediterranean"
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
          htmlFor="filter-language"
          className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate"
        >
          Guide Language
        </label>
        <select
          id="filter-language"
          data-testid="filter-language"
          value={language}
          onChange={(e) => {
            const val = e.target.value;
            setLanguage(val);
            syncUrl({ language: val });
          }}
          className="h-10 w-full rounded-[3px] border border-sand bg-ivory px-3 text-sm font-medium text-charcoal focus:border-mediterranean"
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
      <label className="flex items-center justify-between gap-3 rounded-[3px] border border-sand bg-ivory px-3.5 py-2.5 text-sm cursor-pointer">
        <span className="font-medium text-charcoal">Family-friendly only</span>
        <input
          type="checkbox"
          data-testid="filter-family-friendly"
          checked={familyOnly}
          onChange={(e) => {
            const checked = e.target.checked;
            setFamilyOnly(checked);
            syncUrl({ family: checked });
          }}
          className="h-4 w-4 accent-terracotta cursor-pointer"
        />
      </label>

      {activePills.length > 0 && (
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Quick Hub Strip */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-sand bg-linen/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-slate">
            Quick Hub Filter:
          </span>
          <button
            type="button"
            onClick={() => handleCityChange("all")}
            className={cn(
              "rounded-[2px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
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
                "rounded-[2px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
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
            className="text-xs font-semibold text-mediterranean hover:text-terracotta cursor-pointer"
          >
            Filter to my active hub ({activeContextCityName}) →
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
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
            {filterPanelContent}
          </div>
        </aside>

        {/* Main Catalogue Column */}
        <div className="lg:col-span-9">
          {/* Mobile Filter Trigger + Sort + View Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMobileFiltersOpen((open) => !open)}
                aria-expanded={mobileFiltersOpen}
                className="lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {mobileFiltersOpen ? "Hide Filters" : "Filters"}
                  {activePills.length > 0 ? ` (${activePills.length})` : ""}
                </span>
              </Button>

              <p
                data-testid="catalogue-results-count"
                className="text-sm text-charcoal"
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
            </div>

            <div className="flex items-center gap-2.5">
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
                className="h-9 rounded-[3px] border border-sand bg-ivory px-3 text-xs font-medium text-charcoal focus:border-mediterranean"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="duration">Duration: Shortest First</option>
              </select>

              <div
                role="group"
                aria-label="Catalogue view mode"
                className="inline-flex rounded-[3px] border border-sand bg-ivory p-0.5"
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
                    "inline-flex h-7 w-8 items-center justify-center rounded-[2px] transition-colors cursor-pointer",
                    viewMode === "grid"
                      ? "bg-charcoal text-ivory"
                      : "text-slate hover:text-charcoal",
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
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
                    "inline-flex h-7 w-8 items-center justify-center rounded-[2px] transition-colors cursor-pointer",
                    viewMode === "list"
                      ? "bg-charcoal text-ivory"
                      : "text-slate hover:text-charcoal",
                  )}
                >
                  <List className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Collapsible Filter Panel */}
          {mobileFiltersOpen && (
            <div className="mt-4 rounded-[4px] border border-sand bg-linen p-4 lg:hidden">
              {filterPanelContent}
            </div>
          )}

          {/* Active Filter Pills */}
          {activePills.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {activePills.map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={pill.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-sand bg-linen px-2.5 py-1 text-xs font-medium text-charcoal transition-colors hover:border-terracotta hover:text-terracotta cursor-pointer"
                >
                  <span>{pill.label}</span>
                  <X className="h-3 w-3" strokeWidth={2} />
                </button>
              ))}
              <button
                type="button"
                data-testid="clear-filters-btn"
                onClick={handleClearAll}
                className="text-xs font-semibold text-terracotta hover:underline ml-1 cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Results Grid or List */}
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
              className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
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
              className="mt-6 flex flex-col gap-4"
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
    </div>
  );
}

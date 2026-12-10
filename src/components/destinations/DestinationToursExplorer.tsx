"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Filter,
  RotateCcw,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { TourCard } from "@/components/tours/TourCard";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { EXPERIENCE_CATEGORIES } from "@/config/navigation";
import {
  checkDateSeasonContradiction,
  getSeasonLabel,
  getSeasonShortLabel,
  isDateAvailableForTour,
  isTourAvailableInSeason,
} from "@/lib/availability";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn, formatDisplayDate } from "@/lib/utils";
import {
  SEASON_FILTERS,
  type DepartureHubSlug,
  type ExperienceCategorySlug,
  type SeasonFilter,
  type Tour,
} from "@/types/domain";

export interface DestinationToursExplorerProps {
  citySlug: DepartureHubSlug;
  cityName: string;
  tours: Tour[];
}

type DurationFilter = "all" | "half-day" | "full-day" | "multi-day";

const DURATION_LABELS: Record<DurationFilter, string> = {
  all: "Any duration",
  "half-day": "Half-Day (≤ 5.5h)",
  "full-day": "Full-Day (> 5.5h)",
  "multi-day": "2-Day Overnight",
};

export function DestinationToursExplorer({
  citySlug,
  cityName,
  tours,
}: DestinationToursExplorerProps) {
  const [season, setSeason] = useState<SeasonFilter>("all");
  const [category, setCategory] = useState<ExperienceCategorySlug | "all">(
    "all",
  );
  const [duration, setDuration] = useState<DurationFilter>("all");
  const [maxPriceEur, setMaxPriceEur] = useState<number | "all">("all");
  const [checkDate, setCheckDate] = useState<string>("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const seasonCounts = useMemo(() => {
    const counts: Record<SeasonFilter, number> = {
      all: tours.length,
      summer: 0,
      autumn: 0,
      winter: 0,
      spring: 0,
    };
    for (const s of ["summer", "autumn", "winter", "spring"] as const) {
      counts[s] = tours.filter((tour) =>
        isTourAvailableInSeason(tour, s, citySlug),
      ).length;
    }
    return counts;
  }, [tours, citySlug]);

  const dateSeasonContradiction = useMemo(
    () => checkDateSeasonContradiction(checkDate || undefined, season),
    [checkDate, season],
  );

  const filteredTours = useMemo(() => {
    return tours.filter((tour) => {
      if (season !== "all" && !isTourAvailableInSeason(tour, season, citySlug)) {
        return false;
      }

      if (
        category !== "all" &&
        tour.category !== category &&
        !tour.secondaryCategories.includes(category)
      ) {
        return false;
      }

      if (duration === "multi-day" && tour.durationDays < 2) {
        return false;
      }
      if (
        duration === "half-day" &&
        (tour.durationDays > 1 || tour.durationHours > 5.5)
      ) {
        return false;
      }
      if (
        duration === "full-day" &&
        (tour.durationDays > 1 || tour.durationHours <= 5.5)
      ) {
        return false;
      }

      if (maxPriceEur !== "all") {
        const start = getStartingPriceForTour(tour, citySlug);
        if (
          start.isOnRequest ||
          start.amount === null ||
          start.amount > maxPriceEur
        ) {
          return false;
        }
      }

      if (checkDate) {
        const check = isDateAvailableForTour(tour, checkDate, citySlug);
        if (!check.available) {
          return false;
        }
      }

      return true;
    });
  }, [tours, season, category, duration, maxPriceEur, checkDate, citySlug]);

  const activeFilterCount =
    (season !== "all" ? 1 : 0) +
    (category !== "all" ? 1 : 0) +
    (duration !== "all" ? 1 : 0) +
    (maxPriceEur !== "all" ? 1 : 0) +
    (checkDate !== "" ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  const resetFilters = () => {
    setSeason("all");
    setCategory("all");
    setDuration("all");
    setMaxPriceEur("all");
    setCheckDate("");
  };

  const renderFilterFields = (idPrefix: string) => (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Category Filter */}
      <div>
        <label
          htmlFor={`${idPrefix}-cat-${citySlug}`}
          className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
        >
          Category
        </label>
        <select
          id={`${idPrefix}-cat-${citySlug}`}
          value={category}
          onChange={(e) =>
            setCategory(e.target.value as ExperienceCategorySlug | "all")
          }
          className="mt-1.5 min-h-[44px] w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base md:text-sm text-charcoal"
        >
          <option value="all">All categories</option>
          {EXPERIENCE_CATEGORIES.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Duration Filter */}
      <div>
        <label
          htmlFor={`${idPrefix}-dur-${citySlug}`}
          className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
        >
          Duration
        </label>
        <select
          id={`${idPrefix}-dur-${citySlug}`}
          value={duration}
          onChange={(e) => setDuration(e.target.value as DurationFilter)}
          className="mt-1.5 min-h-[44px] w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base md:text-sm text-charcoal"
        >
          <option value="all">Any duration</option>
          <option value="half-day">Short &amp; Half-Day (≤ 5.5h)</option>
          <option value="full-day">Full-Day (&gt; 5.5h)</option>
          <option value="multi-day">2-Day Sahara Overnight</option>
        </select>
      </div>

      {/* Max Price Filter */}
      <div>
        <label
          htmlFor={`${idPrefix}-price-${citySlug}`}
          className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
        >
          Max Starting Price
        </label>
        <select
          id={`${idPrefix}-price-${citySlug}`}
          value={String(maxPriceEur)}
          onChange={(e) =>
            setMaxPriceEur(
              e.target.value === "all" ? "all" : Number(e.target.value),
            )
          }
          className="mt-1.5 min-h-[44px] w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base md:text-sm text-charcoal"
        >
          <option value="all">Any budget</option>
          <option value="50">Up to €50</option>
          <option value="85">Up to €85</option>
          <option value="150">Up to €150</option>
          <option value="250">Up to €250</option>
        </select>
      </div>

      {/* Date Availability Filter */}
      <div>
        <label
          htmlFor={`${idPrefix}-date-${citySlug}`}
          className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
        >
          <Calendar className="h-3.5 w-3.5 text-mediterranean" />
          <span>Check Travel Date</span>
        </label>
        <input
          id={`${idPrefix}-date-${citySlug}`}
          type="date"
          value={checkDate}
          onChange={(e) => setCheckDate(e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base md:text-sm text-charcoal"
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Interactive Seasonal + Attribute Filter Strip */}
      <div className="rounded-[4px] border border-sand bg-linen/70 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal
              className="h-4 w-4 shrink-0 text-terracotta"
              strokeWidth={1.75}
            />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-charcoal truncate">
              Filter Excursions from {cityName}
            </span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <span
              className="font-mono text-xs text-slate"
              data-testid="dest-tours-count"
            >
              {filteredTours.length} of {tours.length} tours
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="hidden md:inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-mediterranean hover:text-terracotta cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Seasonal Browsing Pills (always visible on mobile & desktop) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
              <Sun className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              <span>Browse by Season</span>
            </span>
            <span className="text-[11px] text-slate">
              Illustrative seasonal availability — subject to operator
              confirmation.
            </span>
          </div>

          <div
            role="group"
            aria-label={`Filter ${cityName} excursions by season`}
            className="flex flex-nowrap gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x sm:flex-wrap sm:overflow-visible sm:pb-0 sm:mx-0 sm:px-0"
          >
            {SEASON_FILTERS.map((s) => {
              const active = season === s;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSeason(s)}
                  data-testid={`dest-season-${s}`}
                  className={cn(
                    "inline-flex min-h-[44px] sm:min-h-[38px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-[3px] border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "border-terracotta bg-terracotta text-ivory"
                      : "border-sand bg-ivory text-charcoal hover:bg-linen",
                  )}
                >
                  <span>{getSeasonShortLabel(s)}</span>
                  <span
                    className={cn(
                      "font-mono text-[10px]",
                      active ? "text-ivory/85" : "text-slate",
                    )}
                  >
                    ({seasonCounts[s]})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile compact filter bar (<md) */}
        <div className="flex flex-wrap items-center gap-2.5 md:hidden">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            data-testid="dest-mobile-filter-trigger"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[3px] border border-sand bg-ivory px-4 py-2 text-sm font-semibold text-charcoal transition-colors hover:border-charcoal/40 cursor-pointer"
          >
            <SlidersHorizontal
              className="h-4 w-4 text-terracotta"
              strokeWidth={1.75}
            />
            <span>
              More Filters
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[3px] border border-sand bg-ivory px-3.5 py-2 text-xs font-semibold text-mediterranean hover:text-terracotta cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Active filter summary line on mobile */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 md:hidden">
            {season !== "all" && (
              <Badge tone="terracotta">{getSeasonLabel(season)}</Badge>
            )}
            {category !== "all" && (
              <Badge tone="terracotta">
                {EXPERIENCE_CATEGORIES.find((c) => c.slug === category)?.name ??
                  category}
              </Badge>
            )}
            {duration !== "all" && (
              <Badge tone="mediterranean">{DURATION_LABELS[duration]}</Badge>
            )}
            {maxPriceEur !== "all" && (
              <Badge tone="linen">Up to €{maxPriceEur}</Badge>
            )}
            {checkDate && (
              <Badge tone="olive">{formatDisplayDate(checkDate)}</Badge>
            )}
          </div>
        )}

        {/* Desktop & Tablet inline filter grid (md+) */}
        <div className="hidden md:block pt-1">{renderFilterFields("dest")}</div>

        {/* Date / Season Contradiction Banner */}
        {dateSeasonContradiction.hasContradiction && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[3px] border border-terracotta/40 bg-terracotta/10 px-3.5 py-2.5 text-xs text-charcoal leading-relaxed"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-hover" />
            <span>{dateSeasonContradiction.message}</span>
          </div>
        )}

        {checkDate && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-mediterranean/25 bg-ivory px-3.5 py-2.5 text-xs text-charcoal">
            <span>
              Showing excursions with illustrative departures from{" "}
              <strong>{cityName}</strong> on{" "}
              <strong>{formatDisplayDate(checkDate)}</strong>
              {season !== "all" ? ` · ${getSeasonShortLabel(season)} filter` : ""}
              .
            </span>
            <Badge tone="mediterranean">
              {filteredTours.length} available
            </Badge>
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet for Filters (<md) */}
      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={`Filter ${cityName} Excursions`}
        description="Narrow departures from this city by season, category, duration, budget, or travel date."
        closeLabel="Close filters"
        dataTestId="dest-mobile-filter-sheet"
        footer={
          <div className="flex items-center gap-3">
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                className="min-h-[44px] shrink-0"
              >
                Reset
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              onClick={() => setSheetOpen(false)}
              className="min-h-[44px] flex-1"
            >
              Show {filteredTours.length} Excursion
              {filteredTours.length === 1 ? "" : "s"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label
              htmlFor={`dest-sheet-season-${citySlug}`}
              className="block font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
            >
              Season
            </label>
            <select
              id={`dest-sheet-season-${citySlug}`}
              value={season}
              onChange={(e) => setSeason(e.target.value as SeasonFilter)}
              className="mt-1.5 min-h-[44px] w-full rounded-[3px] border border-sand bg-ivory px-3 py-2 text-base text-charcoal"
            >
              {SEASON_FILTERS.map((s) => (
                <option key={s} value={s}>
                  {getSeasonLabel(s)} ({seasonCounts[s]})
                </option>
              ))}
            </select>
          </div>
          {renderFilterFields("dest-sheet")}
        </div>
      </BottomSheet>

      {/* Results Grid */}
      {filteredTours.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredTours.map((tour) => (
            <TourCard
              key={tour.id}
              tour={tour}
              preferredCitySlug={citySlug}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Filter className="h-5 w-5" strokeWidth={1.5} />}
          title={`No ${cityName} excursions match those filters`}
          description="Try switching to All seasons, clearing the travel date, or widening your budget filter to view all excursions departing from this city."
          actionLabel="Show all departures"
          onAction={resetFilters}
          secondaryAction={
            <Button
              type="button"
              variant="outline"
              onClick={() => setCheckDate("")}
              className={!checkDate ? "hidden" : "min-h-[44px]"}
            >
              Clear travel date
            </Button>
          }
        />
      )}
    </div>
  );
}

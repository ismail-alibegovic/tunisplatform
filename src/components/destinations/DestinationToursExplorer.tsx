"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Filter,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { TourCard } from "@/components/tours/TourCard";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { EXPERIENCE_CATEGORIES } from "@/config/navigation";
import { isDateAvailableForTour } from "@/lib/availability";
import { getStartingPriceForTour } from "@/lib/pricing";
import { formatDisplayDate } from "@/lib/utils";
import type {
  DepartureHubSlug,
  ExperienceCategorySlug,
  Tour,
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
  const [category, setCategory] = useState<ExperienceCategorySlug | "all">(
    "all",
  );
  const [duration, setDuration] = useState<DurationFilter>("all");
  const [maxPriceEur, setMaxPriceEur] = useState<number | "all">("all");
  const [checkDate, setCheckDate] = useState<string>("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const filteredTours = useMemo(() => {
    return tours.filter((tour) => {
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
  }, [tours, category, duration, maxPriceEur, checkDate, citySlug]);

  const activeFilterCount =
    (category !== "all" ? 1 : 0) +
    (duration !== "all" ? 1 : 0) +
    (maxPriceEur !== "all" ? 1 : 0) +
    (checkDate !== "" ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  const resetFilters = () => {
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
          <span>Check Date Availability</span>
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
      {/* Interactive Filter Strip (compact toolbar on mobile, 4-col inline on md+) */}
      <div className="rounded-[4px] border border-sand bg-linen/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 md:border-b md:border-sand md:pb-3.5">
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
              {filteredTours.length} of {tours.length} operating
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

        {/* Mobile compact filter bar (<md) */}
        <div className="mt-3 flex flex-wrap items-center gap-2.5 md:hidden">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            data-testid="dest-mobile-filter-trigger"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[3px] border border-sand bg-ivory px-4 py-2 text-sm font-semibold text-charcoal transition-colors hover:border-charcoal/40 cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4 text-terracotta" strokeWidth={1.75} />
            <span>
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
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
          <div className="mt-3 flex flex-wrap items-center gap-2 md:hidden">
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
        <div className="mt-4 hidden md:block">{renderFilterFields("dest")}</div>

        {checkDate && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-mediterranean/25 bg-ivory px-3.5 py-2.5 text-xs text-charcoal">
            <span>
              Showing excursions with scheduled departures from{" "}
              <strong>{cityName}</strong> on{" "}
              <strong>{formatDisplayDate(checkDate)}</strong>.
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
        description="Narrow scheduled departures by category, duration, budget, or travel date."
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
        {renderFilterFields("dest-sheet")}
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
          description="Try clearing the date availability check or raising your maximum price filter to view all scheduled departures from this hub."
          actionLabel="Show all departures"
          onAction={resetFilters}
          secondaryAction={
            <Button
              type="button"
              variant="outline"
              onClick={() => setCheckDate("")}
              className={!checkDate ? "hidden" : "min-h-[44px]"}
            >
              Clear date check
            </Button>
          }
        />
      )}
    </div>
  );
}

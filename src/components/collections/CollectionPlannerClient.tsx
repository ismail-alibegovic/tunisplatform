"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { DEPARTURE_HUBS, getDepartureHubMeta } from "@/config/navigation";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatPrice } from "@/lib/currency";
import type { ExtendedCollection } from "@/lib/data";
import { getStartingPriceForTour } from "@/lib/pricing";
import type { DepartureHubSlug, Tour } from "@/types/domain";
import { cn } from "@/lib/utils";

export interface CollectionResolvedItem {
  tour: Tour;
  recommendedDay?: number;
  editorialNote?: string;
}

export interface CollectionPlannerClientProps {
  collection: ExtendedCollection;
  items: CollectionResolvedItem[];
}

export function CollectionPlannerClient({
  collection,
  items,
}: CollectionPlannerClientProps) {
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const [hubOverride, setHubOverride] = useState<DepartureHubSlug | null>(null);

  const selectedHub: DepartureHubSlug =
    hubOverride ??
    (isHydrated ? preferredDepartureCity : collection.recommendedHub);

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    items
      .filter((item) =>
        item.tour.departureCitySlugs.includes(collection.recommendedHub),
      )
      .map((item) => item.tour.slug),
  );

  const selectedHubMeta = getDepartureHubMeta(selectedHub);

  const toggleSlug = (slug: string) => {
    setSelectedSlugs((current) =>
      current.includes(slug)
        ? current.filter((item) => item !== slug)
        : [...current, slug],
    );
  };

  const selectAllCompatible = () => {
    setSelectedSlugs(
      items
        .filter((item) => item.tour.departureCitySlugs.includes(selectedHub))
        .map((item) => item.tour.slug),
    );
  };

  const clearSelection = () => {
    setSelectedSlugs([]);
  };

  const selectionAnalysis = useMemo(() => {
    const selectedItems = items.filter((item) =>
      selectedSlugs.includes(item.tour.slug),
    );

    const incompatibleItems = selectedItems.filter(
      (item) => !item.tour.departureCitySlugs.includes(selectedHub),
    );

    let perPersonSum = 0;
    let flatCharterCount = 0;
    let flatCharterSum = 0;
    let onRequestCount = 0;

    for (const item of selectedItems) {
      const compatible = item.tour.departureCitySlugs.includes(selectedHub);
      const start = getStartingPriceForTour(
        item.tour,
        compatible ? selectedHub : undefined,
      );

      if (start.isOnRequest || start.amount === null) {
        onRequestCount += 1;
      } else if (start.basis === "per-person") {
        perPersonSum += start.amount;
      } else {
        flatCharterCount += 1;
        flatCharterSum += start.amount;
      }
    }

    return {
      selectedItems,
      incompatibleItems,
      perPersonSum,
      flatCharterCount,
      flatCharterSum,
      onRequestCount,
    };
  }, [items, selectedSlugs, selectedHub]);

  const tripBuilderHref = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedSlugs.length > 0) {
      params.set("tours", selectedSlugs.join(","));
    }
    params.set("collection", collection.slug);
    params.set("city", selectedHub);
    return `/build-your-trip?${params.toString()}`;
  }, [selectedSlugs, collection.slug, selectedHub]);

  return (
    <div className="space-y-8">
      {/* Departure Hub Compatibility Toolbar */}
      <div className="rounded-[4px] border border-sand bg-linen/75 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-mediterranean">
              Departure Compatibility Check
            </p>
            <h2 className="mt-1 font-serif text-xl sm:text-2xl font-medium text-charcoal">
              Select Your Departure Hub &amp; Pick Excursions
            </h2>
            <p className="mt-1 text-xs text-slate">
              Recommended hub for this collection:{" "}
              <strong className="text-charcoal">
                {getDepartureHubMeta(collection.recommendedHub)?.name ??
                  collection.recommendedHub}
              </strong>
              . Switch hubs to check pickup compatibility before sending to the
              Trip Builder.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="collection-hub-select"
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate"
            >
              Depart from:
            </label>
            <select
              id="collection-hub-select"
              value={selectedHub}
              onChange={(e) => {
                const next = e.target.value as DepartureHubSlug;
                setHubOverride(next);
                setPreferredDepartureCity(next);
              }}
              data-testid="collection-hub-select"
              className="rounded-[3px] border border-sand bg-ivory px-3 py-2 text-sm font-medium text-charcoal"
            >
              {DEPARTURE_HUBS.map((hub) => (
                <option key={hub.slug} value={hub.slug}>
                  {hub.name}
                  {hub.slug === collection.recommendedHub
                    ? " (Recommended)"
                    : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={selectAllCompatible}
              className="font-semibold text-mediterranean hover:text-terracotta cursor-pointer"
            >
              Select all compatible from {selectedHubMeta?.name}
            </button>
            <span className="text-sand">·</span>
            <button
              type="button"
              onClick={clearSelection}
              className="text-slate hover:text-charcoal cursor-pointer"
            >
              Clear selection
            </button>
          </div>
          <span className="font-mono text-charcoal">
            {selectedSlugs.length} of {items.length} selected
          </span>
        </div>
      </div>

      {/* Excursion Selection List */}
      <div className="space-y-4">
        {items.map(({ tour, recommendedDay, editorialNote }, index) => {
          const isChecked = selectedSlugs.includes(tour.slug);
          const isCompatible = tour.departureCitySlugs.includes(selectedHub);
          const cover =
            tour.images.find((i) => i.isPrimary) ?? tour.images[0] ?? null;
          const start = getStartingPriceForTour(
            tour,
            isCompatible ? selectedHub : undefined,
          );
          const compatibleCityNames = tour.departureCitySlugs
            .map((s) => getDepartureHubMeta(s)?.name ?? s)
            .join(", ");

          return (
            <div
              key={tour.id}
              className={cn(
                "rounded-[4px] border bg-ivory transition-colors overflow-hidden",
                isChecked
                  ? isCompatible
                    ? "border-terracotta/70"
                    : "border-mediterranean"
                  : "border-sand",
              )}
            >
              <div className="flex flex-col md:flex-row">
                {/* Image */}
                <div className="relative aspect-[16/10] w-full md:w-64 md:shrink-0 bg-linen">
                  <Link href={`/tours/${tour.slug}`} className="block h-full w-full">
                    {cover && (
                      <Image
                        src={cover.src}
                        alt={cover.alt}
                        fill
                        sizes="(max-width: 768px) 100vw, 256px"
                        className="object-cover"
                      />
                    )}
                  </Link>
                  <div className="absolute left-3 top-3 pointer-events-none">
                    <Badge tone="ivory" className="bg-ivory/95">
                      {recommendedDay
                        ? `Suggested Day ${recommendedDay}`
                        : `Option 0${index + 1}`}
                    </Badge>
                  </div>
                </div>

                {/* Details + Checkbox */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <label className="inline-flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSlug(tour.slug)}
                          data-testid={`collection-select-${tour.slug}`}
                          className="mt-1 h-4 w-4 rounded-[2px] border-sand accent-terracotta cursor-pointer"
                        />
                        <div>
                          <span className="font-serif text-xl sm:text-2xl font-medium text-charcoal">
                            {tour.title}
                          </span>
                          <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-slate">
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Clock className="h-3.5 w-3.5 text-terracotta" />
                              {tour.durationLabel}
                            </span>
                            <span className="text-sand">·</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-mediterranean" />
                              {tour.destinationRegion}
                            </span>
                          </div>
                        </div>
                      </label>

                      <div className="text-right shrink-0">
                        {!start.isOnRequest && start.amount !== null ? (
                          <div>
                            <span className="block text-[10px] font-mono uppercase tracking-[0.08em] text-slate">
                              From
                            </span>
                            <span className="font-serif text-xl font-semibold text-charcoal">
                              {formatPrice(start.amount, start.currency)}
                            </span>
                            <span className="block text-[11px] text-slate">
                              {start.basis === "per-person"
                                ? "per person"
                                : start.basis === "per-vehicle"
                                  ? "per vehicle"
                                  : "per group"}
                            </span>
                          </div>
                        ) : (
                          <span className="font-serif text-base font-medium text-mediterranean">
                            Price on request
                          </span>
                        )}
                      </div>
                    </div>

                    {editorialNote && (
                      <p className="mt-3 text-sm text-charcoal/85 leading-relaxed">
                        {editorialNote}
                      </p>
                    )}
                  </div>

                  {/* Live Compatibility Status & Link */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand/80 pt-3">
                    {isCompatible ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-olive">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        Departs directly from {selectedHubMeta?.name}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-terracotta-hover">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        Not scheduled from {selectedHubMeta?.name} (departs:{" "}
                        {compatibleCityNames})
                      </span>
                    )}

                    <Link
                      href={`/tours/${tour.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
                    >
                      <span>View full dossier</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Combined Starting Estimate & Trip Builder Hand-off */}
      <div className="rounded-[4px] border border-sand bg-linen p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-terracotta">
              Collection Selection Summary
            </p>
            <h3 className="font-serif text-2xl font-medium text-charcoal">
              {selectionAnalysis.selectedItems.length === 0
                ? "Select at least one excursion above"
                : `${selectionAnalysis.selectedItems.length} excursion${selectionAnalysis.selectedItems.length > 1 ? "s" : ""} ready for ${selectedHubMeta?.name}`}
            </h3>

            {selectionAnalysis.selectedItems.length > 0 && (
              <div className="space-y-1.5 text-sm text-charcoal/85">
                {selectionAnalysis.perPersonSum > 0 && (
                  <p>
                    Estimated combined per-person starting base:{" "}
                    <strong className="font-serif text-lg text-charcoal">
                      From {formatPrice(selectionAnalysis.perPersonSum, "EUR")}
                    </strong>{" "}
                    <span className="text-xs text-slate">
                      / adult (shared departures)
                    </span>
                  </p>
                )}
                {selectionAnalysis.flatCharterCount > 0 && (
                  <p className="text-xs text-slate">
                    Includes {selectionAnalysis.flatCharterCount} flat-rate
                    private vehicle/boat excursion
                    {selectionAnalysis.flatCharterCount > 1 ? "s" : ""} starting
                    from {formatPrice(selectionAnalysis.flatCharterSum, "EUR")}{" "}
                    total per group/vehicle.
                  </p>
                )}
                {selectionAnalysis.onRequestCount > 0 && (
                  <p className="text-xs font-medium text-mediterranean">
                    Includes {selectionAnalysis.onRequestCount} on-request
                    excursion
                    {selectionAnalysis.onRequestCount > 1 ? "s" : ""} — final
                    combined price requires operator confirmation.
                  </p>
                )}
                {selectionAnalysis.incompatibleItems.length > 0 && (
                  <p className="text-xs font-medium text-terracotta-hover">
                    Note: {selectionAnalysis.incompatibleItems.length} selected
                    excursion
                    {selectionAnalysis.incompatibleItems.length > 1 ? "s do" : " does"}{" "}
                    not depart from {selectedHubMeta?.name}. The Trip Builder
                    will flag hub mismatches so you can adjust or request a
                    custom transfer.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href={tripBuilderHref}
              data-testid="send-collection-to-builder"
              className={buttonVariants({
                variant: "primary",
                size: "lg",
                className:
                  selectionAnalysis.selectedItems.length === 0
                    ? "pointer-events-none opacity-50"
                    : "",
              })}
              aria-disabled={selectionAnalysis.selectedItems.length === 0}
            >
              <Compass className="h-4 w-4" />
              <span>Send Selected to Trip Builder</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/build-your-trip?collection=${collection.slug}`}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <Check className="h-4 w-4" />
              <span>Load Full Blueprint</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

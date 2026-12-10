"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, Compass, Moon } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { formatPrice } from "@/lib/currency";
import { getStartingPriceForTour } from "@/lib/pricing";
import { cn, formatMinutes } from "@/lib/utils";
import type { Tour } from "@/types/domain";

const SaharaRouteMapInner = dynamic(
  () =>
    import("@/components/sahara/SaharaRouteMapInner").then(
      (mod) => mod.SaharaRouteMapInner,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[440px] w-full bg-linen animate-pulse" />
    ),
  },
);

export interface SaharaRouteOverviewProps {
  saharaTours: Tour[];
}

export function SaharaRouteOverview({ saharaTours }: SaharaRouteOverviewProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    saharaTours[0]?.slug ?? "",
  );

  const activeTour =
    saharaTours.find((t) => t.slug === selectedSlug) ?? saharaTours[0];

  const [activeCheckpointId, setActiveCheckpointId] = useState<string>(
    activeTour?.checkpoints[1]?.id ?? activeTour?.checkpoints[0]?.id ?? "",
  );

  if (!activeTour) return null;

  const startingPrice = getStartingPriceForTour(activeTour, "monastir");

  const handleSelectTour = (tour: Tour) => {
    setSelectedSlug(tour.slug);
    setActiveCheckpointId(
      tour.checkpoints[1]?.id ?? tour.checkpoints[0]?.id ?? "",
    );
  };

  return (
    <div className="space-y-6">
      {/* Route Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Select 2-day Sahara route"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {saharaTours.map((tour) => {
          const isSelected = tour.slug === activeTour.slug;
          const sp = getStartingPriceForTour(tour, "monastir");
          return (
            <button
              key={tour.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectTour(tour)}
              className={cn(
                "flex flex-col justify-between rounded-[4px] border p-4 text-left transition-colors cursor-pointer",
                isSelected
                  ? "border-charcoal bg-charcoal text-ivory"
                  : "border-sand bg-ivory text-charcoal hover:border-charcoal/40 hover:bg-linen",
              )}
            >
              <div>
                <span
                  className={cn(
                    "font-mono text-[10px] uppercase tracking-[0.1em]",
                    isSelected ? "text-sand" : "text-terracotta",
                  )}
                >
                  {tour.durationLabel}
                </span>
                <p className="mt-1.5 font-serif text-lg font-medium leading-snug">
                  {tour.title}
                </p>
              </div>
              <p
                className={cn(
                  "mt-3 font-mono text-xs",
                  isSelected ? "text-ivory/85" : "text-slate",
                )}
              >
                {!sp.isOnRequest && sp.amount !== null
                  ? `From ${formatPrice(sp.amount, sp.currency)}`
                  : "Private · On request"}
              </p>
            </button>
          );
        })}
      </div>

      {/* Synchronized Map & Checkpoint List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-[4px] border border-sand bg-ivory p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
            <div>
              <Badge tone="terracotta">
                {activeTour.checkpoints.length} Checkpoints · 2 Days
              </Badge>
              <h3 className="mt-2 font-serif text-2xl font-medium text-charcoal">
                {activeTour.title}
              </h3>
            </div>
            <Link
              href={`/tours/${activeTour.slug}`}
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <span>Open Tour</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <ol className="mt-4 divide-y divide-sand">
            {activeTour.checkpoints.map((cp) => {
              const isSelected = cp.id === activeCheckpointId;
              return (
                <li key={cp.id}>
                  <button
                    type="button"
                    onClick={() => setActiveCheckpointId(cp.id)}
                    className={cn(
                      "flex w-full items-start gap-3 py-3 px-2 text-left transition-colors rounded-[3px] cursor-pointer",
                      isSelected ? "bg-linen" : "hover:bg-linen/50",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold",
                        cp.type === "overnight"
                          ? "bg-terracotta text-ivory"
                          : cp.day === 1
                            ? "bg-mediterranean text-ivory"
                            : "bg-olive text-ivory",
                      )}
                    >
                      {cp.order}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate">
                        <span className="font-semibold text-charcoal">
                          Day {cp.day}
                        </span>
                        <span>·</span>
                        <span>{cp.illustrativeTime}</span>
                        {cp.durationMinutes > 0 && (
                          <>
                            <span>·</span>
                            <span>{formatMinutes(cp.durationMinutes)}</span>
                          </>
                        )}
                        {cp.type === "overnight" && (
                          <span className="inline-flex items-center gap-1 text-terracotta">
                            <Moon className="h-3 w-3" strokeWidth={1.75} />
                            Overnight
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-serif text-base font-medium text-charcoal">
                        {cp.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate leading-relaxed">
                        {cp.summary}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4 text-xs">
            <span className="text-slate">
              Starting from Monastir:{" "}
              <strong className="text-charcoal">
                {!startingPrice.isOnRequest && startingPrice.amount !== null
                  ? formatPrice(startingPrice.amount, startingPrice.currency)
                  : "Price on request"}
              </strong>
            </span>
            <Link
              href={`/build-your-trip?tours=${activeTour.slug}`}
              className="font-semibold text-mediterranean hover:text-terracotta"
            >
              Add to Build Your Trip →
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden rounded-[4px] border border-sand bg-linen">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand bg-ivory px-4 py-2.5 text-xs text-slate">
            <span className="inline-flex items-center gap-1.5 font-medium text-charcoal">
              <Compass className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              <span>Schematic Sahara Route (Day 1 & Day 2)</span>
            </span>
            <span className="font-mono text-[11px]">
              Blue: Day 1 · Terracotta: Overnight · Olive: Day 2
            </span>
          </div>
          <SaharaRouteMapInner
            checkpoints={activeTour.checkpoints}
            activeCheckpointId={activeCheckpointId}
            onSelectCheckpoint={setActiveCheckpointId}
          />
        </div>
      </div>
    </div>
  );
}

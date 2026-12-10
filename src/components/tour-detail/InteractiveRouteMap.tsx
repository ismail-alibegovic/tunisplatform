"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Compass, Maximize2, RotateCcw } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import type { DepartureCity, TourCheckpoint } from "@/types/domain";

const LeafletRouteCanvas = dynamic(() => import("./LeafletRouteCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[360px] sm:h-[420px] w-full items-center justify-center rounded-[3px] border border-sand bg-linen text-sm text-slate">
      Loading interactive route map...
    </div>
  ),
});

export interface InteractiveRouteMapProps {
  tourTitle: string;
  departureCity: DepartureCity;
  checkpoints: TourCheckpoint[];
  activeCheckpointId: string | null;
  focusRequestTick: number;
  onSelectCheckpoint: (checkpointId: string) => void;
  onResetOverview?: () => void;
}

export function InteractiveRouteMap({
  tourTitle,
  departureCity,
  checkpoints,
  activeCheckpointId,
  focusRequestTick,
  onSelectCheckpoint,
  onResetOverview,
}: InteractiveRouteMapProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [localResetKey, setLocalResetKey] = useState(0);

  const hasOvernight = checkpoints.some((cp) => cp.type === "overnight");
  const activeCheckpoint = checkpoints.find(
    (cp) => cp.id === activeCheckpointId,
  );

  const handleResetView = () => {
    setLocalResetKey((prev) => prev + 1);
    onResetOverview?.();
  };

  return (
    <section
      aria-label="Interactive route map"
      data-testid="interactive-route-map"
      className="rounded-[4px] border border-sand bg-ivory p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate">
            Route Geography · Ex {departureCity.name}
          </p>
          <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-charcoal">
            Interactive Route Map
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetView}
            data-testid="map-reset-view-btn"
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-sand bg-linen px-3 py-1.5 text-xs font-medium text-charcoal transition-colors hover:bg-linen-deep cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Reset overview</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            data-testid="map-fullscreen-btn"
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-mediterranean/35 bg-mediterranean/10 px-3 py-1.5 text-xs font-semibold text-mediterranean transition-colors hover:bg-mediterranean hover:text-ivory cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Fullscreen map</span>
          </button>
        </div>
      </div>

      {/* Map canvas */}
      <LeafletRouteCanvas
        key={`${departureCity.slug}-${localResetKey}`}
        departureCity={departureCity}
        checkpoints={checkpoints}
        activeCheckpointId={activeCheckpointId}
        focusRequestTick={focusRequestTick}
        onSelectCheckpoint={onSelectCheckpoint}
      />

      {/* Legend & schematic disclaimer */}
      <div className="mt-3.5 flex flex-col gap-2.5 border-t border-sand pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-charcoal/85">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-mediterranean" />
            <span>Departure hub &amp; pickup zone</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-terracotta" />
            <span>Numbered checkpoints</span>
          </span>
          {hasOvernight && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-charcoal" />
              <span>Overnight camp</span>
            </span>
          )}
        </div>

        <p className="inline-flex items-center gap-1.5 text-[11px] text-slate">
          <Compass className="h-3.5 w-3.5 shrink-0 text-mediterranean" strokeWidth={1.75} />
          <span>Schematic route connecting verified coordinates</span>
        </p>
      </div>

      {activeCheckpoint && (
        <div
          data-testid="map-active-checkpoint-banner"
          className="mt-3 rounded-[3px] border border-sand bg-linen/70 px-3.5 py-2 text-xs text-charcoal flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            <strong className="font-semibold">
              Selected stop {String(activeCheckpoint.order).padStart(2, "0")}:
            </strong>{" "}
            {activeCheckpoint.title} ({activeCheckpoint.locationName})
          </span>
          <span className="font-mono text-[11px] text-slate">
            {activeCheckpoint.illustrativeTime}
          </span>
        </div>
      )}

      {/* Fullscreen Map Modal */}
      <Modal
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        title={`${tourTitle} — Route Map`}
        description={`Schematic route connecting verified coordinates from ${departureCity.name}. Click any numbered checkpoint to sync with the itinerary.`}
        size="xl"
      >
        <LeafletRouteCanvas
          key={`modal-${departureCity.slug}-${localResetKey}`}
          departureCity={departureCity}
          checkpoints={checkpoints}
          activeCheckpointId={activeCheckpointId}
          focusRequestTick={focusRequestTick}
          onSelectCheckpoint={onSelectCheckpoint}
          heightClassName="h-[60vh] min-h-[380px]"
        />
        <p className="mt-3 text-xs text-slate">
          Schematic route connecting verified coordinates. Actual road routing
          and pickup sequences are confirmed by the local operations team.
        </p>
      </Modal>
    </section>
  );
}

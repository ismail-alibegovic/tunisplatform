"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Compass, Maximize2, RotateCcw } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useLocale } from "@/context/LocaleContext";
import { formatStopsCount } from "@/lib/i18n/formatting";
import type { DepartureCity, TourCheckpoint } from "@/types/domain";

function MapLoadingFallback() {
  const { locale } = useLocale();
  return (
    <div className="flex h-[320px] sm:h-[420px] w-full items-center justify-center rounded-[2px] border border-sand bg-limestone text-sm text-slate">
      {locale === "pl"
        ? "Ładowanie interaktywnej mapy trasy..."
        : "Loading interactive route map..."}
    </div>
  );
}

const LeafletRouteCanvas = dynamic(() => import("./LeafletRouteCanvas"), {
  ssr: false,
  loading: () => <MapLoadingFallback />,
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
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const td = messages.tourDetail;

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [localResetKey, setLocalResetKey] = useState(0);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // Lazy-mount Leaflet canvas when the map section approaches the viewport
  useEffect(() => {
    if (isNearViewport) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isNearViewport]);

  const shouldMountMap = isNearViewport || focusRequestTick > 0 || isFullscreen;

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
      ref={sectionRef}
      aria-label={td.routeMapTitle}
      data-testid="interactive-route-map"
      className="border-t border-sand pt-6 sm:pt-8 space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-petrol">
            {isPl
              ? `Przebieg trasy · Z: ${departureCity.name}`
              : `Route Overview · From ${departureCity.name}`}
          </p>
          <h2 className="mt-1 font-serif text-[1.65rem] sm:text-[1.95rem] font-normal text-ink leading-tight">
            {td.routeMapTitle}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={handleResetView}
            data-testid="map-reset-view-btn"
            className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-[2px] border border-sand bg-limestone px-3 py-2 sm:py-1.5 text-xs font-medium text-ink transition-colors hover:bg-linen-deep cursor-pointer text-center"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>{isPl ? "Resetuj widok" : "Reset overview"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            data-testid="map-fullscreen-btn"
            className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-[2px] border border-petrol bg-petrol px-3 py-2 sm:py-1.5 text-xs font-semibold text-ivory transition-colors hover:bg-petrol-deep cursor-pointer text-center"
          >
            <Maximize2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>{isPl ? "Mapa na pełnym ekranie" : "Fullscreen map"}</span>
          </button>
        </div>
      </div>

      {/* Map canvas (lazy-mounted near viewport) */}
      {shouldMountMap ? (
        <LeafletRouteCanvas
          key={`${departureCity.slug}-${localResetKey}`}
          departureCity={departureCity}
          checkpoints={checkpoints}
          activeCheckpointId={activeCheckpointId}
          focusRequestTick={focusRequestTick}
          onSelectCheckpoint={onSelectCheckpoint}
        />
      ) : (
        <div className="flex h-[320px] sm:h-[420px] w-full items-center justify-center rounded-[2px] border border-sand bg-limestone text-sm text-slate px-4 text-center">
          {isPl
            ? "Przewiń, aby załadować interaktywną mapę..."
            : "Scroll to load interactive route map..."}
        </div>
      )}

      {/* Legend & schematic vs road route clarity */}
      <div className="flex flex-col gap-2.5 border-b border-sand pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink/85">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-petrol" />
            <span>
              {isPl
                ? "Miasto wyjazdu i strefa odbioru z hoteli"
                : "Departure city & hotel pickup area"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-terracotta" />
            <span>
              {isPl
                ? "Przystanki i atrakcje na trasie"
                : "Activity & route stops"}
            </span>
          </span>
          {hasOvernight && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-petrol-deep" />
              <span>{isPl ? "Obóz noclegowy" : "Overnight camp"}</span>
            </span>
          )}
        </div>

        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate">
          <Compass
            className="h-3.5 w-3.5 shrink-0 text-petrol"
            strokeWidth={1.75}
          />
          <span>
            {isPl
              ? "Schematyczna trasa orientacyjna (nie nawigacja drogowa)"
              : "Schematic route overview (not turn-by-turn road navigation)"}
          </span>
        </p>
      </div>

      {activeCheckpoint && (
        <div
          data-testid="map-active-checkpoint-banner"
          className="rounded-[2px] border-l-2 border-terracotta bg-limestone/70 px-3.5 py-2.5 text-xs text-ink flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            <strong className="font-semibold">
              {isPl ? "Wybrany przystanek" : "Selected stop"}{" "}
              {String(activeCheckpoint.order).padStart(2, "0")}:
            </strong>{" "}
            {activeCheckpoint.title} ({activeCheckpoint.locationName})
          </span>
          <span className="font-mono text-[11px] text-petrol">
            {activeCheckpoint.illustrativeTime}
          </span>
        </div>
      )}

      {/* Fullscreen Map Overlay (100dvh, safe-area aware, interactive immediately) */}
      <BottomSheet
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        title={isPl ? `${tourTitle} — Mapa trasy` : `${tourTitle} — Route Map`}
        description={
          isPl
            ? `Schematyczna trasa orientacyjna z miasta ${departureCity.name}. Wybierz punkt na mapie, aby zsynchronizować go z harmonogramem.`
            : `Schematic route from ${departureCity.name}. Tap any checkpoint pin to sync with the itinerary.`
        }
        variant="fullscreen"
        closeLabel={isPl ? "Zamknij mapę" : "Close fullscreen map"}
        dataTestId="map-fullscreen-sheet"
        contentClassName="flex flex-col p-3 sm:p-5 overflow-hidden"
        footer={
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between text-xs">
            {activeCheckpoint ? (
              <p className="font-medium text-ink">
                <strong className="font-semibold">
                  {isPl ? "Przystanek" : "Stop"}{" "}
                  {String(activeCheckpoint.order).padStart(2, "0")}:
                </strong>{" "}
                {activeCheckpoint.title} ({activeCheckpoint.locationName})
              </p>
            ) : (
              <p className="text-slate">
                {isPl
                  ? "Schematyczna trasa orientacyjna."
                  : "Schematic route overview."}
              </p>
            )}
            <span className="font-mono text-[11px] text-slate shrink-0">
              {formatStopsCount(checkpoints.length, locale)} ·{" "}
              {isPl ? `Z: ${departureCity.name}` : `From ${departureCity.name}`}
            </span>
          </div>
        }
      >
        <LeafletRouteCanvas
          key={`modal-${departureCity.slug}-${localResetKey}`}
          departureCity={departureCity}
          checkpoints={checkpoints}
          activeCheckpointId={activeCheckpointId}
          focusRequestTick={focusRequestTick}
          onSelectCheckpoint={onSelectCheckpoint}
          interactiveByDefault
          heightClassName="flex-1 min-h-[240px]"
        />
      </BottomSheet>
    </section>
  );
}

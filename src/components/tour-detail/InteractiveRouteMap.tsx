"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Maximize2, RotateCcw } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useLocale } from "@/context/LocaleContext";
import { getPageCopy } from "@/lib/i18n/pages";
import { cn } from "@/lib/utils";
import type { DepartureCity, RoadRoute, TourCheckpoint } from "@/types/domain";

const LeafletRouteCanvas = dynamic(() => import("./LeafletRouteCanvas"), {
  ssr: false,
  loading: () => <div className="h-full min-h-[22rem] rounded-[1.5rem] bg-aqua" />,
});

export interface InteractiveRouteMapProps {
  tourTitle: string;
  departureCity: DepartureCity;
  checkpoints: TourCheckpoint[];
  road?: RoadRoute;
  atSea?: boolean;
  activeDay?: number | "all";
  activeCheckpointId: string | null;
  focusRequestTick: number;
  onSelectCheckpoint: (checkpointId: string) => void;
  heightClassName?: string;
}

export function InteractiveRouteMap({
  tourTitle,
  departureCity,
  checkpoints,
  road,
  atSea = false,
  activeDay = "all",
  activeCheckpointId,
  focusRequestTick,
  onSelectCheckpoint,
  heightClassName = "h-[22rem] sm:h-[28rem]",
}: InteractiveRouteMapProps) {
  const { locale, messages } = useLocale();
  const copy = getPageCopy(locale).detail;
  const [fullscreen, setFullscreen] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [near, setNear] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // Leaflet loads only when the map is about to be seen.
  useEffect(() => {
    const node = sectionRef.current;
    if (near || !node) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "300px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);

  const active = checkpoints.find((cp) => cp.id === activeCheckpointId);
  const kindNote = road
    ? copy.roadLine.replace("{km}", String(road.km))
    : atSea
      ? copy.seaLine
      : copy.schematicLine;
  const canvas = {
    departureCity,
    checkpoints,
    road,
    atSea,
    activeDay,
    activeCheckpointId,
    focusRequestTick,
    onSelectCheckpoint,
  };
  const key = `${departureCity.slug}-${resetKey}`;

  return (
    <section
      ref={sectionRef}
      aria-label={messages.tourDetail.routeMapTitle}
      data-testid="interactive-route-map"
    >
      <div className="relative">
        {near || focusRequestTick > 0 ? (
          <LeafletRouteCanvas
            key={key}
            {...canvas}
            heightClassName={heightClassName}
          />
        ) : (
          <div className={cn("rounded-[1.5rem] bg-aqua", heightClassName)} />
        )}
        <div className="absolute right-3 top-3 z-[450] flex gap-2">
          <button
            type="button"
            onClick={() => setResetKey((k) => k + 1)}
            data-testid="map-reset-view-btn"
            aria-label={copy.wholeRoute}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-ivory hover:bg-linen"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            data-testid="map-fullscreen-btn"
            aria-label={copy.fullMap}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-ivory hover:bg-linen"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {active && (
        <p
          data-testid="map-active-checkpoint-banner"
          className="mt-4 text-lg font-bold leading-snug"
        >
          {active.illustrativeTime && (
            <>
              <span className="tabular-nums text-accent">
                {active.illustrativeTime}
              </span>{" "}
            </>
          )}
          {active.title}
          <span className="font-medium text-slate">
            {" "}
            · {active.locationName}
          </span>
        </p>
      )}
      <p className="mt-1 text-[15px] text-slate">{kindNote}</p>

      <BottomSheet
        isOpen={fullscreen}
        onClose={() => setFullscreen(false)}
        title={tourTitle}
        description={kindNote}
        variant="fullscreen"
        closeLabel={messages.common.close}
        dataTestId="map-fullscreen-sheet"
        contentClassName="flex flex-col p-3 sm:p-5 overflow-hidden"
      >
        <LeafletRouteCanvas
          key={`full-${key}`}
          {...canvas}
          interactiveByDefault
          heightClassName="flex-1 min-h-[240px]"
        />
      </BottomSheet>
    </section>
  );
}

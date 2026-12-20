"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { addBaseTiles } from "@/components/maps/baseTiles";
import { Hand, Lock } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import {
  atHotel,
  buildPin,
  checkpointPin,
  escapeHtml,
  getRouteParts,
  isTouchDeviceViewport,
  IVORY,
  PETROL,
  popup,
} from "@/components/maps/routeLayers";
import { dayColour, decodePolyline } from "@/lib/itinerary";
import type { DepartureCity, RoadRoute, TourCheckpoint } from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export interface LeafletRouteCanvasProps {
  departureCity: DepartureCity;
  checkpoints: TourCheckpoint[];
  /** Road line for exactly these stops; without it the line is schematic. */
  road?: RoadRoute;
  /** The trip happens on the water, so stops are joined by curved sea legs. */
  atSea?: boolean;
  /** Other days fade and the map frames this one. */
  activeDay?: number | "all";
  activeCheckpointId: string | null;
  focusRequestTick: number;
  onSelectCheckpoint: (checkpointId: string) => void;
  heightClassName?: string;
  /** When true (e.g. inside fullscreen modal), dragging/pinch are enabled immediately. */
  interactiveByDefault?: boolean;
}

export default function LeafletRouteCanvas({
  departureCity,
  checkpoints,
  road,
  atSea = false,
  activeDay = "all",
  activeCheckpointId,
  focusRequestTick,
  onSelectCheckpoint,
  heightClassName = "h-[22rem] sm:h-[28rem]",
  interactiveByDefault = false,
}: LeafletRouteCanvasProps) {
  const { locale } = useLocale();
  const multiDay = checkpoints.some((cp) => cp.day > 1);

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map());
  const onSelectRef = useRef(onSelectCheckpoint);

  const hasUserSelectedRef = useRef(false);
  const [isTouchViewport, setIsTouchViewport] = useState(false);
  const [isTouchUnlocked, setIsTouchUnlocked] = useState(interactiveByDefault);

  useEffect(() => {
    onSelectRef.current = onSelectCheckpoint;
  }, [onSelectCheckpoint]);

  useEffect(() => {
    const updateTouchMode = () => {
      const touch = isTouchDeviceViewport();
      setIsTouchViewport(touch);
      if (!touch || interactiveByDefault) {
        setIsTouchUnlocked(true);
      }
    };
    updateTouchMode();
    window.addEventListener("resize", updateTouchMode);
    return () => window.removeEventListener("resize", updateTouchMode);
  }, [interactiveByDefault]);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const startLocked = !interactiveByDefault && isTouchDeviceViewport();

    const map = L.map(container, {
      center: departureCity.coordinates,
      zoom: 8,
      scrollWheelZoom: false,
      zoomControl: true,
      dragging: !startLocked,
      touchZoom: !startLocked,
    });

    addBaseTiles(map, '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &middot; <a href="https://project-osrm.org/">OSRM</a>');

    const layerGroup = L.layerGroup().addTo(map);
    const markersMap = markersByIdRef.current;
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    let rafId: number | null = null;
    const scheduleInvalidate = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        map.invalidateSize({ pan: false });
      });
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleInvalidate)
        : null;
    resizeObserver?.observe(container);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        scheduleInvalidate();
      }
    };

    window.addEventListener("resize", scheduleInvalidate);
    window.addEventListener("orientationchange", scheduleInvalidate);
    document.addEventListener("visibilitychange", handleVisibility);

    const handleTwoFingerTouch = (event: TouchEvent) => {
      if (event.touches.length >= 2) {
        setIsTouchUnlocked(true);
      }
    };
    container.addEventListener("touchstart", handleTwoFingerTouch, {
      passive: true,
    });

    const settleTimer = window.setTimeout(scheduleInvalidate, 120);

    return () => {
      window.clearTimeout(settleTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", scheduleInvalidate);
      window.removeEventListener("orientationchange", scheduleInvalidate);
      document.removeEventListener("visibilitychange", handleVisibility);
      container.removeEventListener("touchstart", handleTwoFingerTouch);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markersMap.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync dragging / touchZoom with touch-unlock state
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (interactiveByDefault || !isTouchViewport || isTouchUnlocked) {
      map.dragging.enable();
      map.touchZoom.enable();
    } else {
      map.dragging.disable();
      map.touchZoom.disable();
    }
  }, [interactiveByDefault, isTouchViewport, isTouchUnlocked]);

  // Redraw route layers whenever departure city, checkpoints, or locale change
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersByIdRef.current.clear();

    const stops = [...checkpoints].sort((a, b) => a.order - b.order);

    const line = road
      ? decodePolyline(road.geometry)
      : stops.map((cp) => cp.coordinates);
    const parts = getRouteParts(stops, road, atSea);
    // A leg belongs to the day on which it arrives.
    const inView = (day: number) =>
      !multiDay || activeDay === "all" || day === activeDay;
    if (road) {
      layerGroup.addLayer(
        L.polyline(line, { color: IVORY, weight: 8, opacity: 0.9 }),
      );
    }
    parts.forEach((part, i) => {
      const day = stops[i + 1].day;
      layerGroup.addLayer(
        L.polyline(part, {
          color: multiDay ? dayColour(day) : PETROL,
          weight: road ? 4 : 3,
          opacity: inView(day) ? 1 : 0.3,
          dashArray: road ? undefined : atSea ? "1 8" : "2 9",
          lineCap: "round",
        }),
      );
    });

    const hubMarker = L.marker(departureCity.coordinates, {
      icon: buildPin({
        testId: "map-hub-marker",
        label: `${tx(locale, "Departure city", "Miasto wyjazdu")}: ${escapeHtml(departureCity.name)}`,
        text: "A",
        background: PETROL,
        color: IVORY,
        active: false,
      }),
      zIndexOffset: 200,
    }).bindPopup(
      popup(
        departureCity.name,
        tx(locale, "Departure and return", "Wyjazd i powrót"),
        stops[0]?.illustrativeTime && stops.at(-1)?.illustrativeTime
          ? `${stops[0].illustrativeTime} – ${stops.at(-1)!.illustrativeTime}`
          : undefined,
      ),
    );
    layerGroup.addLayer(hubMarker);

    for (const cp of stops) {
      // Both ends are the hotel, which the hub marker already shows.
      if (atHotel(cp)) {
        markersByIdRef.current.set(cp.id, hubMarker);
        continue;
      }
      const marker = L.marker(cp.coordinates, {
        icon: checkpointPin(cp, cp.id === activeCheckpointId, locale, multiDay),
        zIndexOffset: 300,
        opacity: inView(cp.day) ? 1 : 0.45,
      }).bindPopup(popup(cp.title, cp.locationName, cp.illustrativeTime));
      marker.on("click", () => {
        hasUserSelectedRef.current = true;
        onSelectRef.current(cp.id);
      });
      layerGroup.addLayer(marker);
      markersByIdRef.current.set(cp.id, marker);
    }

    const dayParts = parts.filter((_, i) => inView(stops[i + 1].day)).flat();
    const allBoundsPoints =
      dayParts.length > 1 ? dayParts : [departureCity.coordinates, ...line];
    if (allBoundsPoints.length >= 2) {
      const bounds = L.latLngBounds(allBoundsPoints);
      map.fitBounds(bounds, {
        paddingTopLeft: [56, 64],
        // Keeps pins clear of the map credits and the touch button.
        paddingBottomRight: [36, 72],
        maxZoom: 11,
      });
    } else {
      map.setView(departureCity.coordinates, 10);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departureCity.slug, checkpoints, road, locale, activeDay, atSea]);

  // Update active marker highlight + flyTo when activeCheckpointId or focusRequestTick changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeCheckpointId) return;

    const targetCheckpoint = checkpoints.find(
      (cp) => cp.id === activeCheckpointId,
    );
    const targetMarker = markersByIdRef.current.get(activeCheckpointId);

    for (const cp of checkpoints) {
      if (atHotel(cp)) continue;
      const marker = markersByIdRef.current.get(cp.id);
      const active = cp.id === activeCheckpointId;
      marker?.setIcon(checkpointPin(cp, active, locale, multiDay));
      marker?.setZIndexOffset(active ? 400 : 300);
    }

    if (targetCheckpoint && focusRequestTick > 0) {
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const nextZoom = Math.max(map.getZoom(), 9);
      if (prefersReducedMotion) {
        map.setView(targetCheckpoint.coordinates, nextZoom);
      } else {
        map.flyTo(targetCheckpoint.coordinates, nextZoom, { duration: 0.55 });
      }
      targetMarker?.openPopup();
    } else if (targetMarker && hasUserSelectedRef.current) {
      targetMarker.openPopup();
    }
  }, [activeCheckpointId, focusRequestTick, checkpoints, locale, multiDay]);

  const showTouchControls = !interactiveByDefault && isTouchViewport;

  return (
    <div
      className={`relative isolate w-full ${heightClassName} overflow-hidden rounded-[1.5rem] bg-linen [&_.leaflet-control-zoom_a]:!h-11 [&_.leaflet-control-zoom_a]:!w-11 [&_.leaflet-control-zoom_a]:!leading-[44px] [&_.leaflet-control-zoom_a]:!text-base lg:[&_.leaflet-control-zoom_a]:!h-[30px] lg:[&_.leaflet-control-zoom_a]:!w-[30px] lg:[&_.leaflet-control-zoom_a]:!leading-[30px]`}
    >
      <div
        ref={containerRef}
        className="h-full w-full z-0"
        style={{
          touchAction:
            showTouchControls && !isTouchUnlocked ? "pan-y" : "none",
        }}
      />

      {showTouchControls && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[450]">
          {!isTouchUnlocked ? (
            <button
              type="button"
              data-testid="map-unlock-touch-btn"
              onClick={() => setIsTouchUnlocked(true)}
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-ivory px-4 py-2 text-sm font-semibold text-ink cursor-pointer"
            >
              <Hand
                className="h-3.5 w-3.5 text-accent shrink-0"
                strokeWidth={1.75}
              />
              <span>
                {tx(locale, "Tap to pan & zoom", "Dotknij, aby przesuwać mapę")}
              </span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="map-lock-touch-btn"
              onClick={() => setIsTouchUnlocked(false)}
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-petrol px-4 py-2 text-sm font-semibold text-ivory cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{tx(locale, "Lock map", "Zablokuj mapę")}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Hand, Lock } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { decodePolyline } from "@/lib/itinerary";
import type { DepartureCity, RoadRoute, TourCheckpoint } from "@/types/domain";

export interface LeafletRouteCanvasProps {
  departureCity: DepartureCity;
  checkpoints: TourCheckpoint[];
  /** Road line for exactly these stops; without it the line is schematic. */
  road?: RoadRoute;
  activeCheckpointId: string | null;
  focusRequestTick: number;
  onSelectCheckpoint: (checkpointId: string) => void;
  heightClassName?: string;
  /** When true (e.g. inside fullscreen modal), dragging/pinch are enabled immediately. */
  interactiveByDefault?: boolean;
}

const PETROL = "#073D45";
const PETROL_NIGHT = "#042A30";
const TERRACOTTA = "#E16B42";
const IVORY = "#F5F0E6";
const INK = "#202521";
const SLATE = "#4D544E";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isTouchDeviceViewport(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024
  );
}

const atHotel = (cp: TourCheckpoint) =>
  cp.type === "departure" || cp.type === "return";

/** 44px touch target around a 34px numbered dot. */
function buildPin({
  testId,
  label,
  text,
  background,
  color,
  active,
}: {
  testId: string;
  label: string;
  text: string;
  background: string;
  color: string;
  active: boolean;
}): L.DivIcon {
  const ring = active
    ? `box-shadow:0 0 0 4px ${IVORY},0 0 0 7px ${TERRACOTTA};transform:scale(1.1);`
    : `box-shadow:0 0 0 2px ${IVORY};`;
  return L.divIcon({
    className: "adaymore-map-pin",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<button type="button" data-testid="${testId}" aria-label="${label}" style="width:44px;height:44px;background:transparent;border:0;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;"><span style="width:34px;height:34px;border-radius:9999px;background:${background};color:${color};display:flex;align-items:center;justify-content:center;font-family:var(--font-sans),sans-serif;font-size:15px;font-weight:800;${ring}">${text}</span></button>`,
  });
}

function checkpointPin(
  cp: TourCheckpoint,
  active: boolean,
  isPl: boolean,
): L.DivIcon {
  const night = cp.type === "overnight";
  return buildPin({
    testId: `map-marker-${escapeHtml(cp.id)}`,
    label: `${isPl ? "Przystanek" : "Checkpoint"} ${cp.order}: ${escapeHtml(cp.title)}`,
    text: String(cp.order),
    background: night ? PETROL_NIGHT : TERRACOTTA,
    color: night ? IVORY : PETROL_NIGHT,
    active,
  });
}

function popup(title: string, line: string, note?: string): string {
  return `<div style="min-width:170px;font-family:var(--font-sans),sans-serif;"><div style="font-weight:800;font-size:15px;line-height:1.2;color:${INK};">${escapeHtml(title)}</div><div style="font-size:13px;color:${SLATE};margin-top:4px;">${escapeHtml(line)}</div>${note ? `<div style="font-size:13px;color:${SLATE};">${escapeHtml(note)}</div>` : ""}</div>`;
}

export default function LeafletRouteCanvas({
  departureCity,
  checkpoints,
  road,
  activeCheckpointId,
  focusRequestTick,
  onSelectCheckpoint,
  heightClassName = "h-[22rem] sm:h-[28rem]",
  interactiveByDefault = false,
}: LeafletRouteCanvasProps) {
  const { locale } = useLocale();
  const isPl = locale === "pl";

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

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &middot; <a href="https://project-osrm.org/">OSRM</a>',
      maxZoom: 18,
    }).addTo(map);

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
    if (road) {
      layerGroup.addLayer(
        L.polyline(line, { color: IVORY, weight: 8, opacity: 0.9 }),
      );
    }
    layerGroup.addLayer(
      L.polyline(line, {
        color: PETROL,
        weight: road ? 4 : 3,
        dashArray: road ? undefined : "2 9",
        lineCap: "round",
      }),
    );

    const hubMarker = L.marker(departureCity.coordinates, {
      icon: buildPin({
        testId: "map-hub-marker",
        label: `${isPl ? "Miasto wyjazdu" : "Departure city"}: ${escapeHtml(departureCity.name)}`,
        text: "A",
        background: PETROL,
        color: IVORY,
        active: false,
      }),
      zIndexOffset: 200,
    }).bindPopup(
      popup(
        departureCity.name,
        isPl ? "Wyjazd i powrót" : "Departure and return",
        `${stops[0]?.illustrativeTime} – ${stops.at(-1)?.illustrativeTime}`,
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
        icon: checkpointPin(cp, cp.id === activeCheckpointId, isPl),
        zIndexOffset: 300,
      }).bindPopup(popup(cp.title, cp.locationName, cp.illustrativeTime));
      marker.on("click", () => {
        hasUserSelectedRef.current = true;
        onSelectRef.current(cp.id);
      });
      layerGroup.addLayer(marker);
      markersByIdRef.current.set(cp.id, marker);
    }

    const allBoundsPoints = [
      departureCity.coordinates,
      ...stops.map((cp) => cp.coordinates),
      ...line,
    ];
    if (allBoundsPoints.length >= 2) {
      const bounds = L.latLngBounds(allBoundsPoints);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    } else {
      map.setView(departureCity.coordinates, 10);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departureCity.slug, checkpoints, road, isPl]);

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
      marker?.setIcon(checkpointPin(cp, active, isPl));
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
  }, [activeCheckpointId, focusRequestTick, checkpoints, isPl]);

  const showTouchControls = !interactiveByDefault && isTouchViewport;

  return (
    <div
      className={`relative isolate w-full ${heightClassName} overflow-hidden rounded-[1.5rem] bg-linen [&_.leaflet-tile-pane]:[filter:sepia(0.28)_saturate(0.75)] [&_.leaflet-control-zoom_a]:!h-11 [&_.leaflet-control-zoom_a]:!w-11 [&_.leaflet-control-zoom_a]:!leading-[44px] [&_.leaflet-control-zoom_a]:!text-base lg:[&_.leaflet-control-zoom_a]:!h-[30px] lg:[&_.leaflet-control-zoom_a]:!w-[30px] lg:[&_.leaflet-control-zoom_a]:!leading-[30px]`}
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
                {isPl ? "Dotknij, aby przesuwać mapę" : "Tap to pan & zoom"}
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
              <span>{isPl ? "Zablokuj mapę" : "Lock map"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Hand, Lock } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import type { DepartureCity, TourCheckpoint } from "@/types/domain";

export interface LeafletRouteCanvasProps {
  departureCity: DepartureCity;
  checkpoints: TourCheckpoint[];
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
const TERRACOTTA_ACTIVE = "#C95730";
const OLIVE = "#5E6D4D";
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

function formatGps(coords: [number, number]): string {
  const [lat, lng] = coords;
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

function isTouchDeviceViewport(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024
  );
}

function getCheckpointPinColors(
  cp: TourCheckpoint,
  isSelected: boolean,
): { bgColor: string; ringStyle: string } {
  const isOvernight = cp.type === "overnight";
  const bgColor = isSelected
    ? TERRACOTTA_ACTIVE
    : isOvernight
      ? PETROL_NIGHT
      : cp.type === "attraction"
        ? TERRACOTTA
        : cp.type === "transit"
          ? OLIVE
          : PETROL;

  const ringStyle = isSelected
    ? "box-shadow:0 0 0 3px rgba(225,107,66,0.38),0 3px 10px rgba(4,42,48,0.32);transform:scale(1.12);"
    : "box-shadow:0 2px 6px rgba(4,42,48,0.25);";

  return { bgColor, ringStyle };
}

export default function LeafletRouteCanvas({
  departureCity,
  checkpoints,
  activeCheckpointId,
  focusRequestTick,
  onSelectCheckpoint,
  heightClassName = "h-[320px] sm:h-[420px]",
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
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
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

    const sortedCheckpoints = [...checkpoints].sort(
      (a, b) => a.order - b.order,
    );

    // Pickup zone indicator circle around selected departure city
    const pickupCircle = L.circle(departureCity.coordinates, {
      radius: 4500,
      color: PETROL,
      weight: 1.5,
      dashArray: "4 4",
      fillColor: PETROL,
      fillOpacity: 0.12,
    }).bindPopup(
      `<div>
        <div style="font-family:var(--font-mono),monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:${PETROL};font-weight:700;">${isPl ? "Strefa odbioru z hoteli" : "Hotel Pickup Area"}</div>
        <div style="font-weight:600;color:${INK};margin-top:2px;">${escapeHtml(departureCity.name)} ${isPl ? "— strefa hotelowa" : "Resort &amp; Hotel Zone"}</div>
      </div>`,
    );
    layerGroup.addLayer(pickupCircle);

    // Schematic polyline connecting departure city + ordered checkpoints
    const rawCoords: [number, number][] = [
      departureCity.coordinates,
      ...sortedCheckpoints.map((cp) => cp.coordinates),
    ];
    const dedupedCoords = rawCoords.filter((coord, index) => {
      if (index === 0) return true;
      const prev = rawCoords[index - 1];
      return (
        Math.abs(coord[0] - prev[0]) > 0.0005 ||
        Math.abs(coord[1] - prev[1]) > 0.0005
      );
    });

    if (dedupedCoords.length >= 2) {
      const polyline = L.polyline(dedupedCoords, {
        color: PETROL,
        weight: 2.5,
        opacity: 0.85,
        dashArray: "6 6",
      });
      layerGroup.addLayer(polyline);
    }

    const depBadge = isPl ? "WYJ" : "DEP";
    const depAria = isPl
      ? `Miasto wyjazdu: ${escapeHtml(departureCity.name)}`
      : `Departure city: ${escapeHtml(departureCity.name)}`;

    // Departure city pin (44x44 touch target wrapping 32x32 visual badge)
    const hubIcon = L.divIcon({
      className: "adaymore-map-pin",
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      html: `<button type="button" data-testid="map-hub-marker" aria-label="${depAria}" style="width:44px;height:44px;background:transparent;border:0;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;"><span style="width:32px;height:32px;border-radius:9999px;background:${PETROL};border:2px solid ${IVORY};color:${IVORY};display:flex;align-items:center;justify-content:center;font-family:var(--font-mono),monospace;font-size:10px;font-weight:700;box-shadow:0 2px 6px rgba(4,42,48,0.28);">${depBadge}</span></button>`,
    });

    const hubMarker = L.marker(departureCity.coordinates, {
      icon: hubIcon,
      zIndexOffset: 200,
    }).bindPopup(
      `<div>
        <div style="font-family:var(--font-mono),monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:${PETROL};font-weight:700;">${isPl ? "Wybrane miasto wyjazdu" : "Selected Departure City"}</div>
        <div style="font-weight:600;font-size:14px;color:${INK};margin-top:2px;">${escapeHtml(departureCity.name)}</div>
        <div style="font-size:12px;color:${SLATE};margin-top:2px;">${escapeHtml(departureCity.region)}</div>
        <div style="font-size:11px;font-family:var(--font-mono),monospace;color:${SLATE};margin-top:4px;">${formatGps(departureCity.coordinates)}</div>
      </div>`,
    );
    layerGroup.addLayer(hubMarker);

    // Numbered checkpoint pins (44x44 touch target wrapping 32x32 visual badge)
    for (const cp of sortedCheckpoints) {
      const isSelected = cp.id === activeCheckpointId;
      const isOvernight = cp.type === "overnight";
      const { bgColor, ringStyle } = getCheckpointPinColors(cp, isSelected);
      const labelText = isOvernight
        ? `C${cp.order}`
        : String(cp.order).padStart(2, "0");

      const cpAria = isPl
        ? `Przystanek ${cp.order}: ${escapeHtml(cp.title)}`
        : `Checkpoint ${cp.order}: ${escapeHtml(cp.title)}`;

      const icon = L.divIcon({
        className: "adaymore-map-pin",
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        html: `<button type="button" data-testid="map-marker-${escapeHtml(cp.id)}" aria-label="${cpAria}" style="width:44px;height:44px;background:transparent;border:0;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;"><span style="width:32px;height:32px;border-radius:9999px;background:${bgColor};border:2px solid ${IVORY};color:${IVORY};display:flex;align-items:center;justify-content:center;font-family:var(--font-mono),monospace;font-size:11px;font-weight:700;${ringStyle}">${labelText}</span></button>`,
      });

      const legTypeLabels: Record<string, string> = isPl
        ? {
            departure: "Wyjazd",
            transit: "Przejazd",
            return: "Powrót",
          }
        : {
            departure: "Departure",
            transit: "Transit",
            return: "Return",
          };

      const typeLabel = isOvernight
        ? isPl
          ? "Obóz noclegowy na pustyni"
          : "Overnight Desert Camp"
        : cp.type === "attraction"
          ? isPl
            ? `Przystanek ${String(cp.order).padStart(2, "0")}`
            : `Checkpoint ${String(cp.order).padStart(2, "0")}`
          : isPl
            ? `Etap ${String(cp.order).padStart(2, "0")} · ${legTypeLabels[cp.type] ?? cp.type}`
            : `Leg ${String(cp.order).padStart(2, "0")} · ${legTypeLabels[cp.type] ?? cp.type}`;

      const dayLabel = isPl ? `Dzień ${cp.day}` : `Day ${cp.day}`;
      const illustrativePrefix = isPl ? "Orientacyjnie" : "Illustrative";

      const marker = L.marker(cp.coordinates, {
        icon,
        zIndexOffset: isSelected ? 400 : 300,
      }).bindPopup(
        `<div style="min-width:190px;">
          <div style="font-family:var(--font-mono),monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:${TERRACOTTA_ACTIVE};font-weight:700;">${escapeHtml(typeLabel)} · ${escapeHtml(dayLabel)}</div>
          <div style="font-weight:600;font-size:14px;color:${INK};margin-top:2px;">${escapeHtml(cp.title)}</div>
          <div style="font-size:12px;color:${PETROL};margin-top:2px;">${escapeHtml(cp.locationName)}</div>
          <div style="font-size:11px;color:${SLATE};margin-top:4px;">${illustrativePrefix} ${escapeHtml(cp.illustrativeTime)}</div>
          <div style="font-size:11px;font-family:var(--font-mono),monospace;color:${SLATE};margin-top:2px;">${formatGps(cp.coordinates)}</div>
        </div>`,
      );

      marker.on("click", () => {
        hasUserSelectedRef.current = true;
        onSelectRef.current(cp.id);
      });

      layerGroup.addLayer(marker);
      markersByIdRef.current.set(cp.id, marker);
    }

    const allBoundsPoints = [
      departureCity.coordinates,
      ...sortedCheckpoints.map((cp) => cp.coordinates),
    ];
    if (allBoundsPoints.length >= 2) {
      const bounds = L.latLngBounds(allBoundsPoints);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    } else {
      map.setView(departureCity.coordinates, 10);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departureCity.slug, checkpoints, isPl]);

  // Update active marker highlight + flyTo when activeCheckpointId or focusRequestTick changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeCheckpointId) return;

    const targetCheckpoint = checkpoints.find(
      (cp) => cp.id === activeCheckpointId,
    );
    const targetMarker = markersByIdRef.current.get(activeCheckpointId);

    for (const [id, marker] of markersByIdRef.current.entries()) {
      const cp = checkpoints.find((c) => c.id === id);
      if (!cp) continue;
      const isSelected = id === activeCheckpointId;
      const isOvernight = cp.type === "overnight";
      const { bgColor, ringStyle } = getCheckpointPinColors(cp, isSelected);
      const labelText = isOvernight
        ? `C${cp.order}`
        : String(cp.order).padStart(2, "0");

      const cpAria = isPl
        ? `Przystanek ${cp.order}: ${escapeHtml(cp.title)}`
        : `Checkpoint ${cp.order}: ${escapeHtml(cp.title)}`;

      marker.setIcon(
        L.divIcon({
          className: "adaymore-map-pin",
          iconSize: [44, 44],
          iconAnchor: [22, 22],
          html: `<button type="button" data-testid="map-marker-${escapeHtml(cp.id)}" aria-label="${cpAria}" style="width:44px;height:44px;background:transparent;border:0;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;"><span style="width:32px;height:32px;border-radius:9999px;background:${bgColor};border:2px solid ${IVORY};color:${IVORY};display:flex;align-items:center;justify-content:center;font-family:var(--font-mono),monospace;font-size:11px;font-weight:700;${ringStyle}">${labelText}</span></button>`,
        }),
      );
      marker.setZIndexOffset(isSelected ? 400 : 300);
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
      className={`relative isolate w-full ${heightClassName} rounded-[2px] border border-sand overflow-hidden [&_.leaflet-control-zoom_a]:!h-11 [&_.leaflet-control-zoom_a]:!w-11 [&_.leaflet-control-zoom_a]:!leading-[44px] [&_.leaflet-control-zoom_a]:!text-base lg:[&_.leaflet-control-zoom_a]:!h-[30px] lg:[&_.leaflet-control-zoom_a]:!w-[30px] lg:[&_.leaflet-control-zoom_a]:!leading-[30px]`}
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
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-sand bg-ivory/95 px-3 py-2 text-xs font-semibold text-ink shadow-sm backdrop-blur-xs cursor-pointer"
            >
              <Hand
                className="h-3.5 w-3.5 text-terracotta shrink-0"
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
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-[2px] border border-petrol bg-petrol px-3 py-2 text-xs font-semibold text-ivory shadow-sm cursor-pointer"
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

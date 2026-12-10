"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { DepartureCity, TourCheckpoint } from "@/types/domain";

export interface LeafletRouteCanvasProps {
  departureCity: DepartureCity;
  checkpoints: TourCheckpoint[];
  activeCheckpointId: string | null;
  focusRequestTick: number;
  onSelectCheckpoint: (checkpointId: string) => void;
  heightClassName?: string;
}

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

export default function LeafletRouteCanvas({
  departureCity,
  checkpoints,
  activeCheckpointId,
  focusRequestTick,
  onSelectCheckpoint,
  heightClassName = "h-[360px] sm:h-[420px]",
}: LeafletRouteCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map());
  const onSelectRef = useRef(onSelectCheckpoint);

  useEffect(() => {
    onSelectRef.current = onSelectCheckpoint;
  }, [onSelectCheckpoint]);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: departureCity.coordinates,
      zoom: 8,
      scrollWheelZoom: false,
      zoomControl: true,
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

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markersMap.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redraw route layers whenever departure city, checkpoints, or active state change
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersByIdRef.current.clear();

    const sortedCheckpoints = [...checkpoints].sort(
      (a, b) => a.order - b.order,
    );

    // Pickup zone indicator circle around selected departure hub
    const pickupCircle = L.circle(departureCity.coordinates, {
      radius: 4500,
      color: "#174B63",
      weight: 1.5,
      dashArray: "4 4",
      fillColor: "#174B63",
      fillOpacity: 0.12,
    }).bindPopup(
      `<div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#174B63;font-weight:700;">Pickup Coverage Area</div>
        <div style="font-weight:600;margin-top:2px;">${escapeHtml(departureCity.name)} Resort &amp; Hotel Zone</div>
      </div>`,
    );
    layerGroup.addLayer(pickupCircle);

    // Schematic polyline connecting departure hub + ordered checkpoints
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
        color: "#174B63",
        weight: 2.5,
        opacity: 0.8,
        dashArray: "6 6",
      });
      layerGroup.addLayer(polyline);
    }

    // Departure hub pin
    const hubIcon = L.divIcon({
      className: "tunaya-map-pin",
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      html: `<button type="button" data-testid="map-hub-marker" aria-label="Departure hub: ${escapeHtml(departureCity.name)}" style="width:30px;height:30px;border-radius:9999px;background:#174B63;border:2px solid #F7F3EB;color:#F7F3EB;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono),monospace;font-size:10px;font-weight:700;cursor:pointer;box-shadow:0 2px 6px rgba(36,39,35,0.25);">HUB</button>`,
    });

    const hubMarker = L.marker(departureCity.coordinates, {
      icon: hubIcon,
      zIndexOffset: 200,
    }).bindPopup(
      `<div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#174B63;font-weight:700;">Selected Departure Hub</div>
        <div style="font-weight:600;font-size:14px;margin-top:2px;">${escapeHtml(departureCity.name)}</div>
        <div style="font-size:12px;color:#5A5D56;margin-top:2px;">${escapeHtml(departureCity.region)}</div>
        <div style="font-size:11px;font-family:monospace;color:#5A5D56;margin-top:4px;">${formatGps(departureCity.coordinates)}</div>
      </div>`,
    );
    layerGroup.addLayer(hubMarker);

    // Numbered checkpoint pins (including overnight camp pin for 2-day tours)
    for (const cp of sortedCheckpoints) {
      const isSelected = cp.id === activeCheckpointId;
      const isOvernight = cp.type === "overnight";
      const bgColor = isSelected
        ? "#9F4F34"
        : isOvernight
          ? "#242723"
          : cp.type === "attraction"
            ? "#B85F41"
            : "#65704D";
      const ringStyle = isSelected
        ? "box-shadow:0 0 0 3px rgba(184,95,65,0.35),0 2px 8px rgba(36,39,35,0.3);transform:scale(1.14);"
        : "box-shadow:0 2px 6px rgba(36,39,35,0.24);";
      const labelText = isOvernight
        ? `C${cp.order}`
        : String(cp.order).padStart(2, "0");

      const icon = L.divIcon({
        className: "tunaya-map-pin",
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        html: `<button type="button" data-testid="map-marker-${escapeHtml(cp.id)}" aria-label="Checkpoint ${cp.order}: ${escapeHtml(cp.title)}" style="width:30px;height:30px;border-radius:9999px;background:${bgColor};border:2px solid #F7F3EB;color:#F7F3EB;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono),monospace;font-size:11px;font-weight:700;cursor:pointer;${ringStyle}">${labelText}</button>`,
      });

      const typeLabel = isOvernight
        ? "Overnight Desert Camp"
        : cp.type === "attraction"
          ? `Checkpoint ${String(cp.order).padStart(2, "0")}`
          : `Leg ${String(cp.order).padStart(2, "0")} · ${cp.type}`;

      const marker = L.marker(cp.coordinates, {
        icon,
        zIndexOffset: isSelected ? 400 : 300,
      }).bindPopup(
        `<div style="min-width:190px;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#B85F41;font-weight:700;">${escapeHtml(typeLabel)} · Day ${cp.day}</div>
          <div style="font-weight:600;font-size:14px;color:#242723;margin-top:2px;">${escapeHtml(cp.title)}</div>
          <div style="font-size:12px;color:#174B63;margin-top:2px;">${escapeHtml(cp.locationName)}</div>
          <div style="font-size:11px;color:#5A5D56;margin-top:4px;">Illustrative ${escapeHtml(cp.illustrativeTime)}</div>
          <div style="font-size:11px;font-family:monospace;color:#5A5D56;margin-top:2px;">${formatGps(cp.coordinates)}</div>
        </div>`,
      );

      marker.on("click", () => {
        onSelectRef.current(cp.id);
      });

      layerGroup.addLayer(marker);
      markersByIdRef.current.set(cp.id, marker);
    }

    // Fit bounds to all points when city or checkpoints load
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
  }, [departureCity.slug, checkpoints]);

  // Update active marker highlight + flyTo when activeCheckpointId or focusRequestTick changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeCheckpointId) return;

    const targetCheckpoint = checkpoints.find(
      (cp) => cp.id === activeCheckpointId,
    );
    const targetMarker = markersByIdRef.current.get(activeCheckpointId);

    // Update marker button visuals in place without resetting map bounds
    for (const [id, marker] of markersByIdRef.current.entries()) {
      const cp = checkpoints.find((c) => c.id === id);
      if (!cp) continue;
      const isSelected = id === activeCheckpointId;
      const isOvernight = cp.type === "overnight";
      const bgColor = isSelected
        ? "#9F4F34"
        : isOvernight
          ? "#242723"
          : cp.type === "attraction"
            ? "#B85F41"
            : "#65704D";
      const ringStyle = isSelected
        ? "box-shadow:0 0 0 3px rgba(184,95,65,0.35),0 2px 8px rgba(36,39,35,0.3);transform:scale(1.14);"
        : "box-shadow:0 2px 6px rgba(36,39,35,0.24);";
      const labelText = isOvernight
        ? `C${cp.order}`
        : String(cp.order).padStart(2, "0");

      marker.setIcon(
        L.divIcon({
          className: "tunaya-map-pin",
          iconSize: [30, 30],
          iconAnchor: [15, 15],
          html: `<button type="button" data-testid="map-marker-${escapeHtml(cp.id)}" aria-label="Checkpoint ${cp.order}: ${escapeHtml(cp.title)}" style="width:30px;height:30px;border-radius:9999px;background:${bgColor};border:2px solid #F7F3EB;color:#F7F3EB;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono),monospace;font-size:11px;font-weight:700;cursor:pointer;${ringStyle}">${labelText}</button>`,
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
    } else if (targetMarker) {
      targetMarker.openPopup();
    }
  }, [activeCheckpointId, focusRequestTick, checkpoints]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClassName} rounded-[3px] border border-sand overflow-hidden z-0`}
    />
  );
}

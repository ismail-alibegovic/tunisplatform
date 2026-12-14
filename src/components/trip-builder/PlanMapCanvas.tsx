"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  buildPin,
  escapeHtml,
  IVORY,
  isTouchDeviceViewport,
  PETROL,
  popup,
} from "@/components/maps/routeLayers";
import type { PlanMapDay } from "@/components/trip-builder/PlanMap";

/** The whole plan on one map: a colour for every day, a pin for every stop. */
export default function PlanMapCanvas({
  days,
  home,
  label,
}: {
  days: PlanMapDay[];
  home: { name: string; coordinates: [number, number] };
  label: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = L.map(container, {
      scrollWheelZoom: false,
      // One finger keeps scrolling the page. The zoom buttons still work.
      dragging: !isTouchDeviceViewport(),
    }).setView([34.8, 9.8], 6);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &middot; <a href="https://project-osrm.org/">OSRM</a>',
      maxZoom: 18,
    }).addTo(map);
    mapRef.current = map;
    layersRef.current = L.layerGroup().addTo(map);
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(container);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;
    layers.clearLayers();
    const bounds = L.latLngBounds([home.coordinates]);
    for (const day of days) {
      for (const { points, dash } of day.lines) {
        bounds.extend(points);
        layers.addLayer(L.polyline(points, { color: IVORY, weight: 8, opacity: 0.9 }));
        layers.addLayer(
          L.polyline(points, { color: day.colour, weight: 4, dashArray: dash }),
        );
      }
      for (const stop of day.stops) {
        bounds.extend(stop.coordinates);
        layers.addLayer(
          L.marker(stop.coordinates, {
            icon: buildPin({
              testId: `plan-pin-${day.day}`,
              label: escapeHtml(`${day.label}: ${stop.name}`),
              text: String(day.day),
              background: day.colour,
              color: IVORY,
              active: false,
            }),
          }).bindPopup(popup(stop.name, day.label)),
        );
      }
    }
    layers.addLayer(
      L.marker(home.coordinates, {
        icon: buildPin({
          testId: "plan-pin-home",
          label: escapeHtml(home.name),
          text: "A",
          background: PETROL,
          color: IVORY,
          active: false,
        }),
      }).bindPopup(popup(home.name, "")),
    );
    map.fitBounds(bounds, {
      paddingTopLeft: [34, 34],
      paddingBottomRight: [34, 48],
      maxZoom: 11,
    });
  }, [days, home]);

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={label}
      className="isolate h-full w-full rounded-[1.5rem] bg-linen [&_.leaflet-control-zoom_a]:!h-11 [&_.leaflet-control-zoom_a]:!w-11 [&_.leaflet-control-zoom_a]:!leading-[44px] [&_.leaflet-tile-pane]:[filter:sepia(0.28)_saturate(0.75)]"
    />
  );
}

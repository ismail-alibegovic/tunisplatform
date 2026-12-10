"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { TourCheckpoint } from "@/types/domain";

export interface SaharaRouteMapInnerProps {
  checkpoints: TourCheckpoint[];
  activeCheckpointId: string;
  onSelectCheckpoint: (id: string) => void;
}

export function SaharaRouteMapInner({
  checkpoints,
  activeCheckpointId,
  onSelectCheckpoint,
}: SaharaRouteMapInnerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [34.2, 9.4],
      zoom: 7,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markersRef.current = {};
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersRef.current = {};

    if (checkpoints.length === 0) return;

    const coords = checkpoints.map((cp) => cp.coordinates);
    L.polyline(coords, {
      color: "#B85F41",
      weight: 2.5,
      dashArray: "6 6",
      opacity: 0.85,
    }).addTo(layerGroup);

    checkpoints.forEach((cp) => {
      const isOvernight = cp.type === "overnight";
      const isSelected = cp.id === activeCheckpointId;
      const pinColor = isOvernight
        ? "#B85F41"
        : cp.day === 1
          ? "#174B63"
          : "#65704D";

      const icon = L.divIcon({
        className: "tunaya-map-pin",
        iconSize: [0, 0],
        html: `
          <div style="display:flex;align-items:center;gap:4px;transform:translate(-50%,-50%);">
            <span style="display:inline-flex;align-items:center;justify-content:center;width:${isSelected ? 24 : 20}px;height:${isSelected ? 24 : 20}px;border-radius:999px;background:${pinColor};color:#F7F3EB;border:2px solid #F7F3EB;font-size:10px;font-weight:700;font-family:monospace;box-shadow:0 1px 4px rgba(36,39,35,0.35);">${cp.order}</span>
            <span style="background:${isSelected ? "#242723" : "#F7F3EB"};color:${isSelected ? "#F7F3EB" : "#242723"};border:1px solid #DCC9AA;border-radius:2px;padding:1px 5px;font-size:10px;font-weight:600;white-space:nowrap;">${cp.locationName}</span>
          </div>
        `,
      });

      const marker = L.marker(cp.coordinates, { icon }).addTo(layerGroup);
      marker.bindPopup(
        `<div style="min-width:170px;">
          <p style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#5A5D56;margin:0 0 2px;">Day ${cp.day} · ${cp.illustrativeTime}</p>
          <p style="font-weight:600;font-size:13px;color:#242723;margin:0 0 4px;">${cp.title}</p>
          <p style="font-size:12px;color:#5A5D56;margin:0;">${cp.summary}</p>
        </div>`,
      );
      marker.on("click", () => {
        onSelectCheckpoint(cp.id);
      });

      markersRef.current[cp.id] = marker;
    });

    const bounds = L.latLngBounds(coords);
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 8 });
  }, [checkpoints, activeCheckpointId, onSelectCheckpoint]);

  useEffect(() => {
    const marker = markersRef.current[activeCheckpointId];
    const cp = checkpoints.find((c) => c.id === activeCheckpointId);
    if (marker && cp && mapRef.current) {
      marker.openPopup();
    }
  }, [activeCheckpointId, checkpoints]);

  return (
    <div
      ref={containerRef}
      className="h-[360px] sm:h-[440px] w-full z-10"
      aria-label="Interactive Sahara 2-day route map"
    />
  );
}

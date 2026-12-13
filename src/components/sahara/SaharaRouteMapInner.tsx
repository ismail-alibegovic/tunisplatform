"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Hand, Lock } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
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
  const { locale } = useLocale();
  const isPl = locale === "pl";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [mapUnlocked, setMapUnlocked] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const coarse =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches ||
        "ontouchstart" in window);
    setIsTouchDevice(coarse);

    const map = L.map(containerRef.current, {
      center: [34.2, 9.4],
      zoom: 7,
      scrollWheelZoom: false,
      dragging: !coarse,
      touchZoom: !coarse,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            map.invalidateSize();
          })
        : null;
    if (resizeObserver && containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markersRef.current = {};
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isTouchDevice) return;
    if (mapUnlocked) {
      map.dragging.enable();
      map.touchZoom.enable();
    } else {
      map.dragging.disable();
      map.touchZoom.disable();
    }
  }, [isTouchDevice, mapUnlocked]);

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

    const dayLabel = isPl ? "Dzień" : "Day";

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
          <p style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#5A5D56;margin:0 0 2px;">${dayLabel} ${cp.day} · ${cp.illustrativeTime}</p>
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
  }, [checkpoints, activeCheckpointId, onSelectCheckpoint, isPl]);

  useEffect(() => {
    const marker = markersRef.current[activeCheckpointId];
    const cp = checkpoints.find((c) => c.id === activeCheckpointId);
    if (marker && cp && mapRef.current) {
      marker.openPopup();
    }
  }, [activeCheckpointId, checkpoints]);

  return (
    <div className="relative overflow-hidden">
      <div
        ref={containerRef}
        className="h-[300px] sm:h-[400px] lg:h-[440px] w-full overflow-hidden z-10"
        aria-label={
          isPl
            ? "Interaktywna mapa 2-dniowej trasy na Saharę"
            : "Interactive Sahara 2-day route map"
        }
      />
      {isTouchDevice && !mapUnlocked && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-center bg-charcoal/10 p-3">
          <button
            type="button"
            onClick={() => setMapUnlocked(true)}
            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-[3px] border border-sand bg-ivory/95 px-4 py-2 text-xs font-semibold text-charcoal shadow-sm backdrop-blur-xs cursor-pointer"
          >
            <Hand className="h-4 w-4 text-terracotta" strokeWidth={1.75} />
            <span>
              {isPl
                ? "Dotknij, aby przesuwać i przybliżać mapę"
                : "Tap to pan & zoom map"}
            </span>
          </button>
        </div>
      )}
      {isTouchDevice && mapUnlocked && (
        <button
          type="button"
          onClick={() => setMapUnlocked(false)}
          className="absolute right-3 top-3 z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-[3px] border border-sand bg-ivory/95 px-3 py-2 text-xs font-semibold text-charcoal shadow-sm cursor-pointer"
        >
          <Lock className="h-3.5 w-3.5 text-mediterranean" strokeWidth={1.75} />
          <span>{isPl ? "Zablokuj mapę" : "Lock map"}</span>
        </button>
      )}
    </div>
  );
}

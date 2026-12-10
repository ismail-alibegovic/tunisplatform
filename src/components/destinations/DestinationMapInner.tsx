"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface DestinationMapMarker {
  id: string;
  label: string;
  subtitle?: string;
  kind: "hub" | "pickup" | "attraction";
  coordinates: [number, number];
  href?: string;
}

export interface DestinationMapInnerProps {
  center: [number, number];
  zoom?: number;
  markers: DestinationMapMarker[];
  heightClassName?: string;
}

const MARKER_STYLES: Record<
  DestinationMapMarker["kind"],
  { bg: string; border: string; text: string; tag: string }
> = {
  hub: {
    bg: "#B85F41",
    border: "#F7F3EB",
    text: "#F7F3EB",
    tag: "HUB",
  },
  pickup: {
    bg: "#174B63",
    border: "#F7F3EB",
    text: "#F7F3EB",
    tag: "P",
  },
  attraction: {
    bg: "#65704D",
    border: "#F7F3EB",
    text: "#F7F3EB",
    tag: "★",
  },
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function createPinIcon(marker: DestinationMapMarker, index: number): L.DivIcon {
  const style = MARKER_STYLES[marker.kind];
  const labelText =
    marker.kind === "hub"
      ? "HUB"
      : marker.kind === "pickup"
        ? `P${index}`
        : `A${index}`;

  const width = marker.kind === "hub" ? 42 : 30;
  const height = marker.kind === "hub" ? 26 : 26;

  return L.divIcon({
    className: "tunaya-map-pin",
    iconSize: [width, height],
    iconAnchor: [width / 2, height / 2],
    popupAnchor: [0, -14],
    html: `<div style="display:flex;align-items:center;justify-content:center;width:${width}px;height:${height}px;border-radius:3px;background:${style.bg};color:${style.text};border:2px solid ${style.border};font-family:var(--font-jetbrains-mono),monospace;font-size:10px;font-weight:700;letter-spacing:0.04em;box-shadow:0 2px 6px rgba(36,39,35,0.22);">${escapeHtml(labelText)}</div>`,
  });
}

export default function DestinationMapInner({
  center,
  zoom = 11,
  markers,
  heightClassName = "h-[360px] sm:h-[420px]",
}: DestinationMapInnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center,
      zoom,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    const boundsPoints: [number, number][] = [];
    let pickupIdx = 0;
    let attractionIdx = 0;

    for (const marker of markers) {
      if (marker.kind === "pickup") pickupIdx += 1;
      if (marker.kind === "attraction") attractionIdx += 1;
      const idx = marker.kind === "pickup" ? pickupIdx : attractionIdx;

      const pin = L.marker(marker.coordinates, {
        icon: createPinIcon(marker, idx),
      }).addTo(map);

      const kindLabel =
        marker.kind === "hub"
          ? "Departure Hub"
          : marker.kind === "pickup"
            ? "Pickup Zone"
            : "Nearby Attraction";

      const linkHtml = marker.href
        ? `<div style="margin-top:6px;"><a href="${escapeHtml(marker.href)}" style="color:#174B63;font-weight:600;text-decoration:underline;font-size:12px;">Explore hub guide →</a></div>`
        : "";

      const subtitleHtml = marker.subtitle
        ? `<div style="margin-top:3px;color:#5A5D56;font-size:12px;line-height:1.4;">${escapeHtml(marker.subtitle)}</div>`
        : "";

      pin.bindPopup(
        `<div style="min-width:170px;max-width:240px;">
          <div style="font-family:var(--font-jetbrains-mono),monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#B85F41;font-weight:600;">${escapeHtml(kindLabel)}</div>
          <div style="margin-top:2px;font-weight:600;color:#242723;font-size:13px;">${escapeHtml(marker.label)}</div>
          ${subtitleHtml}
          ${linkHtml}
        </div>`,
      );

      boundsPoints.push(marker.coordinates);
    }

    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [36, 36],
        maxZoom: 12,
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [center, zoom, markers]);

  return (
    <div
      ref={containerRef}
      className={`w-full rounded-[4px] border border-sand ${heightClassName}`}
      aria-label="Interactive departure hub and pickup zone map"
    />
  );
}

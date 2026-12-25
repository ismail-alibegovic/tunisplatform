import L from "leaflet";
import { dayColour, decodePolyline, splitLineAtStops } from "@/lib/itinerary";
import type { RoadRoute, TourCheckpoint } from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

/** Shared by the map on each tour page and the map of every trip. */
export const PETROL = "#073D45";
const PETROL_NIGHT = "#042A30";
const TERRACOTTA = "#E16B42";
export const IVORY = "#F5F0E6";
const INK = "#202521";
const SLATE = "#4D544E";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isTouchDeviceViewport(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024
  );
}

/** A gentle arc from one stop to the next, so out and back do not overlap. */
export function seaCurve(
  a: [number, number],
  b: [number, number],
): [number, number][] {
  const bend = 0.18;
  const control: [number, number] = [
    (a[0] + b[0]) / 2 + (b[1] - a[1]) * bend,
    (a[1] + b[1]) / 2 - (b[0] - a[0]) * bend,
  ];
  return Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    const u = 1 - t;
    return [
      u * u * a[0] + 2 * u * t * control[0] + t * t * b[0],
      u * u * a[1] + 2 * u * t * control[1] + t * t * b[1],
    ];
  });
}

export const atHotel = (cp: TourCheckpoint) =>
  cp.type === "departure" || cp.type === "return";

/** 44px touch target around a 34px numbered dot. */
export function buildPin({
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
    className: "discoveryourtrip-map-pin",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<button type="button" data-testid="${testId}" aria-label="${label}" style="width:44px;height:44px;background:transparent;border:0;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;"><span class="discoveryourtrip-pin-dot" style="width:34px;height:34px;border-radius:9999px;background:${background};color:${color};display:flex;align-items:center;justify-content:center;font-family:var(--font-sans),sans-serif;font-size:15px;font-weight:800;${ring}">${text}</span></button>`,
  });
}

export function checkpointPin(
  cp: TourCheckpoint,
  active: boolean,
  locale: string,
  multiDay: boolean,
): L.DivIcon {
  const night = cp.type === "overnight";
  const later = multiDay && cp.day > 1;
  return buildPin({
    testId: `map-marker-${escapeHtml(cp.id)}`,
    label: tx(locale, "Checkpoint {0}: {1}", "Przystanek {0}: {1}", cp.order, escapeHtml(cp.title)),
    text: String(cp.order),
    background: night
      ? PETROL_NIGHT
      : later
        ? dayColour(cp.day)
        : TERRACOTTA,
    color: night || later ? IVORY : PETROL_NIGHT,
    active,
  });
}

export function popup(title: string, line: string, note?: string): string {
  return `<div style="min-width:170px;font-family:var(--font-sans),sans-serif;"><div style="font-weight:800;font-size:15px;line-height:1.2;color:${INK};">${escapeHtml(title)}</div><div style="font-size:13px;color:${SLATE};margin-top:4px;">${escapeHtml(line)}</div>${note ? `<div style="font-size:13px;color:${SLATE};">${escapeHtml(note)}</div>` : ""}</div>`;
}

/** The route cut into legs: along the road, across the sea, or stop to stop. */
export function getRouteParts(
  stops: TourCheckpoint[],
  road: RoadRoute | undefined,
  atSea: boolean,
): [number, number][][] {
  const points = stops.map((cp) => cp.coordinates);
  if (road) {
    return splitLineAtStops(
      decodePolyline(road.geometry),
      points,
      road.legs.map((leg) => leg.km),
    );
  }
  return points
    .slice(1)
    .map((point, i) =>
      atSea ? seaCurve(points[i], point) : [points[i], point],
    );
}

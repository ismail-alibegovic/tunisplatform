"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Hand, Lock } from "lucide-react";
import type { ActiveLocale } from "@/config/locales";
import { prefixHrefWithLocale, useLocale } from "@/context/LocaleContext";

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
    tag: "CITY",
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

function createPinIcon(
  marker: DestinationMapMarker,
  index: number,
  locale: ActiveLocale,
): L.DivIcon {
  const style = MARKER_STYLES[marker.kind];
  const labelText =
    marker.kind === "hub"
      ? locale === "pl"
        ? "BAZA"
        : "CITY"
      : marker.kind === "pickup"
        ? `P${index}`
        : `A${index}`;

  const pillWidth = marker.kind === "hub" ? 44 : 30;
  const pillHeight = 26;

  return L.divIcon({
    className: "tunaya-map-pin",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -14],
    html: `<div style="display:flex;align-items:center;justify-content:center;width:44px;height:44px;"><div style="display:flex;align-items:center;justify-content:center;width:${pillWidth}px;height:${pillHeight}px;border-radius:3px;background:${style.bg};color:${style.text};border:2px solid ${style.border};font-family:var(--font-jetbrains-mono),monospace;font-size:10px;font-weight:700;letter-spacing:0.04em;box-shadow:0 2px 6px rgba(36,39,35,0.22);">${escapeHtml(labelText)}</div></div>`,
  });
}

function detectTouchOrMobile(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024
  );
}

export default function DestinationMapInner({
  center,
  zoom = 11,
  markers,
  heightClassName = "h-[300px] sm:h-[420px]",
}: DestinationMapInnerProps) {
  const { locale } = useLocale();
  const isPl = locale === "pl";
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  const [isTouchGuardActive, setIsTouchGuardActive] = useState<boolean>(() =>
    detectTouchOrMobile(),
  );
  const [isInteractive, setIsInteractive] = useState<boolean>(
    () => !detectTouchOrMobile(),
  );

  // Sync Leaflet dragging & touchZoom when interactive state changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (isInteractive) {
      map.dragging.enable();
      map.touchZoom.enable();
    } else {
      map.dragging.disable();
      map.touchZoom.disable();
    }
  }, [isInteractive]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const guarded = detectTouchOrMobile();
    setIsTouchGuardActive(guarded);
    setIsInteractive(!guarded);

    const map = L.map(el, {
      center,
      zoom,
      scrollWheelZoom: false,
      dragging: !guarded,
      touchZoom: !guarded,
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
        icon: createPinIcon(marker, idx, locale),
      }).addTo(map);

      const kindLabel =
        marker.kind === "hub"
          ? isPl
            ? "Miasto wyjazdu"
            : "Departure City"
          : marker.kind === "pickup"
            ? isPl
              ? "Strefa odbioru z hotelu"
              : "Hotel Pickup Area"
            : isPl
              ? "Atrakcja w pobliżu"
              : "Nearby Attraction";

      const localizedHref = marker.href
        ? prefixHrefWithLocale(marker.href, locale)
        : undefined;
      const viewCta = isPl
        ? "Zobacz wycieczki z tego miasta →"
        : "View tours from this city →";

      const linkHtml = localizedHref
        ? `<div style="margin-top:8px;"><a href="${escapeHtml(localizedHref)}" style="display:inline-block;padding:4px 0;color:#174B63;font-weight:600;text-decoration:underline;font-size:13px;">${escapeHtml(viewCta)}</a></div>`
        : "";

      const subtitleHtml = marker.subtitle
        ? `<div style="margin-top:3px;color:#5A5D56;font-size:12px;line-height:1.45;">${escapeHtml(marker.subtitle)}</div>`
        : "";

      pin.bindPopup(
        `<div style="min-width:160px;max-width:220px;">
          <div style="font-family:var(--font-jetbrains-mono),monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#B85F41;font-weight:600;">${escapeHtml(kindLabel)}</div>
          <div style="margin-top:2px;font-weight:600;color:#242723;font-size:13px;">${escapeHtml(marker.label)}</div>
          ${subtitleHtml}
          ${linkHtml}
        </div>`,
        { maxWidth: 230 },
      );

      boundsPoints.push(marker.coordinates);
    }

    const fitAndInvalidate = () => {
      if (!mapRef.current) return;
      mapRef.current.invalidateSize({ animate: false });
      if (boundsPoints.length > 1) {
        mapRef.current.fitBounds(L.latLngBounds(boundsPoints), {
          padding: [32, 32],
          maxZoom: 12,
        });
      }
    };

    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [32, 32],
        maxZoom: 12,
      });
    }

    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
    });
    const timerId = window.setTimeout(fitAndInvalidate, 180);

    const handleResize = () => {
      const nextGuarded = detectTouchOrMobile();
      setIsTouchGuardActive(nextGuarded);
      if (!nextGuarded) {
        setIsInteractive(true);
      }
      map.invalidateSize({ animate: false });
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        map.invalidateSize({ animate: false });
      }
    };

    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", handleVisibility);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      resizeObserver.observe(el);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [center, zoom, markers, locale, isPl]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isTouchGuardActive && !isInteractive && e.touches.length >= 2) {
      setIsInteractive(true);
    }
  };

  return (
    <div
      ref={wrapperRef}
      onTouchStart={handleTouchStart}
      className={`relative w-full overflow-hidden rounded-[4px] border border-sand ${heightClassName}`}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        style={{
          touchAction:
            isTouchGuardActive && !isInteractive ? "pan-y" : "none",
        }}
        aria-label={
          isPl
            ? "Interaktywna mapa miast wyjazdu i stref odbioru z hoteli"
            : "Interactive departure city and hotel pickup area map"
        }
      />

      {isTouchGuardActive && !isInteractive && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-[450] flex justify-center px-3">
          <button
            type="button"
            onClick={() => setIsInteractive(true)}
            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-sand bg-ivory/95 px-4 py-2 text-xs font-semibold text-charcoal shadow-sm backdrop-blur-xs transition-colors hover:bg-linen cursor-pointer"
          >
            <Hand className="h-4 w-4 text-terracotta" strokeWidth={1.75} />
            <span>{isPl ? "Dotknij, aby przeglądać mapę" : "Tap to explore map"}</span>
          </button>
        </div>
      )}

      {isTouchGuardActive && isInteractive && (
        <div className="pointer-events-none absolute right-3 top-3 z-[450]">
          <button
            type="button"
            onClick={() => setIsInteractive(false)}
            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-sand bg-ivory/95 px-3 py-2 text-xs font-semibold text-charcoal shadow-sm backdrop-blur-xs transition-colors hover:bg-linen cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5 text-mediterranean" strokeWidth={1.75} />
            <span>{isPl ? "Zablokuj przewijanie" : "Lock scroll"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

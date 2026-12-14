"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Hand, Lock } from "lucide-react";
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
import type {
  MapCity,
  MapTrip,
  TripMapData,
} from "@/components/maps/tripMapData";
import { useLocale } from "@/context/LocaleContext";
import { getSiteCopy } from "@/lib/i18n/site";
import { dayColour } from "@/lib/itinerary";
import type { DepartureHubSlug } from "@/types/domain";

const MAINLAND: L.LatLngBoundsLiteral = [
  [32.9, 8.1],
  [37.35, 11.15],
];

function townIcon(city: MapCity, active: boolean): L.DivIcon {
  const size = active ? 26 : 18;
  return L.divIcon({
    className: "adaymore-map-pin",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<button type="button" data-testid="map-marker-${city.slug}" aria-label="${escapeHtml(city.name)}" aria-pressed="${active}" style="width:44px;height:44px;background:transparent;border:0;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;"><span style="width:${size}px;height:${size}px;border-radius:9999px;background:${active ? "#E16B42" : PETROL};border:3px solid ${IVORY};box-shadow:0 1px 5px rgba(4,42,48,.45);"></span></button>`,
  });
}

/** Every trip from one town at once, or a single trip with its stops and days. */
export default function TunisiaMasterMapCanvas({
  data,
  city,
  trips,
  selected,
  activeStopId,
  activePlaceId,
  onCity,
  onTrip,
  onStop,
  onPlace,
}: {
  data: TripMapData;
  city: DepartureHubSlug;
  trips: MapTrip[];
  selected: MapTrip | null;
  activeStopId: string | null;
  activePlaceId: string | null;
  onCity: (slug: DepartureHubSlug) => void;
  onTrip: (slug: string) => void;
  onStop: (id: string) => void;
  onPlace: (id: string) => void;
}) {
  const { locale } = useLocale();
  const copy = getSiteCopy(locale).map;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);
  const stopsRef = useRef(new Map<string, L.Marker>());
  const handlers = useRef({ onCity, onTrip, onStop, onPlace });
  const [guarded, setGuarded] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    handlers.current = { onCity, onTrip, onStop, onPlace };
  }, [onCity, onTrip, onStop, onPlace]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = L.map(container, { scrollWheelZoom: false, zoomControl: false });
    L.control.zoom({ position: "topright" }).addTo(map);
    map.fitBounds(MAINLAND);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &middot; <a href="https://project-osrm.org/">OSRM</a>',
      maxZoom: 18,
    }).addTo(map);
    mapRef.current = map;
    layersRef.current = L.layerGroup().addTo(map);

    const onSize = () => {
      setGuarded(isTouchDeviceViewport());
      map.invalidateSize({ pan: false });
    };
    const observer = new ResizeObserver(onSize);
    observer.observe(container);
    const onTouch = (event: TouchEvent) => {
      if (event.touches.length >= 2) setUnlocked(true);
    };
    container.addEventListener("touchstart", onTouch, { passive: true });
    return () => {
      observer.disconnect();
      container.removeEventListener("touchstart", onTouch);
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  const free = !guarded || unlocked;
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.dragging[free ? "enable" : "disable"]();
    map.touchZoom[free ? "enable" : "disable"]();
  }, [free]);

  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;
    layers.clearLayers();
    stopsRef.current.clear();
    const bounds = L.latLngBounds([]);

    if (selected) {
      const multiDay = selected.days > 1;
      getRouteParts(selected.stops, selected.road, selected.atSea).forEach(
        (part, i) => {
          bounds.extend(part);
          layers.addLayer(
            L.polyline(part, { color: IVORY, weight: 9, opacity: 0.9 }),
          );
          layers.addLayer(
            L.polyline(part, {
              color: multiDay ? dayColour(selected.stops[i + 1].day) : PETROL,
              weight: 4.5,
              dashArray: selected.road
                ? undefined
                : selected.atSea
                  ? "1 8"
                  : "2 9",
            }),
          );
        },
      );
      const home = data.cities.find((c) => c.slug === city);
      if (home) {
        layers.addLayer(
          L.marker(home.coordinates, {
            icon: buildPin({
              testId: `map-marker-${home.slug}`,
              label: escapeHtml(home.name),
              text: "A",
              background: PETROL,
              color: IVORY,
              active: false,
            }),
          }).bindTooltip(escapeHtml(home.name)),
        );
      }
      for (const stop of selected.stops) {
        if (atHotel(stop)) continue;
        const marker = L.marker(stop.coordinates, {
          icon: checkpointPin(stop, false, locale === "pl", multiDay),
          zIndexOffset: 300,
        })
          .bindPopup(popup(stop.title, stop.locationName, stop.illustrativeTime))
          .on("click", () => handlers.current.onStop(stop.id));
        layers.addLayer(marker);
        stopsRef.current.set(stop.id, marker);
      }
    } else {
      const sightTargets: L.CircleMarker[] = [];
      for (const place of data.sights) {
        const active = place.id === activePlaceId;
        if (active) bounds.extend(place.coordinates);
        layers.addLayer(
          L.circleMarker(place.coordinates, {
            radius: active ? 9 : 4.5,
            color: active ? IVORY : PETROL,
            weight: active ? 3 : 2,
            fillColor: active ? "#E16B42" : IVORY,
            fillOpacity: 1,
            interactive: false,
          }),
        );
        // A wide unseen dot makes a small sight easy to tap.
        sightTargets.push(
          L.circleMarker(place.coordinates, {
            radius: 15,
            stroke: false,
            fillOpacity: 0,
            className: `adaymore-sight-${place.id}`,
          })
            .on("click", () => handlers.current.onPlace(place.id))
            .bindTooltip(escapeHtml(place.label ?? place.name), {
            permanent: Boolean(place.label),
            direction: "left",
            offset: [-6, 0],
            className: place.label ? "adaymore-map-label" : "",
          }),
        );
      }
      for (const trip of trips) {
        for (const part of getRouteParts(trip.stops, trip.road, trip.atSea)) {
          bounds.extend(part);
          const line = L.polyline(part, {
            color: trip.atSea ? "#0F7480" : PETROL,
            weight: 3,
            opacity: 0.45,
            dashArray: trip.atSea ? "1 8" : trip.road ? undefined : "2 9",
          });
          // A wide unseen line makes a thin road easy to hit.
          const target = L.polyline(part, { weight: 16, opacity: 0 })
            .bindTooltip(escapeHtml(trip.title), { sticky: true })
            .on("click", () => handlers.current.onTrip(trip.slug))
            .on("mouseover", () => line.setStyle({ opacity: 1, weight: 5 }))
            .on("mouseout", () => line.setStyle({ opacity: 0.45, weight: 3 }));
          layers.addLayer(line);
          layers.addLayer(target);
        }
      }
      // Above the roads, so a sight beside a road is still the one you hit.
      for (const target of sightTargets) layers.addLayer(target);
      for (const zone of data.pickups) {
        if (zone.city !== city) continue;
        layers.addLayer(
          L.circleMarker(zone.coordinates, {
            radius: 5,
            color: IVORY,
            weight: 2,
            fillColor: PETROL,
            fillOpacity: 1,
          }).bindTooltip(escapeHtml(zone.name)),
        );
      }
      for (const town of data.cities) {
        layers.addLayer(
          L.marker(town.coordinates, {
            icon: townIcon(town, town.slug === city),
            zIndexOffset: town.slug === city ? 500 : 200,
          })
            .bindTooltip(escapeHtml(town.name), {
              direction: "right",
              offset: [12, 0],
              // Sousse, Port El Kantaoui and Monastir are too close to all be named.
              permanent:
                town.slug === city || ["tunis", "hammamet"].includes(town.slug),
              className: "adaymore-map-label",
            })
            .on("click", () => handlers.current.onCity(town.slug)),
        );
      }
    }
    map.fitBounds(bounds.isValid() ? bounds : MAINLAND, {
      // From 1024 px the list of trips lies over the left side of the map.
      paddingTopLeft: [window.innerWidth >= 1024 ? 450 : 34, 34],
      // Keeps pins clear of the map credits and the touch button.
      paddingBottomRight: [34, 66],
      maxZoom: 12,
    });
  }, [data, city, trips, selected, activePlaceId, locale]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selected) return;
    for (const stop of selected.stops) {
      const marker = stopsRef.current.get(stop.id);
      if (!marker) continue;
      const active = stop.id === activeStopId;
      marker.setIcon(
        checkpointPin(stop, active, locale === "pl", selected.days > 1),
      );
      marker.setZIndexOffset(active ? 600 : 300);
      if (active) {
        marker.openPopup();
        map.panInside(stop.coordinates, { padding: [60, 60] });
      }
    }
  }, [activeStopId, selected, locale]);

  return (
    <div className="relative isolate h-full w-full overflow-hidden rounded-[1.5rem] bg-linen [&_.leaflet-control-zoom_a]:!h-11 [&_.leaflet-control-zoom_a]:!w-11 [&_.leaflet-control-zoom_a]:!leading-[44px]">
      <div
        ref={containerRef}
        role="group"
        aria-label={copy.label}
        className="h-full w-full"
        style={{ touchAction: free ? "none" : "pan-y" }}
      />
      {guarded && (
        <button
          type="button"
          onClick={() => setUnlocked((v) => !v)}
          className="absolute bottom-3 left-3 z-[450] inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-ivory px-4 text-sm font-semibold text-ink"
        >
          {unlocked ? (
            <Lock className="h-4 w-4" />
          ) : (
            <Hand className="h-4 w-4" />
          )}
          {unlocked ? copy.lock : copy.unlock}
        </button>
      )}
    </div>
  );
}

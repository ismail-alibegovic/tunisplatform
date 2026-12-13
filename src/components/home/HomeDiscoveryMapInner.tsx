"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ArrowUpRight, Compass, Hand, Lock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import type { ActiveLocale } from "@/config/locales";
import { useLocale } from "@/context/LocaleContext";
import { formatToursCount } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";
import type { DepartureCity } from "@/types/domain";

export interface DiscoveryLandmark {
  id: string;
  name: string;
  region: string;
  coordinates: [number, number];
  summary: string;
  href: string;
  ctaLabel: string;
  kind: "hub" | "landmark";
  tourCount?: number;
  isPrimaryHub?: boolean;
}

function getKeyHighlights(locale: ActiveLocale): DiscoveryLandmark[] {
  if (locale === "pl") {
    return [
      {
        id: "landmark-el-jem",
        name: "Amfiteatr w El Jem",
        region: "Dziedzictwo rzymskie UNESCO",
        coordinates: [35.2964, 10.7069],
        summary:
          "Największe rzymskie koloseum w Afryce Północnej z III w., w odległości 40–60 minut jazdy z Mahdii, Monastiru i Susy.",
        href: "/tours/el-jem-roman-amphitheatre-half-day",
        ctaLabel: "Zobacz El Jem (pół dnia)",
        kind: "landmark",
      },
      {
        id: "landmark-kairouan",
        name: "Wielki Meczet w Kairuanie",
        region: "Duchowa stolica i Aghlabidzi",
        coordinates: [35.6815, 10.1038],
        summary:
          "Tunezyjska medyna UNESCO z VII wieku, historyczne baseny Aghlabidów oraz tradycyjne pracownie tkackie.",
        href: "/tours/el-jem-kairouan-monastir-heritage",
        ctaLabel: "Zobacz szlak dziedzictwa",
        kind: "landmark",
      },
      {
        id: "landmark-kuriat",
        name: "Rezerwat Wysp Kuriat",
        region: "Morski rezerwat przyrody",
        coordinates: [35.7981, 11.0336],
        summary:
          "Chronione dwie wapienne wyspy 18 km od mariny w Monastirze — z turkusowymi płyciznami i plażami żółwi morskich.",
        href: "/tours/kuriat-islands-sea-escape",
        ctaLabel: "Zobacz rejs na Kuriat",
        kind: "landmark",
      },
      {
        id: "landmark-carthage",
        name: "Kartagina i Sidi Bou Saïd",
        region: "Północne wybrzeże i Zatoka Tuniska",
        coordinates: [36.8705, 10.3414],
        summary:
          "Punickie porty, nadmorskie Termy Antonina oraz biało-niebieskie uliczki na klifie nad Zatoką Tuniską.",
        href: "/tours/tunis-medina-carthage-sidi-bou-said",
        ctaLabel: "Zobacz Tunis i Kartaginę",
        kind: "landmark",
      },
      {
        id: "landmark-matmata",
        name: "Matmata — domy troglodytów",
        region: "Brama Sahary · Dzień 1",
        coordinates: [33.5444, 9.9694],
        summary:
          "Podziemne dziedzińce Amazighów wykute w ochrowych wzgórzach wapiennych na trasie w stronę Douz.",
        href: "/sahara",
        ctaLabel: "Odkryj 2-dniową Saharę",
        kind: "landmark",
      },
      {
        id: "landmark-douz",
        name: "Douz i Szott El Jerid",
        region: "Wielki Erg Wschodni i słone jezioro",
        coordinates: [33.4664, 9.0203],
        summary:
          "Złote wydmy pustyni, karawany wielbłądów o zachodzie słońca i rozległa tafla soli przemierzana podczas wypraw 2-dniowych.",
        href: "/tours/two-day-sahara-express",
        ctaLabel: "Zobacz Sahara Express",
        kind: "landmark",
      },
    ];
  }

  return [
    {
      id: "landmark-el-jem",
      name: "El Jem Amphitheatre",
      region: "UNESCO Roman Heritage",
      coordinates: [35.2964, 10.7069],
      summary:
        "North Africa's grandest 3rd-century Roman Colosseum, reachable in 40–60 minutes from Mahdia, Monastir, and Sousse.",
      href: "/tours/el-jem-roman-amphitheatre-half-day",
      ctaLabel: "View El Jem Half-Day",
      kind: "landmark",
    },
    {
      id: "landmark-kairouan",
      name: "Kairouan Great Mosque",
      region: "Spiritual & Aghlabid Capital",
      coordinates: [35.6815, 10.1038],
      summary:
        "Tunisia's 7th-century UNESCO medina, Aghlabid water basins, and traditional hand-knotted carpet ateliers.",
      href: "/tours/el-jem-kairouan-monastir-heritage",
      ctaLabel: "View Heritage Trilogy",
      kind: "landmark",
    },
    {
      id: "landmark-kuriat",
      name: "Kuriat Islands Reserve",
      region: "Offshore Marine Sanctuary",
      coordinates: [35.7981, 11.0336],
      summary:
        "Protected twin limestone islands 18 km off Monastir Cap Marina with shallow turquoise lagoons and sea-turtle beaches.",
      href: "/tours/kuriat-islands-sea-escape",
      ctaLabel: "View Kuriat Sail",
      kind: "landmark",
    },
    {
      id: "landmark-carthage",
      name: "Carthage & Sidi Bou Saïd",
      region: "Northern Coast & Gulf of Tunis",
      coordinates: [36.8705, 10.3414],
      summary:
        "Punic harbours, seaside Antonine Baths, and cliffside blue-and-white alleys overlooking the Gulf of Tunis.",
      href: "/tours/tunis-medina-carthage-sidi-bou-said",
      ctaLabel: "View Tunis & Carthage",
      kind: "landmark",
    },
    {
      id: "landmark-matmata",
      name: "Matmata Troglodytes",
      region: "Sahara Gateway · Day 1",
      coordinates: [33.5444, 9.9694],
      summary:
        "Subterranean Amazigh courtyard homes carved into ochre limestone hills on the route to Douz.",
      href: "/sahara",
      ctaLabel: "Explore 2-Day Sahara",
      kind: "landmark",
    },
    {
      id: "landmark-douz",
      name: "Douz & Chott El Jerid",
      region: "Grand Erg Oriental & Salt Lake",
      coordinates: [33.4664, 9.0203],
      summary:
        "Golden desert dunes, sunset camel caravans, and shimmering salt flats crossed on our 2-day desert circuits.",
      href: "/tours/two-day-sahara-express",
      ctaLabel: "View 2-Day Sahara Express",
      kind: "landmark",
    },
  ];
}

export interface HomeDiscoveryMapInnerProps {
  cities: DepartureCity[];
  tourCountsByCity: Record<string, number>;
}

export function HomeDiscoveryMapInner({
  cities,
  tourCountsByCity,
}: HomeDiscoveryMapInnerProps) {
  const { locale, buildLocalizedPath } = useLocale();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});

  const points: DiscoveryLandmark[] = [
    ...cities.map((c) => ({
      id: `hub-${c.slug}`,
      name: c.name,
      region: c.region,
      coordinates: c.coordinates,
      summary: c.description,
      href: `/destinations/${c.slug}`,
      ctaLabel:
        locale === "pl" ? `Wycieczki z: ${c.name}` : `Tours from ${c.name}`,
      kind: "hub" as const,
      tourCount: tourCountsByCity[c.slug] ?? 0,
      isPrimaryHub: c.isPrimaryHub,
    })),
    ...getKeyHighlights(locale),
  ];

  const [activeId, setActiveId] = useState<string>("hub-monastir");
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);
  const [mapUnlocked, setMapUnlocked] = useState<boolean>(false);
  const activePoint = points.find((p) => p.id === activeId) ?? points[0];

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const coarse =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches ||
        "ontouchstart" in window);
    setIsTouchDevice(coarse);

    const map = L.map(mapContainerRef.current, {
      center: [35.35, 10.05],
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

    mapInstanceRef.current = map;

    points.forEach((pt) => {
      const isHub = pt.kind === "hub";
      const bg = pt.isPrimaryHub
        ? "#B85F41"
        : isHub
          ? "#174B63"
          : "#65704D";

      const iconHtml = `
        <div style="display:flex;align-items:center;gap:4px;transform:translate(-50%,-50%);">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:${isHub ? 16 : 12}px;height:${isHub ? 16 : 12}px;border-radius:999px;background:${bg};border:2px solid #F7F3EB;box-shadow:0 1px 4px rgba(36,39,35,0.35);"></span>
          <span style="background:#F7F3EB;color:#242723;border:1px solid #DCC9AA;border-radius:2px;padding:1px 5px;font-size:10px;font-weight:600;white-space:nowrap;line-height:1.25;">${pt.name}</span>
        </div>
      `;

      const marker = L.marker(pt.coordinates, {
        icon: L.divIcon({
          className: "tunaya-map-pin",
          html: iconHtml,
          iconSize: [0, 0],
        }),
      }).addTo(map);

      const localizedPopupHref = buildLocalizedPath(pt.href, locale);
      marker.bindPopup(
        `<div style="min-width:185px;">
          <p style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#5A5D56;margin:0 0 2px;">${pt.region}</p>
          <p style="font-weight:600;font-size:14px;color:#242723;margin:0 0 4px;">${pt.name}</p>
          <p style="font-size:12px;color:#5A5D56;margin:0 0 8px;">${pt.summary.slice(0, 110)}...</p>
          <a href="${localizedPopupHref}" style="font-size:12px;font-weight:600;color:#B85F41;text-decoration:underline;">${pt.ctaLabel} →</a>
        </div>`,
      );

      marker.on("click", () => {
        setActiveId(pt.id);
      });

      markersRef.current[pt.id] = marker;
    });

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            map.invalidateSize();
          })
        : null;
    if (resizeObserver && mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      markersRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isTouchDevice) return;
    if (mapUnlocked) {
      map.dragging.enable();
      map.touchZoom.enable();
    } else {
      map.dragging.disable();
      map.touchZoom.disable();
    }
  }, [isTouchDevice, mapUnlocked]);

  const handleSelectPoint = (pt: DiscoveryLandmark) => {
    setActiveId(pt.id);
    const map = mapInstanceRef.current;
    const marker = markersRef.current[pt.id];
    if (map) {
      map.flyTo(pt.coordinates, pt.kind === "hub" ? 9 : 8, {
        duration: 0.65,
      });
    }
    if (marker) {
      marker.openPopup();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Selector & Active Dossier */}
      <div className="lg:col-span-5 flex flex-col justify-between rounded-[4px] border border-sand bg-ivory p-4 sm:p-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate">
            {locale === "pl"
              ? "6 miast wyjazdu · Najważniejsze atrakcje Tunezji"
              : "6 Departure Cities · Key Tunisia Highlights"}
          </p>

          <div className="mt-3 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 sm:gap-1.5">
            {points.map((pt) => {
              const selected = pt.id === activePoint.id;
              return (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => handleSelectPoint(pt)}
                  className={cn(
                    "inline-flex min-h-[44px] sm:min-h-0 shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-[3px] border px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs transition-colors cursor-pointer",
                    selected
                      ? "border-charcoal bg-charcoal text-ivory font-semibold"
                      : "border-sand bg-linen/60 text-charcoal hover:bg-linen",
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full shrink-0",
                      pt.isPrimaryHub
                        ? "bg-terracotta"
                        : pt.kind === "hub"
                          ? "bg-mediterranean"
                          : "bg-olive",
                    )}
                  />
                  <span>{pt.name}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 sm:mt-5 rounded-[4px] border border-sand bg-linen/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge
                tone={
                  activePoint.isPrimaryHub
                    ? "terracotta"
                    : activePoint.kind === "hub"
                      ? "mediterranean"
                      : "olive"
                }
              >
                {activePoint.kind === "hub"
                  ? locale === "pl"
                    ? "Miasto wyjazdu"
                    : "Departure City"
                  : locale === "pl"
                    ? "Wyróżniona atrakcja"
                    : "Key Highlight"}
              </Badge>
              <span className="font-mono text-[11px] text-slate">
                {activePoint.coordinates[0].toFixed(4)}° N,{" "}
                {activePoint.coordinates[1].toFixed(4)}° E
              </span>
            </div>

            <h3 className="mt-3 font-serif text-2xl font-medium text-charcoal">
              {activePoint.name}
            </h3>
            <p className="mt-0.5 text-xs font-medium text-mediterranean">
              {activePoint.region}
              {typeof activePoint.tourCount === "number"
                ? ` · ${formatToursCount(activePoint.tourCount, locale)}`
                : ""}
            </p>
            <p className="mt-2.5 text-sm text-charcoal/85 leading-relaxed">
              {activePoint.summary}
            </p>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <LocaleLink
                href={activePoint.href}
                className={buttonVariants({
                  variant: "primary",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-0",
                })}
              >
                <span>{activePoint.ctaLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </LocaleLink>
              {activePoint.kind === "hub" && (
                <LocaleLink
                  href={`/tours?city=${activePoint.id.replace("hub-", "")}`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "min-h-[44px] sm:min-h-0",
                  })}
                >
                  <span>
                    {locale === "pl"
                      ? "Filtruj katalog"
                      : "Filter Catalogue"}
                  </span>
                </LocaleLink>
              )}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-sand pt-4 text-xs text-slate">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-terracotta" />
            <span>
              {locale === "pl"
                ? "Główne miasto wyjazdu (Monastir)"
                : "Primary Departure City (Monastir)"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-mediterranean" />
            <span>
              {locale === "pl"
                ? "Miasta wybrzeża i stolica"
                : "Coastal & Capital Cities"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-olive" />
            <span>
              {locale === "pl"
                ? "Zabytki i atrakcje Sahary"
                : "Heritage & Sahara Landmarks"}
            </span>
          </span>
        </div>
      </div>

      {/* Right Leaflet Canvas */}
      <div className="lg:col-span-7 overflow-hidden rounded-[4px] border border-sand bg-linen">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand bg-ivory px-4 py-2.5 text-xs text-slate">
          <span className="inline-flex items-center gap-1.5 font-medium text-charcoal">
            <Compass
              className="h-3.5 w-3.5 text-terracotta"
              strokeWidth={1.75}
            />
            <span>
              {locale === "pl"
                ? "Geografia wycieczek po Tunezji"
                : "Tunisia Excursion Geography"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px]">
            <MapPin
              className="h-3 w-3 text-mediterranean"
              strokeWidth={1.75}
            />
            <span>
              {isTouchDevice && !mapUnlocked
                ? locale === "pl"
                  ? "Bezpieczne przewijanie · Dotknij mapy"
                  : "Scroll-safe · Tap map to pan"
                : locale === "pl"
                  ? "Kliknij pinezkę, aby zobaczyć szczegóły"
                  : "Click any marker to inspect"}
            </span>
          </span>
        </div>
        <div className="relative overflow-hidden">
          <div
            ref={mapContainerRef}
            className="h-[300px] sm:h-[400px] lg:h-[440px] w-full overflow-hidden z-10"
            aria-label={
              locale === "pl"
                ? "Interaktywna mapa miast wyjazdu i atrakcji w Tunezji"
                : "Interactive map of Tunisia departure cities and excursion highlights"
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
                  {locale === "pl"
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
              <span>{locale === "pl" ? "Zablokuj mapę" : "Lock map"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Check, Compass, MapPin } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatToursCount } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";
import type { DepartureCity, DepartureHubSlug, Tour } from "@/types/domain";

export interface TunisiaDiscoveryMapProps {
  cities: DepartureCity[];
  tourCountsByCity: Record<string, number>;
  tours?: Tour[];
}

// Map bounds calibrated to Tunisia's coastline and Sahara gateway (lat 32.1..37.6, lon 7.4..12.1)
const MAP_W = 520;
const MAP_H = 620;
const MIN_LON = 7.4;
const MAX_LAT = 37.6;
const SCALE_X = 90;
const SCALE_Y = 110;

function projectGeo(lat: number, lon: number): { x: number; y: number } {
  return {
    x: 36 + (lon - MIN_LON) * SCALE_X,
    y: 24 + (MAX_LAT - lat) * SCALE_Y,
  };
}

// Geographically grounded Tunisia land silhouette (Tabarka -> Cap Blanc -> Tunis -> Cap Bon -> Sahel -> Gabes -> South -> Western Atlas -> Tabarka)
const TUNISIA_GEO_OUTLINE: [number, number][] = [
  [36.95, 8.75], // Tabarka / Algerian coast
  [37.1, 8.95],
  [37.23, 9.22], // Cap Serrat
  [37.34, 9.85], // Cap Blanc / Bizerte
  [37.24, 9.95],
  [37.16, 10.22], // Ghar El Melh
  [36.92, 10.33], // Gammarth
  [36.85, 10.34], // Sidi Bou Said / Carthage
  [36.8, 10.28], // La Goulette
  [36.73, 10.34], // Hammam Lif
  [36.85, 10.58], // Gulf of Tunis east
  [37.08, 11.04], // Cap Bon tip (El Haouaria)
  [36.85, 11.12], // Kelibia
  [36.58, 10.88], // Korba
  [36.45, 10.74], // Nabeul
  [36.4, 10.61], // Hammamet
  [36.22, 10.48], // Bouficha / Gulf of Hammamet
  [36.03, 10.51], // Hergla
  [35.89, 10.59], // Port El Kantaoui
  [35.83, 10.64], // Sousse
  [35.78, 10.83], // Monastir promontory
  [35.63, 11.05], // Bekalta / Cap Dimas
  [35.5, 11.08], // Mahdia peninsula
  [35.23, 11.15], // Chebba
  [34.92, 10.95],
  [34.74, 10.76], // Sfax
  [34.52, 10.45],
  [34.3, 10.08], // Skhira
  [33.88, 10.1], // Gabes
  [33.68, 10.45],
  [33.58, 10.88],
  [33.48, 11.12], // Zarzis peninsula
  [33.17, 11.56], // Ras Ajdir (Libyan border)
  [32.72, 11.2],
  [32.35, 10.62],
  [32.18, 10.28], // Southern Sahara corridor edge
  [32.22, 9.4],
  [32.55, 8.85], // Erg Oriental / El Borma approach
  [33.25, 8.15],
  [33.75, 7.8], // Nefta / western Chott El Jerid
  [34.12, 7.92], // Tamerza / Chebika border
  [34.48, 8.15],
  [34.95, 8.32],
  [35.42, 8.38],
  [35.9, 8.36],
  [36.32, 8.35], // El Kef border
  [36.68, 8.45],
];

const DJERBA_SILHOUETTE: [number, number][] = [
  [33.88, 10.76],
  [33.89, 10.98],
  [33.76, 11.04],
  [33.7, 10.85],
  [33.78, 10.72],
];

const KERKENNAH_SILHOUETTE: [number, number][] = [
  [34.77, 11.18],
  [34.81, 11.3],
  [34.67, 11.2],
  [34.63, 11.08],
];

const CHOTT_EL_JERID_SHAPE: [number, number][] = [
  [33.98, 8.18],
  [34.04, 8.65],
  [33.92, 9.02],
  [33.74, 8.88],
  [33.66, 8.42],
  [33.78, 8.12],
];

function toSvgPath(coords: [number, number][], close = true): string {
  return (
    coords
      .map(([lat, lon], idx) => {
        const { x, y } = projectGeo(lat, lon);
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ") + (close ? " Z" : "")
  );
}

const FALLBACK_CITY_IMAGES: Record<DepartureHubSlug, string> = {
  monastir: "/images/hero/hero-monastir-ribat.webp",
  tunis: "/images/hero/hero-sidi-bou-said.webp",
  hammamet: "/images/destinations/hammamet-kasbah-medina.webp",
  mahdia: "/images/destinations/mahdia-skifa-el-kahla.webp",
  sousse: "/images/destinations/sousse-ribat-medina.webp",
  "port-el-kantaoui": "/images/destinations/port-el-kantaoui-marina.webp",
};

type LabelPlacement = "left" | "right" | "top-left";

const CITY_LABEL_PLACEMENT: Record<DepartureHubSlug, LabelPlacement> = {
  tunis: "left",
  hammamet: "right",
  "port-el-kantaoui": "top-left",
  sousse: "left",
  monastir: "right",
  mahdia: "right",
};

const CITY_ORDER: DepartureHubSlug[] = [
  "tunis",
  "hammamet",
  "port-el-kantaoui",
  "sousse",
  "monastir",
  "mahdia",
];

function formatCoords(coords: [number, number]): string {
  return `${coords[0].toFixed(2)}°N · ${coords[1].toFixed(2)}°E`;
}

export function TunisiaDiscoveryMap({
  cities,
  tourCountsByCity,
  tours = [],
}: TunisiaDiscoveryMapProps) {
  const { locale, messages } = useLocale();
  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();
  const isPl = locale === "pl";

  const orderedCities = useMemo(() => {
    const bySlug = new Map(cities.map((c) => [c.slug, c]));
    return CITY_ORDER.map((slug) => bySlug.get(slug)).filter(
      (c): c is DepartureCity => Boolean(c),
    );
  }, [cities]);

  const [selectedSlug, setSelectedSlug] = useState<DepartureHubSlug>("monastir");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeCity =
    orderedCities.find((c) => c.slug === selectedSlug) ?? orderedCities[0];

  const activeHubMeta = activeCity
    ? getDepartureHubMeta(activeCity.slug, locale)
    : undefined;

  const activeExcursionCount = activeCity
    ? (tourCountsByCity[activeCity.slug] ??
      tours.filter((t) => t.departureCitySlugs.includes(activeCity.slug)).length)
    : 0;

  const sampleRoutes = useMemo(() => {
    if (!activeCity || tours.length === 0) return [];
    return tours
      .filter((t) => t.departureCitySlugs.includes(activeCity.slug))
      .sort((a, b) => (a.featuredPriority ?? 99) - (b.featuredPriority ?? 99))
      .slice(0, 3);
  }, [activeCity, tours]);

  const handleMarkerKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      if (orderedCities.length === 0) return;
      let nextIndex = -1;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % orderedCities.length;
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        nextIndex =
          (currentIndex - 1 + orderedCities.length) % orderedCities.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = orderedCities.length - 1;
      }

      if (nextIndex >= 0) {
        event.preventDefault();
        const targetCity = orderedCities[nextIndex];
        setSelectedSlug(targetCity.slug);
        tabRefs.current[targetCity.slug]?.focus();
      }
    },
    [orderedCities],
  );

  const tunisiaPath = useMemo(() => toSvgPath(TUNISIA_GEO_OUTLINE, true), []);
  const djerbaPath = useMemo(() => toSvgPath(DJERBA_SILHOUETTE, true), []);
  const kerkennahPath = useMemo(
    () => toSvgPath(KERKENNAH_SILHOUETTE, true),
    [],
  );
  const chottPath = useMemo(() => toSvgPath(CHOTT_EL_JERID_SHAPE, true), []);

  // Subtle graticule lines for 33..37°N and 8..11°E
  const latLines = [33, 34, 35, 36, 37].map((lat) => ({
    lat,
    y: projectGeo(lat, MIN_LON).y,
  }));
  const lonLines = [8, 9, 10, 11].map((lon) => ({
    lon,
    x: projectGeo(MAX_LAT, lon).x,
  }));

  // Kuriat Islands tiny offshore reference dot (non-interactive cartographic detail)
  const kuriatPos = projectGeo(35.798, 11.033);
  const elJemPos = projectGeo(35.296, 10.707);
  const kairouanPos = projectGeo(35.681, 10.104);
  const douzPos = projectGeo(33.466, 9.02);

  if (!activeCity) return null;

  const isPreferredCity =
    isHydrated && preferredDepartureCity === activeCity.slug;

  const cityImageSrc =
    FALLBACK_CITY_IMAGES[activeCity.slug] ??
    "/images/hero/hero-monastir-ribat.webp";

  const tabpanelId = `tunisia-map-panel-${activeCity.slug}`;

  return (
    <div
      data-testid="tunisia-discovery-map"
      className="overflow-hidden rounded-[4px] border border-aqua/20 bg-petrol text-ivory shadow-[0_24px_60px_-24px_rgba(4,42,48,0.65)]"
    >
      {/* Top Cartographic Masthead */}
      <div className="flex flex-col gap-3 border-b border-aqua/15 bg-petrol-deep/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div className="flex items-center gap-3">
          <Compass className="h-4 w-4 shrink-0 text-aqua" strokeWidth={1.5} />
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-aqua">
            {messages.home.destinations.discoveryEyebrow} · 32°–37°N
          </p>
        </div>
        <p className="text-xs text-ivory/75">
          {messages.home.destinations.selectCityHint}
        </p>
      </div>

      {/* Main Split Stage: SVG Map Canvas + Editorial Dossier Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Interactive Branded SVG Canvas */}
        <div className="relative lg:col-span-7 border-b border-aqua/15 lg:border-b-0 lg:border-r bg-[radial-gradient(ellipse_at_72%_32%,rgba(130,191,192,0.12)_0%,rgba(7,61,69,0.92)_58%,rgba(4,42,48,1)_100%)] p-3 sm:p-6">
          <div className="relative mx-auto w-full max-w-[500px] aspect-[520/620]">
            <svg
              viewBox={`0 0 ${MAP_W} ${MAP_H}`}
              aria-hidden="true"
              className="h-full w-full select-none overflow-visible"
            >
              <defs>
                <linearGradient id="tunisia-land-fill" x1="0" y1="0" x2="0.4" y2="1">
                  <stop offset="0%" stopColor="#0D525C" stopOpacity="0.95" />
                  <stop offset="68%" stopColor="#08424B" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#06343B" stopOpacity="0.98" />
                </linearGradient>
                <linearGradient id="sahara-dunes-glow" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#E16B42" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#E16B42" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Latitude & Longitude Graticules */}
              <g stroke="#82BFC0" strokeOpacity="0.14" strokeWidth="0.75">
                {latLines.map(({ lat, y }) => (
                  <g key={`lat-${lat}`}>
                    <line x1="20" y1={y} x2={MAP_W - 14} y2={y} strokeDasharray="3 5" />
                    <text
                      x="18"
                      y={y - 4}
                      fill="#82BFC0"
                      fillOpacity="0.55"
                      fontSize="9"
                      fontFamily="var(--font-jetbrains-mono), monospace"
                    >
                      {lat}°N
                    </text>
                  </g>
                ))}
                {lonLines.map(({ lon, x }) => (
                  <g key={`lon-${lon}`}>
                    <line x1={x} y1="16" x2={x} y2={MAP_H - 18} strokeDasharray="3 5" />
                    <text
                      x={x + 4}
                      y="24"
                      fill="#82BFC0"
                      fillOpacity="0.55"
                      fontSize="9"
                      fontFamily="var(--font-jetbrains-mono), monospace"
                    >
                      {lon}°E
                    </text>
                  </g>
                ))}
              </g>

              {/* Mediterranean Sea Cartographic Labels */}
              <g fill="#82BFC0" fillOpacity="0.55" fontFamily="var(--font-jetbrains-mono), monospace">
                <text x="385" y="64" fontSize="9.5" letterSpacing="2.4">
                  MEDITERRANEAN
                </text>
                <text x="385" y="77" fontSize="9.5" letterSpacing="2.4">
                  SEA
                </text>
                <text x="356" y="182" fontSize="8.5" letterSpacing="1.2" fillOpacity="0.5">
                  {isPl ? "Zatoka Hammametu" : "Gulf of Hammamet"}
                </text>
                <text x="328" y="405" fontSize="8.5" letterSpacing="1.2" fillOpacity="0.5">
                  {isPl ? "Zatoka Kabes" : "Gulf of Gabès"}
                </text>
              </g>

              {/* Tunisia Landmass Silhouette */}
              <path
                d={tunisiaPath}
                fill="url(#tunisia-land-fill)"
                stroke="#82BFC0"
                strokeOpacity="0.65"
                strokeWidth="1.35"
                strokeLinejoin="round"
              />

              {/* Offshore Islands (geographic accuracy — no departure pins on Djerba) */}
              <path
                d={kerkennahPath}
                fill="#0D525C"
                stroke="#82BFC0"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <path
                d={djerbaPath}
                fill="#0D525C"
                stroke="#82BFC0"
                strokeOpacity="0.4"
                strokeWidth="1"
              />

              {/* Chott El Jerid Salt Lake Contour */}
              <path
                d={chottPath}
                fill="#82BFC0"
                fillOpacity="0.12"
                stroke="#82BFC0"
                strokeOpacity="0.35"
                strokeWidth="0.9"
                strokeDasharray="2 2"
              />
              <text
                x="110"
                y="456"
                fill="#82BFC0"
                fillOpacity="0.5"
                fontSize="8"
                fontFamily="var(--font-jetbrains-mono), monospace"
                letterSpacing="0.8"
              >
                CHOTT EL JERID
              </text>

              {/* Sahara Horizon Arcs (south) */}
              <path
                d="M 55 520 Q 210 490 365 538 T 470 578"
                fill="none"
                stroke="#E16B42"
                strokeOpacity="0.38"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <path
                d="M 48 552 Q 200 524 345 572"
                fill="none"
                stroke="url(#sahara-dunes-glow)"
                strokeWidth="18"
                strokeLinecap="round"
              />
              <text
                x="150"
                y="565"
                fill="#F5F0E6"
                fillOpacity="0.48"
                fontSize="9"
                fontFamily="var(--font-jetbrains-mono), monospace"
                letterSpacing="2"
              >
                SAHARA · GRAND ERG ORIENTAL
              </text>

              {/* Sahel Corridor Route Arc linking Tunis -> Hammamet -> Sahel -> Mahdia */}
              <path
                d={`M ${projectGeo(36.8065, 10.1815).x} ${projectGeo(36.8065, 10.1815).y} Q 320 135 ${projectGeo(36.4, 10.6167).x} ${projectGeo(36.4, 10.6167).y} T ${projectGeo(35.8931, 10.5942).x} ${projectGeo(35.8931, 10.5942).y} L ${projectGeo(35.8256, 10.6369).x} ${projectGeo(35.8256, 10.6369).y} L ${projectGeo(35.7643, 10.8113).x} ${projectGeo(35.7643, 10.8113).y} L ${projectGeo(35.5047, 11.0622).x} ${projectGeo(35.5047, 11.0622).y}`}
                fill="none"
                stroke="#E16B42"
                strokeOpacity="0.45"
                strokeWidth="1.4"
                strokeDasharray="3 3"
              />

              {/* Subtle Geographic Context Reference Points (non-departure landmarks) */}
              <g fill="#82BFC0" fillOpacity="0.55" fontFamily="var(--font-jetbrains-mono), monospace" fontSize="7.5">
                <circle cx={kuriatPos.x} cy={kuriatPos.y} r="2" />
                <text x={kuriatPos.x + 6} y={kuriatPos.y + 3}>
                  Kuriat
                </text>
                <circle cx={kairouanPos.x} cy={kairouanPos.y} r="2" />
                <text x={kairouanPos.x - 42} y={kairouanPos.y + 3}>
                  Kairouan
                </text>
                <circle cx={elJemPos.x} cy={elJemPos.y} r="2" />
                <text x={elJemPos.x - 34} y={elJemPos.y + 3}>
                  El Jem
                </text>
                <circle cx={douzPos.x} cy={douzPos.y} r="2" fill="#E16B42" fillOpacity="0.7" />
                <text x={douzPos.x + 6} y={douzPos.y + 3} fill="#F5F0E6" fillOpacity="0.55">
                  Douz
                </text>
              </g>

              {/* Compass Rose (bottom right) */}
              <g transform="translate(466, 548)" stroke="#82BFC0" strokeOpacity="0.55" strokeWidth="1">
                <circle cx="0" cy="0" r="16" fill="none" strokeOpacity="0.25" />
                <line x1="0" y1="-20" x2="0" y2="12" />
                <line x1="-12" y1="0" x2="12" y2="0" strokeOpacity="0.4" />
                <polygon points="0,-20 -3,-11 3,-11" fill="#E16B42" stroke="none" />
                <text
                  x="-3"
                  y="-25"
                  fill="#82BFC0"
                  stroke="none"
                  fontSize="9"
                  fontFamily="var(--font-jetbrains-mono), monospace"
                >
                  N
                </text>
              </g>
            </svg>

            {/* Accessible Interactive Departure City Markers (6 hubs — zero Djerba/Zarzis) */}
            <div
              role="tablist"
              aria-label={messages.home.destinations.mapTitle}
              className="absolute inset-0"
            >
              {orderedCities.map((city, idx) => {
                const pos = projectGeo(city.coordinates[0], city.coordinates[1]);
                const leftPct = (pos.x / MAP_W) * 100;
                const topPct = (pos.y / MAP_H) * 100;
                const isSelected = city.slug === activeCity.slug;
                const placement = CITY_LABEL_PLACEMENT[city.slug];

                return (
                  <button
                    key={city.slug}
                    ref={(el) => {
                      tabRefs.current[city.slug] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tunisia-map-tab-${city.slug}`}
                    aria-selected={isSelected}
                    aria-controls={tabpanelId}
                    tabIndex={isSelected ? 0 : -1}
                    data-testid={`map-marker-${city.slug}`}
                    onClick={() => setSelectedSlug(city.slug)}
                    onKeyDown={(e) => handleMarkerKeyDown(e, idx)}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-none"
                  >
                    {/* 44px accessible hit target around pin */}
                    <span className="relative flex h-9 w-9 items-center justify-center rounded-full">
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute h-6 w-6 rounded-full border border-terracotta/70 bg-terracotta/25"
                        />
                      )}
                      {city.isPrimaryHub && !isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute h-5 w-5 rounded-full border border-terracotta/50"
                        />
                      )}
                      <span
                        className={cn(
                          "relative z-10 rounded-full border-2 transition-transform duration-200 group-hover:scale-125 group-focus-visible:ring-2 group-focus-visible:ring-ivory",
                          isSelected
                            ? "h-3.5 w-3.5 border-ivory bg-terracotta shadow-[0_0_16px_rgba(225,107,66,0.85)]"
                            : city.isPrimaryHub
                              ? "h-3 w-3 border-ivory bg-terracotta"
                              : "h-2.5 w-2.5 border-ivory/90 bg-aqua",
                        )}
                      />
                    </span>

                    {/* Crisp non-overlapping city label */}
                    <span
                      className={cn(
                        "pointer-events-none absolute whitespace-nowrap rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.06em] transition-colors",
                        placement === "left" &&
                          "right-full top-1/2 -translate-y-1/2 mr-0.5",
                        placement === "right" &&
                          "left-full top-1/2 -translate-y-1/2 ml-0.5",
                        placement === "top-left" &&
                          "right-full bottom-full -mb-2 mr-0.5",
                        isSelected
                          ? "border-terracotta bg-terracotta text-ivory shadow-sm"
                          : "border-aqua/35 bg-petrol-deep/90 text-ivory/90 group-hover:border-ivory/70 group-hover:text-ivory",
                      )}
                    >
                      {city.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom-left Legend */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-aqua/15 pt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-aqua/80">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-ivory bg-terracotta" />
                <span>{isPl ? "Monastir (Główna)" : "Monastir (Primary)"}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-ivory bg-aqua" />
                <span>{isPl ? "Miasta wyjazdu (5)" : "Departure Cities (5)"}</span>
              </span>
            </div>
            <span className="text-ivory/60">TUNISIA · 6 HUBS</span>
          </div>
        </div>

        {/* Right Editorial City Dossier Panel */}
        <div
          id={tabpanelId}
          role="tabpanel"
          aria-labelledby={`tunisia-map-tab-${activeCity.slug}`}
          data-testid="tunisia-map-detail-card"
          className="flex flex-col justify-between bg-ivory p-5 text-ink sm:p-8 lg:col-span-5"
        >
          <div>
            {/* Quick City Selector Strip for effortless touch navigation */}
            <div className="mb-5 flex flex-wrap gap-1.5 border-b border-sand pb-4">
              {orderedCities.map((c) => {
                const active = c.slug === activeCity.slug;
                return (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => setSelectedSlug(c.slug)}
                    className={cn(
                      "inline-flex min-h-[36px] items-center rounded-[2px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors cursor-pointer",
                      active
                        ? "border-petrol bg-petrol text-ivory"
                        : "border-sand bg-linen/70 text-ink/80 hover:border-petrol/40 hover:text-petrol",
                    )}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>

            {/* Destination Photograph */}
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-petrol-deep">
              <Image
                src={cityImageSrc}
                alt={activeCity.name}
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-petrol-deep/55 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                <span className="rounded-[2px] bg-ivory/95 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-petrol">
                  {activeHubMeta?.regionLabel ?? activeCity.region}
                </span>
                <span className="rounded-[2px] bg-petrol-deep/85 px-2 py-1 font-mono text-[10px] text-aqua">
                  {formatCoords(activeCity.coordinates)}
                </span>
              </div>
            </div>

            {/* City Title & Real Excursion Count */}
            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-3xl sm:text-4xl font-normal text-ink">
                {activeCity.name}
              </h3>
              <span className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-terracotta-hover">
                {formatToursCount(activeExcursionCount, locale)}
              </span>
            </div>

            <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-ink/80">
              {activeCity.description}
            </p>

            {/* Sample Local Departures */}
            {sampleRoutes.length > 0 && (
              <div className="mt-5 border-t border-sand pt-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate">
                  {isPl ? "Przykładowe trasy z tego miasta" : "Selected departures"}
                </p>
                <ul className="mt-2.5 space-y-1.5">
                  {sampleRoutes.map((tour) => (
                    <li key={tour.id}>
                      <LocaleLink
                        href={`/tours/${tour.slug}`}
                        className="group flex items-center justify-between gap-2 py-1 text-xs sm:text-sm text-ink hover:text-terracotta"
                      >
                        <span className="truncate font-medium">
                          {tour.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-slate group-hover:text-terracotta">
                          {tour.durationLabel} →
                        </span>
                      </LocaleLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="mt-6 space-y-3 border-t border-sand pt-5">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <LocaleLink
                href={`/tours?city=${activeCity.slug}`}
                className={buttonVariants({
                  variant: "primary",
                  size: "md",
                  className: "flex-1",
                })}
              >
                <span>{messages.home.destinations.discoveryCta}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </LocaleLink>

              <LocaleLink
                href={`/destinations/${activeCity.slug}`}
                className={buttonVariants({
                  variant: "outline",
                  size: "md",
                  className: "flex-1",
                })}
              >
                <span>
                  {isPl ? "Przewodnik po mieście" : "City Guide"}
                </span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
              </LocaleLink>
            </div>

            <button
              type="button"
              onClick={() => setPreferredDepartureCity(activeCity.slug)}
              disabled={isPreferredCity}
              className={cn(
                "flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[2px] border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer disabled:cursor-default",
                isPreferredCity
                  ? "border-olive/35 bg-olive/10 text-olive"
                  : "border-sand bg-linen/50 text-slate hover:border-petrol/40 hover:text-petrol",
              )}
            >
              {isPreferredCity ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>{messages.destinations.activeHubConfirmed}</span>
                </>
              ) : (
                <>
                  <MapPin className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                  <span>{messages.destinations.setActiveHubBtn}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

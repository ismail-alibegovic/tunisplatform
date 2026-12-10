import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Clock,
  Compass,
  MapPin,
  Navigation,
  Route,
  ShieldCheck,
} from "lucide-react";
import { DestinationMap } from "@/components/destinations/DestinationMap";
import type { DestinationMapMarker } from "@/components/destinations/DestinationMapInner";
import { DestinationToursExplorer } from "@/components/destinations/DestinationToursExplorer";
import { SetActiveHubButton } from "@/components/destinations/SetActiveHubButton";
import { TourCard } from "@/components/tours/TourCard";
import { Accordion } from "@/components/ui/Accordion";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import { DEPARTURE_HUBS, EXPERIENCE_CATEGORIES } from "@/config/navigation";
import {
  getDestinationDossierBySlug,
  getDestinationDossiers,
  getMediaManifest,
  getServerCatalogService,
} from "@/lib/data";
import type { DepartureHubSlug } from "@/types/domain";

const ATTRACTION_COORDINATES: Record<string, [number, number]> = {
  "Ribat of Monastir": [35.7763, 10.8331],
  "Habib Bourguiba Mausoleum": [35.7779, 10.8295],
  "Kuriat Islands Marine Reserve": [35.7995, 11.0338],
  "El Jem Roman Amphitheatre": [35.2964, 10.7069],
  "Medina of Tunis & Al-Zaytuna Mosque": [36.7972, 10.1712],
  "Bardo National Museum": [36.8094, 10.1344],
  "Carthage & Sidi Bou Saïd": [36.8531, 10.3233],
  "Kasbah & Medina of Hammamet": [36.3941, 10.6131],
  "Friguia Wildlife Park": [36.1972, 10.4222],
  "Nabeul Pottery & Cap Bon Coast": [36.4561, 10.7376],
  "Skifa El Kahla & Fatimid Medina": [35.5036, 11.0694],
  "Cape Africa Lighthouse & Marine Cemetery": [35.5067, 11.0806],
  "Medina & Ribat of Sousse": [35.8276, 10.6388],
  "Sousse Archaeological Museum": [35.8229, 10.6352],
  "Port El Kantaoui Harbour": [35.8931, 10.5942],
  "Port El Kantaoui Yacht Harbour": [35.8931, 10.5942],
  "Chott Mariem Olive Trails": [35.9325, 10.5586],
  "Hergla Cliffside Village": [36.0303, 10.5089],
};

const MONASTIR_LOGISTICS_ROWS = [
  {
    destination: "Skanes Resort Strip & Airport",
    distance: "6–10 km",
    driveTime: "10–15 min",
    note: "Direct hotel lobby pickup for Monastir departures",
  },
  {
    destination: "Monastir Cap Marina & Ribat",
    distance: "City seafront",
    driveTime: "5 min",
    note: "Direct boarding quay for Kuriat Islands boats",
  },
  {
    destination: "Sousse UNESCO Medina",
    distance: "22 km north",
    driveTime: "~30 min",
    note: "Easy morning or half-day coastal link",
  },
  {
    destination: "El Jem Roman Amphitheatre",
    distance: "58 km south",
    driveTime: "~55 min",
    note: "Direct Sahel inland highway link",
  },
  {
    destination: "Kairouan Great Mosque",
    distance: "70 km west",
    driveTime: "~65 min",
    note: "Paired smoothly with El Jem in one day",
  },
  {
    destination: "Douz & Sahara Dunes (2-Day)",
    distance: "390 km south",
    driveTime: "~5h via El Jem & Matmata",
    note: "Shorter drive than from northern departure cities",
  },
];

export async function generateStaticParams() {
  return DEPARTURE_HUBS.map((hub) => ({ slug: hub.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const dossier = await getDestinationDossierBySlug(slug);

  if (!dossier) {
    return {
      title: "Destination Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `Tours from ${dossier.name} — ${dossier.region}`,
    description: dossier.description,
    robots: { index: false, follow: false },
    openGraph: {
      title: `Tours from ${dossier.name} | ${brandConfig.name}`,
      description: dossier.description,
      images: dossier.heroImagePath ? [dossier.heroImagePath] : undefined,
    },
  };
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [dossier, allDossiers, catalog, mediaManifest] = await Promise.all([
    getDestinationDossierBySlug(slug),
    getDestinationDossiers(),
    getServerCatalogService(),
    getMediaManifest(),
  ]);

  if (!dossier) {
    notFound();
  }

  const cityTours = catalog.getToursByDepartureCity(
    dossier.slug as DepartureHubSlug,
  );
  const recommendedTours = cityTours.filter((t) => t.featured).slice(0, 3);
  const galleryImages = dossier.galleryImageIds
    .map((id) => mediaManifest.find((m) => m.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const isMonastir = dossier.slug === "monastir";

  // Categories available from this departure city
  const availableCategories = EXPERIENCE_CATEGORIES.map((cat) => {
    const count = cityTours.filter(
      (tour) =>
        tour.category === cat.slug ||
        tour.secondaryCategories.includes(cat.slug),
    ).length;
    return { ...cat, count };
  }).filter((cat) => cat.count > 0);

  // Distinct route regions & notable activity locations reached from this city
  const routeRegions = Array.from(
    new Set(cityTours.map((tour) => tour.destinationRegion)),
  ).slice(0, 6);

  const pickupAreaNames = dossier.pickupZones.map((z) => z.name);

  const mapMarkers: DestinationMapMarker[] = [
    {
      id: `hub-${dossier.slug}`,
      label: `${dossier.name} Departure City`,
      subtitle: dossier.region,
      kind: "hub",
      coordinates: dossier.coordinates,
    },
    ...dossier.pickupZones
      .filter((z) => Array.isArray(z.coordinates))
      .map((zone) => ({
        id: `pickup-${zone.id}`,
        label: zone.name,
        subtitle: `${zone.zone} · Pickup ${zone.pickupWindow}`,
        kind: "pickup" as const,
        coordinates: zone.coordinates as [number, number],
      })),
    ...dossier.nearbyAttractions
      .filter((a) => Boolean(ATTRACTION_COORDINATES[a.name]))
      .map((attraction, idx) => ({
        id: `attr-${idx}`,
        label: attraction.name,
        subtitle: `${attraction.distanceLabel} — ${attraction.summary}`,
        kind: "attraction" as const,
        coordinates: ATTRACTION_COORDINATES[attraction.name],
      })),
  ];

  const introParagraphs = dossier.editorialIntro
    .split("\n\n")
    .map((p) => p.trim())
    .filter(Boolean);

  const otherCities = allDossiers.filter((d) => d.slug !== dossier.slug);

  return (
    <div className="bg-ivory">
      {/* Breadcrumb & Hero */}
      <section className="border-b border-sand bg-linen/50">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-slate"
          >
            <Link href="/" className="hover:text-terracotta">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/destinations" className="hover:text-terracotta">
              Departure Cities
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-charcoal">{dossier.name}</span>
          </nav>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:mt-6 lg:grid-cols-12 lg:items-center lg:gap-8">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={isMonastir ? "terracotta" : "mediterranean"}>
                  {dossier.region}
                </Badge>
                {isMonastir && (
                  <Badge tone="olive">Primary Departure City</Badge>
                )}
              </div>

              <h1 className="font-serif text-[clamp(1.85rem,7.2vw,3rem)] font-medium leading-[1.1] tracking-tight text-charcoal">
                Tours from {dossier.name}
              </h1>

              <p className="text-[15px] sm:text-base text-charcoal/85 leading-[1.68]">
                {dossier.description}
              </p>

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <SetActiveHubButton
                  citySlug={dossier.slug}
                  cityName={dossier.name}
                  variant="primary"
                  size="md"
                  className="w-full sm:w-auto"
                />
                <Link
                  href={`/build-your-trip?city=${dossier.slug}`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "md",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <Compass className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>Build Your Trip</span>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 border-t border-sand pt-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-slate">
                    Departing Tours
                  </p>
                  <p className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-charcoal">
                    {cityTours.length}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-slate">
                    Pickup Areas
                  </p>
                  <p className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-charcoal">
                    {dossier.pickupZones.length}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-slate">
                    Categories
                  </p>
                  <p className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-charcoal">
                    {availableCategories.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-sand bg-linen">
                {dossier.heroImagePath && (
                  <Image
                    src={dossier.heroImagePath}
                    alt={`${dossier.name} — ${dossier.region}`}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="object-cover"
                  />
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/65 via-charcoal/20 to-transparent p-4 sm:p-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ivory/90">
                    {dossier.name} · {dossier.region}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clear 4-Part Geographic & Logistics Distinction */}
      <section className="border-b border-sand bg-ivory py-8 sm:py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[4px] border border-sand bg-linen/55 p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta">
                <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Departure City</span>
              </div>
              <p className="font-serif text-lg font-medium text-charcoal">
                {dossier.name}
              </p>
              <p className="text-xs text-slate leading-relaxed">
                Only the {cityTours.length} excursions departing directly from{" "}
                {dossier.name} are shown on this page.
              </p>
            </div>

            <div className="rounded-[4px] border border-sand bg-linen/55 p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-mediterranean">
                <Building2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Hotel Pickup Areas</span>
              </div>
              <p className="font-serif text-lg font-medium text-charcoal">
                {dossier.pickupZones.length} local pickup corridors
              </p>
              <p className="text-xs text-slate leading-relaxed">
                {pickupAreaNames.join(" · ")}.
              </p>
            </div>

            <div className="rounded-[4px] border border-sand bg-linen/55 p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-olive">
                <Navigation className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Activity Locations</span>
              </div>
              <p className="font-serif text-lg font-medium text-charcoal">
                Local &amp; regional sites
              </p>
              <p className="text-xs text-slate leading-relaxed">
                Activities take place at local marinas, rural trails, inland
                heritage monuments, or southern desert camps depending on the
                itinerary.
              </p>
            </div>

            <div className="rounded-[4px] border border-sand bg-linen/55 p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal">
                <Route className="h-3.5 w-3.5 shrink-0 text-terracotta" strokeWidth={1.75} />
                <span>Route Destinations &amp; Stops</span>
              </div>
              <p className="font-serif text-lg font-medium text-charcoal">
                {routeRegions.length} Tunisia regions reached
              </p>
              <p className="text-xs text-slate leading-relaxed">
                {routeRegions.slice(0, 4).join(", ")}
                {routeRegions.length > 4 ? " & more." : "."}
              </p>
            </div>
          </div>

          {/* Available Excursion Categories from This City */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-sand bg-linen/35 px-4 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate mr-1">
                Available categories from {dossier.name}:
              </span>
              {availableCategories.map((cat) => (
                <a
                  key={cat.slug}
                  href="#excursions"
                  className="inline-flex items-center gap-1.5 rounded-[3px] border border-sand bg-ivory px-2.5 py-1 text-xs font-medium text-charcoal transition-colors hover:border-terracotta hover:text-terracotta"
                >
                  <span>{cat.name}</span>
                  <span className="font-mono text-[10px] text-slate">
                    ({cat.count})
                  </span>
                </a>
              ))}
            </div>
            <a
              href="#excursions"
              className="text-xs font-semibold text-mediterranean hover:text-terracotta"
            >
              Browse seasonal tours ↓
            </a>
          </div>
        </div>
      </section>

      {/* Interactive Excursions Explorer from This City (with Seasonal Browsing) */}
      <section
        id="excursions"
        className="border-b border-sand bg-linen/45 py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                Tours from {dossier.name}
              </p>
              <h2 className="mt-1 font-serif text-3xl font-medium text-charcoal">
                Excursions Departing from {dossier.name}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate leading-relaxed">
                Every excursion listed below departs from{" "}
                <strong className="text-charcoal">{dossier.name}</strong>. Use
                the season pills, category filter, or date checker to explore
                what operates during your stay.
              </p>
            </div>
            <Link
              href={`/build-your-trip?city=${dossier.slug}`}
              className={buttonVariants({
                variant: "mediterranean",
                size: "sm",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              Combine Multiple Tours →
            </Link>
          </div>

          <DestinationToursExplorer
            citySlug={dossier.slug}
            cityName={dossier.name}
            tours={cityTours}
          />
        </div>
      </section>

      {/* Destination Guide & Visual Gallery */}
      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                Destination Guide
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                Why Depart from {dossier.name}
              </h2>
              <div className="max-w-[65ch] space-y-4 text-[15px] sm:text-base text-charcoal/85 leading-[1.72]">
                {introParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[4px] border border-sand bg-linen/70 p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-olive"
                    strokeWidth={1.75}
                  />
                  <h3 className="font-serif text-xl font-medium text-charcoal">
                    Hotel Pickup Area Summary
                  </h3>
                </div>
                <p className="text-sm sm:text-[15px] text-charcoal/85 leading-relaxed">
                  {dossier.pickupNotes}
                </p>
                {isMonastir && (
                  <div className="rounded-[3px] border border-sand bg-ivory p-3.5 text-xs sm:text-[13px] text-slate leading-relaxed">
                    <strong className="text-charcoal">
                      Monastir Coastal Reach:
                    </strong>{" "}
                    Direct Cap Marina quay boarding for Kuriat Islands boats
                    during the warm sailing season, plus central Sahel proximity
                    to El Jem (~55 min) and Kairouan (~65 min).
                  </div>
                )}
                <div className="border-t border-sand pt-2 flex flex-wrap gap-x-4 gap-y-1">
                  <a
                    href="#pickup-zones"
                    className="inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
                  >
                    Inspect Pickup Areas ↓
                  </a>
                  <a
                    href="#city-map"
                    className="inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
                  >
                    View Interactive Map ↓
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Gallery Strip */}
          {galleryImages.length > 1 && (
            <div className="mt-10">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif text-xl font-medium text-charcoal">
                  {isMonastir
                    ? "Monastir in Photographs — Ribat, Marina & Medina"
                    : `${dossier.name} & Regional Highlights`}
                </h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                  {galleryImages.length} photographs
                </span>
              </div>
              <div
                className={
                  isMonastir
                    ? "flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-4"
                    : "flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-3 lg:grid-cols-5"
                }
              >
                {galleryImages.map((img) => (
                  <figure
                    key={img.id}
                    className="w-[78vw] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-[4px] border border-sand bg-linen sm:w-auto sm:max-w-none"
                  >
                    <div className="relative aspect-[4/3] w-full">
                      <Image
                        src={img.path}
                        alt={img.alt}
                        fill
                        sizes="(max-width: 640px) 78vw, 25vw"
                        className="object-cover"
                      />
                    </div>
                    <figcaption className="p-2.5 text-xs text-slate leading-snug">
                      {img.caption}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}

          {/* Monastir-exclusive Sahel Logistics & Reach Matrix */}
          {isMonastir && (
            <div className="mt-10 sm:mt-12 rounded-[4px] border border-sand bg-linen/60 p-4 sm:p-8">
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                  Monastir Travel Reach
                </p>
                <h3 className="mt-1 font-serif text-2xl font-medium text-charcoal">
                  Road &amp; Maritime Reach from Monastir
                </h3>
                <p className="mt-2 text-sm text-slate leading-relaxed">
                  Approximate travel times to key stops and regions illustrate
                  why Monastir anchors {brandConfig.name}&apos;s widest
                  departure schedule.
                </p>
              </div>

              {/* Mobile stacked cards (<md) */}
              <div className="mt-5 space-y-3 md:hidden">
                {MONASTIR_LOGISTICS_ROWS.map((row) => (
                  <div
                    key={row.destination}
                    className="rounded-[3px] border border-sand bg-ivory p-3.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium text-sm text-charcoal">
                        {row.destination}
                      </p>
                      <span className="font-mono text-xs font-semibold text-mediterranean">
                        {row.driveTime}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate">
                      {row.distance}
                    </p>
                    <p className="mt-1.5 text-xs text-charcoal/80 leading-relaxed">
                      {row.note}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop / tablet table (md+) */}
              <div className="mt-6 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-sand font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                      <th className="py-2.5 pr-4">Route Destination / Stop</th>
                      <th className="py-2.5 pr-4">Distance</th>
                      <th className="py-2.5 pr-4">Typical Transit</th>
                      <th className="py-2.5">Route Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/70">
                    {MONASTIR_LOGISTICS_ROWS.map((row) => (
                      <tr key={row.destination}>
                        <td className="py-3 pr-4 font-medium text-charcoal">
                          {row.destination}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate">
                          {row.distance}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-mediterranean">
                          {row.driveTime}
                        </td>
                        <td className="py-3 text-xs text-slate">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Recommended Experiences */}
      {recommendedTours.length > 0 && (
        <section className="border-t border-sand py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
                  Featured Highlights
                </p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                  Popular Excursions from {dossier.name}
                </h2>
              </div>
              <Link
                href="/collections"
                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-mediterranean hover:text-terracotta"
              >
                Explore curated collections →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {recommendedTours.map((tour) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  preferredCitySlug={dossier.slug}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Nearby Attractions & Interactive Map */}
      <section
        id="city-map"
        className="border-t border-sand bg-linen/50 py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                  Around {dossier.name}
                </p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                  Route Destinations &amp; Nearby Stops
                </h2>
              </div>

              <div className="space-y-4">
                {dossier.nearbyAttractions.map((attr) => (
                  <div
                    key={attr.name}
                    className="rounded-[4px] border border-sand bg-ivory p-4"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-serif text-lg font-medium text-charcoal">
                        {attr.name}
                      </h3>
                      <span className="font-mono text-[11px] text-mediterranean">
                        {attr.distanceLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate leading-relaxed">
                      {attr.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
                  Interactive Map
                </p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                  {dossier.name} Pickup Areas &amp; Landmarks
                </h2>
              </div>
              <DestinationMap
                center={dossier.coordinates}
                zoom={11}
                markers={mapMarkers}
                heightClassName="h-[300px] sm:h-[440px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Hotel Pickup Area Guide */}
      <section id="pickup-zones" className="border-t border-sand py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
              Hotel Pickup Information
            </p>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
              {dossier.name} Hotel Pickup Areas
            </h2>
            <p className="mt-2 text-sm text-slate leading-relaxed">
              {dossier.pickupNotes}
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {dossier.pickupZones.map((zone) => (
              <div
                key={zone.id}
                className="flex flex-col justify-between rounded-[4px] border border-sand bg-linen/60 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-mediterranean">
                      <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {zone.zone}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-medium text-charcoal">
                    {zone.name}
                  </h3>
                  {zone.notes && (
                    <p className="mt-2 text-sm text-slate leading-relaxed">
                      {zone.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sand pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-charcoal">
                    <Clock
                      className="h-3.5 w-3.5 shrink-0 text-terracotta"
                      strokeWidth={1.75}
                    />
                    {zone.pickupWindow}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Destination FAQs & Other Departure Cities */}
      <section className="border-t border-sand bg-linen/45 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                Traveller Questions
              </p>
              <h2 className="mt-1 mb-6 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                {dossier.name} Departure FAQs
              </h2>

              <Accordion
                items={dossier.faqs.map((faq, index) => ({
                  id: `${dossier.slug}-faq-${index}`,
                  meta: `0${index + 1}`,
                  title: faq.question,
                  content: <p>{faq.answer}</p>,
                }))}
                defaultOpenIds={[`${dossier.slug}-faq-0`]}
              />
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[4px] border border-sand bg-ivory p-6">
                <h3 className="font-serif text-xl font-medium text-charcoal">
                  Switch to Another Departure City
                </h3>
                <p className="mt-1.5 text-sm text-slate">
                  Staying elsewhere on the coast? Browse tours and hotel pickup
                  areas from our other five Tunisian departure cities.
                </p>
                <ul className="mt-4 divide-y divide-sand border-y border-sand">
                  {otherCities.map((city) => (
                    <li key={city.slug}>
                      <Link
                        href={`/destinations/${city.slug}`}
                        className="flex min-h-[48px] items-center justify-between py-3 text-sm transition-colors hover:text-terracotta"
                      >
                        <span>
                          <span className="font-medium text-charcoal">
                            {city.name}
                          </span>
                          <span className="block text-xs text-slate">
                            {city.region}
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 text-slate" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

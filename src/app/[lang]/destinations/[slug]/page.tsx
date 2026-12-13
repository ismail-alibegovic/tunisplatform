import type { Metadata } from "next";
import Image from "next/image";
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
import { EditorialReveal } from "@/components/motion";
import { TourCard } from "@/components/tours/TourCard";
import { Accordion } from "@/components/ui/Accordion";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import {
  DEPARTURE_HUBS,
  getLocalizedExperienceCategories,
} from "@/config/navigation";
import { getDestinationDossierBySlug, getMediaManifest } from "@/lib/data";
import { getMessages } from "@/lib/i18n";
import { pluralizePl } from "@/lib/i18n/formatting";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
  getLocalizedDestinationBySlug,
  getLocalizedDestinations,
  getLocalizedMediaMap,
} from "@/lib/localizeData";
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

const MONASTIR_LOGISTICS_ROWS_BY_LOCALE: Record<
  ActiveLocale,
  {
    destination: string;
    distance: string;
    driveTime: string;
    note: string;
  }[]
> = {
  en: [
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
  ],
  pl: [
    {
      destination: "Pas kurortowy Skanes i lotnisko",
      distance: "6–10 km",
      driveTime: "10–15 min",
      note: "Bezpośredni odbiór spod recepcji hoteli przy wyjazdach z Monastiru",
    },
    {
      destination: "Monastir Cap Marina i Ribat",
      distance: "Nadmorskie centrum",
      driveTime: "5 min",
      note: "Bezpośrednie nabrzeże zaokrętowania rejsów na Wyspy Kuriat",
    },
    {
      destination: "Medina UNESCO w Susie (Sousse)",
      distance: "22 km na północ",
      driveTime: "~30 min",
      note: "Wygodne poranne lub półdniowe połączenie wybrzeżem",
    },
    {
      destination: "Rzymski amfiteatr w El Jem",
      distance: "58 km na południe",
      driveTime: "~55 min",
      note: "Bezpośredni dojazd drogą przez środkowy Sahel",
    },
    {
      destination: "Wielki Meczet w Kairuanie",
      distance: "70 km na zachód",
      driveTime: "~65 min",
      note: "Sprawnie łączony w jednej trasie z El Jem",
    },
    {
      destination: "Douz i wydmy Sahary (2 dni)",
      distance: "390 km na południe",
      driveTime: "~5 godz. przez El Jem i Matmatę",
      note: "Krótszy czas przejazdu niż z miast północnych",
    },
  ],
};

export async function generateStaticParams() {
  return DEPARTURE_HUBS.map((hub) => ({ slug: hub.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const dossier = await getLocalizedDestinationBySlug(slug, locale);

  if (!dossier) {
    return {
      title:
        locale === "pl" ? "Nie znaleziono miasta" : "Destination Not Found",
      robots: { index: false, follow: false },
    };
  }

  const title =
    locale === "pl"
      ? `Wycieczki z miasta ${dossier.name} — ${dossier.region}`
      : `Tours from ${dossier.name} — ${dossier.region}`;

  return {
    title,
    description: dossier.description,
    robots: { index: false, follow: false },
    openGraph: {
      title: `${title} | ${brandConfig.name}`,
      description: dossier.description,
      images: dossier.heroImagePath ? [dossier.heroImagePath] : undefined,
    },
  };
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";
  const messages = getMessages(locale);

  const [
    dossier,
    baseDossier,
    allDossiers,
    catalog,
    collections,
    mediaManifest,
    localizedMedia,
  ] = await Promise.all([
    getLocalizedDestinationBySlug(slug, locale),
    getDestinationDossierBySlug(slug),
    getLocalizedDestinations(locale),
    getLocalizedCatalogService(locale),
    getLocalizedCollections(locale),
    getMediaManifest(),
    getLocalizedMediaMap(locale),
  ]);

  if (!dossier) {
    notFound();
  }

  const cityTours = catalog.getToursByDepartureCity(
    dossier.slug as DepartureHubSlug,
  );
  const recommendedTours = cityTours.filter((t) => t.featured).slice(0, 3);
  const cityTourSlugs = new Set(cityTours.map((t) => t.slug));

  // Grounded related collections: matching recommendedHub or containing tours from this city
  const relatedCollections = collections
    .filter(
      (c) =>
        c.recommendedHub === dossier.slug ||
        c.items.some((item) => cityTourSlugs.has(item.tourSlug)),
    )
    .sort((a, b) => {
      const aHub = a.recommendedHub === dossier.slug ? 0 : 1;
      const bHub = b.recommendedHub === dossier.slug ? 0 : 1;
      return aHub - bHub;
    })
    .slice(0, 3);

  const galleryImages = dossier.galleryImageIds
    .map((id) => {
      const base = mediaManifest.find((m) => m.id === id);
      if (!base) return null;
      const overlay = localizedMedia[id];
      return {
        ...base,
        alt: overlay?.alt || base.alt,
        caption: overlay?.caption || base.caption,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const isMonastir = dossier.slug === "monastir";

  const availableCategories = getLocalizedExperienceCategories(locale)
    .map((cat) => {
      const count = cityTours.filter(
        (tour) =>
          tour.category === cat.slug ||
          tour.secondaryCategories.includes(cat.slug),
      ).length;
      return { ...cat, count };
    })
    .filter((cat) => cat.count > 0);

  const routeRegions = Array.from(
    new Set(cityTours.map((tour) => tour.destinationRegion)),
  ).slice(0, 6);

  const pickupAreaNames = dossier.pickupZones.map((z) => z.name);

  const mapMarkers: DestinationMapMarker[] = [
    {
      id: `hub-${dossier.slug}`,
      label: isPl ? `${dossier.name} — baza wyjazdu` : `${dossier.name} Departure City`,
      subtitle: dossier.region,
      kind: "hub",
      coordinates: dossier.coordinates,
    },
    ...dossier.pickupZones
      .filter((z) => Array.isArray(z.coordinates))
      .map((zone) => ({
        id: `pickup-${zone.id}`,
        label: zone.name,
        subtitle: isPl
          ? `${zone.zone} · Odbiór ${zone.pickupWindow}`
          : `${zone.zone} · Pickup ${zone.pickupWindow}`,
        kind: "pickup" as const,
        coordinates: zone.coordinates as [number, number],
      })),
    ...dossier.nearbyAttractions
      .map((attraction, idx) => {
        const baseName = baseDossier?.nearbyAttractions[idx]?.name;
        const coords =
          ATTRACTION_COORDINATES[attraction.name] ??
          (baseName ? ATTRACTION_COORDINATES[baseName] : undefined);
        if (!coords) return null;
        return {
          id: `attr-${idx}`,
          label: attraction.name,
          subtitle: `${attraction.distanceLabel} — ${attraction.summary}`,
          kind: "attraction" as const,
          coordinates: coords,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item)),
  ];

  const introParagraphs = dossier.editorialIntro
    .split("\n\n")
    .map((p) => p.trim())
    .filter(Boolean);

  const otherCities = allDossiers.filter((d) => d.slug !== dossier.slug);
  const monastirRows = MONASTIR_LOGISTICS_ROWS_BY_LOCALE[locale];

  return (
    <div className="bg-ivory text-ink">
      {/* 1. Deep Petrol Editorial Hero */}
      <section className="border-b border-aqua/20 bg-petrol text-ivory surface-paper-grain">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <nav
            aria-label={isPl ? "Nawigacja okruszkowa" : "Breadcrumb"}
            className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ivory/70"
          >
            <LocaleLink href="/" className="hover:text-aqua">
              {isPl ? "Strona główna" : "Home"}
            </LocaleLink>
            <span aria-hidden="true">/</span>
            <LocaleLink href="/destinations" className="hover:text-aqua">
              {messages.nav.departureCities}
            </LocaleLink>
            <span aria-hidden="true">/</span>
            <span className="text-ivory">{dossier.name}</span>
          </nav>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-5 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={isMonastir ? "terracotta" : "aqua"}
                  className={
                    isMonastir
                      ? "bg-terracotta text-ivory border-none"
                      : "bg-aqua/15 text-aqua border-aqua/35"
                  }
                >
                  {dossier.region}
                </Badge>
                {isMonastir && (
                  <Badge
                    tone="aqua"
                    className="bg-petrol-deep text-aqua border-aqua/30"
                  >
                    {messages.destinations.primaryHubBadge}
                  </Badge>
                )}
              </div>

              <h1 className="type-display-hero text-ivory">
                {isPl ? (
                  <>
                    Wycieczki z miasta{" "}
                    <em className="italic text-aqua">{dossier.name}</em>
                  </>
                ) : (
                  <>
                    Tours from{" "}
                    <em className="italic text-aqua">{dossier.name}</em>
                  </>
                )}
              </h1>

              <p className="text-[15px] sm:text-base text-ivory/82 leading-[1.68]">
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
                <LocaleLink
                  href={`/build-your-trip?city=${dossier.slug}`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "md",
                    className:
                      "min-h-[44px] w-full sm:w-auto border-aqua/40 text-ivory hover:bg-petrol-deep hover:border-aqua hover:text-ivory",
                  })}
                >
                  <Compass className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{messages.nav.buildTrip}</span>
                </LocaleLink>
              </div>

              <dl className="grid grid-cols-3 gap-3 border-t border-aqua/20 pt-5">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-aqua/85">
                    {isPl ? "Wyjazdy" : "Departing Tours"}
                  </dt>
                  <dd className="mt-1 font-serif text-2xl sm:text-3xl font-normal text-ivory">
                    {cityTours.length}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-aqua/85">
                    {isPl ? "Strefy odbioru" : "Pickup Areas"}
                  </dt>
                  <dd className="mt-1 font-serif text-2xl sm:text-3xl font-normal text-ivory">
                    {dossier.pickupZones.length}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-aqua/85">
                    {isPl ? "Kategorie" : "Categories"}
                  </dt>
                  <dd className="mt-1 font-serif text-2xl sm:text-3xl font-normal text-ivory">
                    {availableCategories.length}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-petrol-deep">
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
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-petrol-deep/85 via-petrol-deep/20 to-transparent p-4 sm:p-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-aqua">
                    {dossier.coordinates[0].toFixed(2)}°N ·{" "}
                    {dossier.coordinates[1].toFixed(2)}°E · {dossier.name}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Architectural 4-Part Geographic & Logistics Index */}
      <section className="border-b border-sand bg-ivory py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-sand">
            <div className="pt-4 first:pt-0 lg:pt-0 lg:pr-6 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-terracotta">
                <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>{isPl ? "Miasto wyjazdu" : "Departure City"}</span>
              </div>
              <p className="font-serif text-xl font-normal text-ink">
                {dossier.name}
              </p>
              <p className="text-xs text-slate leading-relaxed">
                {isPl
                  ? `Na tej stronie wyświetlane są wyłącznie ${cityTours.length} wycieczki wyruszające bezpośrednio z: ${dossier.name}.`
                  : `Only the ${cityTours.length} excursions departing directly from ${dossier.name} are shown on this page.`}
              </p>
            </div>

            <div className="pt-4 sm:pt-0 lg:px-6 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-petrol">
                <Building2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>
                  {isPl ? "Strefy odbioru z hoteli" : "Hotel Pickup Areas"}
                </span>
              </div>
              <p className="font-serif text-xl font-normal text-ink">
                {isPl
                  ? `${dossier.pickupZones.length} ${pluralizePl(dossier.pickupZones.length, "lokalna strefa", "lokalne strefy", "lokalnych stref")} odbioru`
                  : `${dossier.pickupZones.length} local pickup corridors`}
              </p>
              <p className="text-xs text-slate leading-relaxed">
                {pickupAreaNames.join(" · ")}.
              </p>
            </div>

            <div className="pt-4 sm:pt-0 lg:px-6 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-olive">
                <Navigation className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>
                  {isPl ? "Miejsca realizacji" : "Activity Locations"}
                </span>
              </div>
              <p className="font-serif text-xl font-normal text-ink">
                {isPl
                  ? "Miejsca lokalne i regionalne"
                  : "Local & regional sites"}
              </p>
              <p className="text-xs text-slate leading-relaxed">
                {isPl
                  ? "W zależności od programu zajęcia odbywają się w marinach, na szlakach wiejskich, wśród zabytków w głębi kraju lub w obozach pustynnych."
                  : "Activities take place at local marinas, rural trails, inland heritage monuments, or southern desert camps depending on the itinerary."}
              </p>
            </div>

            <div className="pt-4 sm:pt-0 lg:pl-6 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink">
                <Route
                  className="h-3.5 w-3.5 shrink-0 text-terracotta"
                  strokeWidth={1.75}
                />
                <span>
                  {isPl
                    ? "Kierunki tras i przystanki"
                    : "Route Destinations & Stops"}
                </span>
              </div>
              <p className="font-serif text-xl font-normal text-ink">
                {isPl
                  ? `${routeRegions.length} ${pluralizePl(routeRegions.length, "region Tunezji", "regiony Tunezji", "regionów Tunezji")}`
                  : `${routeRegions.length} Tunisia regions reached`}
              </p>
              <p className="text-xs text-slate leading-relaxed">
                {routeRegions.slice(0, 4).join(", ")}
                {routeRegions.length > 4
                  ? isPl
                    ? " i inne."
                    : " & more."
                  : "."}
              </p>
            </div>
          </div>

          {/* Available Excursion Categories from This City */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-slate mr-1">
                {isPl
                  ? `Dostępne kategorie z miasta ${dossier.name}:`
                  : `Available categories from ${dossier.name}:`}
              </span>
              {availableCategories.map((cat) => (
                <a
                  key={cat.slug}
                  href="#excursions"
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-sand bg-linen/60 px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-terracotta hover:text-terracotta"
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
              className="text-xs font-semibold text-petrol hover:text-terracotta"
            >
              {isPl
                ? "Przeglądaj wycieczki sezonowe ↓"
                : "Browse seasonal tours ↓"}
            </a>
          </div>
        </div>
      </section>

      {/* 3. Interactive Excursions Explorer from This City */}
      <section
        id="excursions"
        className="border-b border-sand bg-linen/45 py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                {isPl
                  ? `Wyjazdy z: ${dossier.name}`
                  : `Tours from ${dossier.name}`}
              </p>
              <h2 className="mt-1.5 type-display-section text-ink">
                {messages.destinations.departuresFromTitle} {dossier.name}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate leading-relaxed">
                {isPl ? (
                  <>
                    Każda poniższa wycieczka wyrusza z miasta{" "}
                    <strong className="text-ink">{dossier.name}</strong>.
                    Użyj filtrów sezonu, czasu trwania, kategorii lub daty, aby
                    sprawdzić programy dostępne podczas Twojego pobytu.
                  </>
                ) : (
                  <>
                    Every excursion listed below departs from{" "}
                    <strong className="text-ink">{dossier.name}</strong>.
                    Use the season pills, duration chips, category filter, or
                    date checker to explore what operates during your stay.
                  </>
                )}
              </p>
            </div>
            <LocaleLink
              href={`/build-your-trip?city=${dossier.slug}`}
              className={buttonVariants({
                variant: "petrol",
                size: "sm",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              {isPl ? "Połącz kilka wycieczek →" : "Combine Multiple Tours →"}
            </LocaleLink>
          </div>

          <DestinationToursExplorer
            citySlug={dossier.slug}
            cityName={dossier.name}
            tours={cityTours}
          />
        </div>
      </section>

      {/* 4. Destination Guide & Visual Gallery */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7 space-y-4 sm:space-y-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                  {isPl ? "Przewodnik po mieście" : "Destination Guide"}
                </p>
                <h2 className="type-display-section text-ink">
                  {isPl
                    ? `Dlaczego warto wyruszyć z: ${dossier.name}`
                    : `Why Depart from ${dossier.name}`}
                </h2>
                <div className="max-w-[65ch] space-y-4 text-[15px] sm:text-base text-ink/85 leading-[1.72]">
                  {introParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-[2px] border border-sand bg-linen/70 p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="h-4 w-4 shrink-0 text-olive"
                      strokeWidth={1.75}
                    />
                    <h3 className="font-serif text-xl font-normal text-ink">
                      {isPl
                        ? "Podsumowanie stref odbioru"
                        : "Hotel Pickup Area Summary"}
                    </h3>
                  </div>
                  <p className="text-sm sm:text-[15px] text-ink/85 leading-relaxed">
                    {dossier.pickupNotes}
                  </p>
                  {isMonastir && (
                    <div className="rounded-[2px] bg-petrol p-4 text-xs sm:text-[13px] text-ivory/90 leading-relaxed">
                      <strong className="text-aqua">
                        {isPl ? "Zasięg z Monastiru:" : "Monastir Coastal Reach:"}
                      </strong>{" "}
                      {isPl
                        ? "Bezpośrednie zaokrętowanie w porcie Cap Marina na rejsy na Wyspy Kuriat w sezonie letnim oraz dogodny dojazd do El Jem (~55 min) i Kairuanu (~65 min)."
                        : "Direct Cap Marina quay boarding for Kuriat Islands boats during the warm sailing season, plus central Sahel proximity to El Jem (~55 min) and Kairouan (~65 min)."}
                    </div>
                  )}
                  <div className="border-t border-sand pt-2 flex flex-wrap gap-x-5 gap-y-1">
                    <a
                      href="#pickup-zones"
                      className="inline-flex min-h-[44px] items-center font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-petrol hover:text-terracotta"
                    >
                      {isPl ? "Sprawdź strefy odbioru ↓" : "Inspect Pickup Areas ↓"}
                    </a>
                    <a
                      href="#city-map"
                      className="inline-flex min-h-[44px] items-center font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-petrol hover:text-terracotta"
                    >
                      {isPl ? "Zobacz mapę interaktywną ↓" : "View Interactive Map ↓"}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </EditorialReveal>

          {/* Gallery Strip */}
          {galleryImages.length > 1 && (
            <div className="mt-12">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif text-2xl font-normal text-ink">
                  {isMonastir
                    ? isPl
                      ? "Monastir w obiektywie — Ribat, Marina i Medina"
                      : "Monastir in Photographs — Ribat, Marina & Medina"
                    : isPl
                      ? `${dossier.name} i atrakcje regionu`
                      : `${dossier.name} & Regional Highlights`}
                </h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate">
                  {isPl
                    ? `${galleryImages.length} ${pluralizePl(galleryImages.length, "zdjęcie", "zdjęcia", "zdjęć")}`
                    : `${galleryImages.length} photographs`}
                </span>
              </div>
              <div
                className={
                  isMonastir
                    ? "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-4"
                    : "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-3 lg:grid-cols-5"
                }
              >
                {galleryImages.map((img) => (
                  <figure
                    key={img.id}
                    className="w-[78vw] max-w-[300px] shrink-0 snap-start overflow-hidden sm:w-auto sm:max-w-none"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-linen">
                      <Image
                        src={img.path}
                        alt={img.alt}
                        fill
                        sizes="(max-width: 640px) 78vw, 25vw"
                        className="object-cover"
                      />
                    </div>
                    <figcaption className="pt-2 text-xs text-slate leading-snug">
                      {img.caption}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}

          {/* Monastir-exclusive Sahel Logistics & Reach Matrix */}
          {isMonastir && (
            <div className="mt-12 sm:mt-14 border-y border-sand bg-linen/50 px-4 py-8 sm:px-8">
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                  {isPl ? "Zasięg podróży z Monastiru" : "Monastir Travel Reach"}
                </p>
                <h3 className="mt-1.5 font-serif text-2xl sm:text-3xl font-normal text-ink">
                  {isPl
                    ? "Połączenia drogowe i morskie z Monastiru"
                    : "Road & Maritime Reach from Monastir"}
                </h3>
                <p className="mt-2 text-sm text-slate leading-relaxed">
                  {isPl
                    ? `Orientacyjne czasy przejazdu do kluczowych miejsc w kraju pokazują, dlaczego Monastir jest główną bazą wyjazdową ${brandConfig.name}.`
                    : `Approximate travel times to key stops and regions illustrate why Monastir anchors ${brandConfig.name}'s widest departure schedule.`}
                </p>
              </div>

              {/* Mobile stacked cards (<md) */}
              <div className="mt-5 space-y-3 md:hidden">
                {monastirRows.map((row) => (
                  <div
                    key={row.destination}
                    className="rounded-[2px] border border-sand bg-ivory p-3.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium text-sm text-ink">
                        {row.destination}
                      </p>
                      <span className="font-mono text-xs font-semibold text-petrol">
                        {row.driveTime}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate">
                      {row.distance}
                    </p>
                    <p className="mt-1.5 text-xs text-ink/80 leading-relaxed">
                      {row.note}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop / tablet table (md+) */}
              <div className="mt-6 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-sand font-mono text-[10px] uppercase tracking-[0.1em] text-slate">
                      <th className="py-2.5 pr-4">
                        {isPl ? "Kierunek / przystanek" : "Route Destination / Stop"}
                      </th>
                      <th className="py-2.5 pr-4">
                        {isPl ? "Odległość" : "Distance"}
                      </th>
                      <th className="py-2.5 pr-4">
                        {isPl ? "Typowy czas jazdy" : "Typical Transit"}
                      </th>
                      <th className="py-2.5">
                        {isPl ? "Uwagi o trasie" : "Route Note"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/70">
                    {monastirRows.map((row) => (
                      <tr key={row.destination}>
                        <td className="py-3 pr-4 font-medium text-ink">
                          {row.destination}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate">
                          {row.distance}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-petrol">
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

      {/* 5. Recommended Experiences */}
      {recommendedTours.length > 0 && (
        <section className="border-t border-sand py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-petrol">
                  {isPl ? "Polecane trasy" : "Featured Highlights"}
                </p>
                <h2 className="mt-1.5 type-display-section text-ink">
                  {isPl
                    ? `Popularne wycieczki z: ${dossier.name}`
                    : `Popular Excursions from ${dossier.name}`}
                </h2>
              </div>
              <LocaleLink
                href="/collections"
                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-petrol hover:text-terracotta"
              >
                {isPl
                  ? "Odkryj wyselekcjonowane kolekcje →"
                  : "Explore curated collections →"}
              </LocaleLink>
            </div>

            <div className="grid grid-cols-1 gap-x-7 gap-y-10 md:grid-cols-3">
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

      {/* 6. Nearby Attractions & Interactive Map */}
      <section
        id="city-map"
        className="border-t border-sand bg-linen/50 py-12 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                  {isPl ? `Okolice: ${dossier.name}` : `Around ${dossier.name}`}
                </p>
                <h2 className="mt-1.5 type-display-section text-ink">
                  {messages.destinations.nearbyAttractionsTitle}
                </h2>
              </div>

              <div className="divide-y divide-sand border-y border-sand">
                {dossier.nearbyAttractions.map((attr) => (
                  <div key={attr.name} className="py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-serif text-lg font-normal text-ink">
                        {attr.name}
                      </h3>
                      <span className="font-mono text-[11px] text-petrol">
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
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-petrol">
                  {isPl ? "Interaktywna mapa" : "Interactive Map"}
                </p>
                <h2 className="mt-1.5 type-display-section text-ink">
                  {isPl
                    ? `${dossier.name} — strefy odbioru i atrakcje`
                    : `${dossier.name} Pickup Areas & Landmarks`}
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

      {/* 7. Hotel Pickup Area Guide */}
      <section id="pickup-zones" className="border-t border-sand py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
              {isPl ? "Informacje o odbiorze" : "Hotel Pickup Information"}
            </p>
            <h2 className="mt-1.5 type-display-section text-ink">
              {messages.destinations.pickupZonesTitle} — {dossier.name}
            </h2>
            <p className="mt-2 text-sm text-slate leading-relaxed">
              {dossier.pickupNotes}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {dossier.pickupZones.map((zone) => (
              <div
                key={zone.id}
                className="flex flex-col justify-between border-t-2 border-petrol bg-linen/50 p-5"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-petrol">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {zone.zone}
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-normal text-ink">
                    {zone.name}
                  </h3>
                  {zone.notes && (
                    <p className="mt-2 text-sm text-slate leading-relaxed">
                      {zone.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sand pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-ink">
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

      {/* 8. Related Collections */}
      {relatedCollections.length > 0 && (
        <section className="border-t border-sand bg-petrol text-ivory py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-aqua">
                  {messages.nav.collections}
                </p>
                <h2 className="mt-1.5 type-display-section text-ivory">
                  {isPl
                    ? `Kolekcje dopasowane do wyjazdów z: ${dossier.name}`
                    : `Curated Collections for ${dossier.name} Stays`}
                </h2>
              </div>
              <LocaleLink
                href="/collections"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-aqua hover:text-ivory"
              >
                <span>{messages.collections.backToCollections}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </LocaleLink>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedCollections.map((col) => (
                <LocaleLink
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className="group flex flex-col justify-between rounded-[2px] border border-aqua/25 bg-petrol-deep/60 p-6 transition-colors hover:border-aqua"
                >
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-aqua">
                      {col.durationBadge}
                    </span>
                    <h3 className="mt-2 font-serif text-2xl font-normal text-ivory group-hover:text-aqua transition-colors">
                      {col.title}
                    </h3>
                    <p className="mt-2 text-sm text-ivory/78 line-clamp-2 leading-relaxed">
                      {col.subtitle}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-terracotta">
                    {messages.collections.viewCollectionCta}
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                </LocaleLink>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Destination FAQs & Other Departure Cities */}
      <section className="border-t border-sand bg-linen/45 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                {isPl ? "Pytania podróżnych" : "Traveller Questions"}
              </p>
              <h2 className="mt-1.5 mb-6 type-display-section text-ink">
                {messages.destinations.faqTitle} ({dossier.name})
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
              <div className="rounded-[2px] border border-sand bg-ivory p-6">
                <h3 className="font-serif text-2xl font-normal text-ink">
                  {isPl
                    ? "Przełącz na inne miasto wyjazdu"
                    : "Switch to Another Departure City"}
                </h3>
                <p className="mt-1.5 text-sm text-slate leading-relaxed">
                  {isPl
                    ? "Zatrzymujesz się w innej części wybrzeża? Zobacz wycieczki i strefy odbioru z pozostałych pięciu miast w Tunezji."
                    : "Staying elsewhere on the coast? Browse tours and hotel pickup areas from our other five Tunisian departure cities."}
                </p>
                <ul className="mt-5 divide-y divide-sand border-y border-sand">
                  {otherCities.map((city) => (
                    <li key={city.slug}>
                      <LocaleLink
                        href={`/destinations/${city.slug}`}
                        className="flex min-h-[48px] items-center justify-between py-3 text-sm transition-colors hover:text-terracotta"
                      >
                        <span>
                          <span className="font-medium text-ink">
                            {city.name}
                          </span>
                          <span className="block text-xs text-slate">
                            {city.region}
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 text-slate" />
                      </LocaleLink>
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

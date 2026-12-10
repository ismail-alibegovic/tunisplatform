import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Clock,
  Compass,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  SunMedium,
  Users,
} from "lucide-react";
import { DepartureHubsExplorer } from "@/components/home/DepartureHubsExplorer";
import { HeroSearchWidget } from "@/components/home/HeroSearchWidget";
import { HomeDiscoveryMap } from "@/components/home/HomeDiscoveryMap";
import { HomePopularExcursions } from "@/components/home/HomePopularExcursions";
import { TourCard } from "@/components/tours/TourCard";
import { Accordion } from "@/components/ui/Accordion";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import { EXPERIENCE_CATEGORIES, getCategoryMeta } from "@/config/navigation";
import { formatPrice } from "@/lib/currency";
import { getExtendedCollections, getMediaManifest } from "@/lib/data";
import { getStartingPriceForTour } from "@/lib/pricing";
import { getServerCatalogService } from "@/lib/services/catalogServer";
import type { Tour } from "@/types/domain";

const HOME_FAQ_ITEMS = [
  {
    id: "faq-hubs",
    title: "Which Tunisia departure cities are supported?",
    meta: "Departures",
    content:
      "All excursions operate exclusively from six coastal and capital hubs: Monastir (our primary Sahel base), Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui. Hotel, marina, or medina-gate pickup zones are included in each hub's schedule.",
  },
  {
    id: "faq-sahara",
    title: "Why are all Sahara tours two days or shorter?",
    meta: "Sahara <= 2 Days",
    content:
      "Tunaya focuses on realistic day trips and 2-day / 1-night Sahara crossings designed around a coastal stay—so you experience Matmata troglodyte homes, Douz dunes, Chott El Jerid, or Ksar Ghilane without committing to week-long overland circuits.",
  },
  {
    id: "faq-pricing",
    title: "How do per-person, per-vehicle, and on-request prices work?",
    meta: "Pricing",
    content:
      "Shared group tours are priced per adult and child, while private yachts and dedicated cars use flat per-group or per-vehicle pricing that does not multiply by passenger count. Bespoke starlight desert camps show Price on request and route directly for operator confirmation.",
  },
  {
    id: "faq-demo",
    title: "Is checkout on this platform a live payment or a demonstration?",
    meta: "Preview",
    content:
      "This platform preview demonstrates the complete selection, availability validation, and simulated checkout flow. No real card numbers are collected or charged, and generated booking references (TNY-2026-...) can be inspected in Manage Booking.",
  },
];

const BOOKING_STEPS = [
  {
    step: "01",
    title: "Choose your departure hub",
    body: "Set Monastir, Sousse, Mahdia, Hammamet, Tunis, or Port El Kantaoui once and prices, pickup zones, and departure clocks adapt automatically.",
  },
  {
    step: "02",
    title: "Check dates & format",
    body: "Validate weekday schedules and seasonal windows in real time, then compare shared small-group departures against private flat-rate vehicles or yachts.",
  },
  {
    step: "03",
    title: "Inspect every checkpoint",
    body: "Review Day 1 and Day 2 stops on the synchronized map and timeline—with illustrative times, coordinates, included tickets, and optional extras.",
  },
  {
    step: "04",
    title: "Complete demo reservation",
    body: "Choose full, 30% deposit, or pay-later simulation in checkout, receive an instant demo voucher reference, or combine multiple tours in Build Your Trip.",
  },
];

const WHY_PILLARS = [
  {
    icon: MapPin,
    title: "Six anchored hubs, zero guesswork",
    body: "Every itinerary explicitly lists pickup zones, departure windows, and hub-specific pricing from Monastir through Tunis.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent pricing & inclusions",
    body: "Flat-rate private charters never multiply per guest, and on-request custom expeditions never masquerade as €0 bookings.",
  },
  {
    icon: Compass,
    title: "Route clarity before you book",
    body: "Every excursion maps verified Tunisia GPS coordinates across Day 1 and Day 2 checkpoints so travel pacing is clear upfront.",
  },
  {
    icon: CalendarCheck,
    title: "Honest schedule conflict checks",
    body: "Pair day trips with a 2-day Sahara crossing in Build Your Trip with automatic detection of date overlaps and hub mismatches.",
  },
];

function getCoverImage(tour: Tour) {
  return tour.images.find((img) => img.isPrimary) ?? tour.images[0];
}

export default async function HomePage() {
  const [catalog, extendedCollections, mediaManifest] = await Promise.all([
    getServerCatalogService(),
    getExtendedCollections(),
    getMediaManifest(),
  ]);

  const allTours = catalog.getAllTours();
  const cities = catalog.getAllDepartureCities();
  const featuredTours = catalog.getFeaturedTours(6);

  const leadFeatured = featuredTours[0] ?? allTours[0];
  const secondaryFeatured = featuredTours.slice(1, 3);
  const gridFeatured = featuredTours.slice(3, 6);

  const saharaTours = allTours
    .filter((t) => t.category === "sahara-desert" && t.durationDays <= 2)
    .slice(0, 4);

  const shortTours = allTours
    .filter((t) => t.durationDays === 1 && t.durationHours <= 3)
    .slice(0, 3);
  const halfDayTours = allTours
    .filter(
      (t) =>
        t.durationDays === 1 && t.durationHours > 3 && t.durationHours <= 5.5,
    )
    .slice(0, 3);
  const fullDayTours = allTours
    .filter((t) => t.durationDays === 1 && t.durationHours > 5.5)
    .slice(0, 3);

  const featuredCollections = extendedCollections
    .filter((c) => c.featured)
    .slice(0, 4);
  const mediaMap = new Map(mediaManifest.map((m) => [m.id, m]));

  const tourCountsByCity: Record<string, number> = {};
  for (const city of cities) {
    tourCountsByCity[city.slug] = allTours.filter((t) =>
      t.departureCitySlugs.includes(city.slug),
    ).length;
  }

  const leadCover = leadFeatured ? getCoverImage(leadFeatured) : undefined;
  const leadStartPrice = leadFeatured
    ? getStartingPriceForTour(leadFeatured, "monastir")
    : null;

  return (
    <div className="bg-ivory text-charcoal">
      {/* 1. CINEMATIC EDITORIAL HERO */}
      <section className="relative overflow-hidden border-b border-sand bg-charcoal text-ivory">
        <div className="absolute inset-0">
          <Image
            src="/images/hero/hero-monastir-ribat.webp"
            alt="Stone battlements of the 8th-century Ribat of Monastir overlooking the Mediterranean seafront"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-65"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/65 to-charcoal/30"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-16 sm:px-6 sm:pb-16 sm:pt-24 lg:px-8 lg:pb-20 lg:pt-28">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-[2px] border border-sand/40 bg-charcoal/70 px-3 py-1">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-sand">
                  Monastir Primary Hub · 6 Coastal & Capital Departures
                </span>
              </div>

              <h1 className="mt-5 font-serif text-4xl font-medium leading-[1.06] tracking-[-0.02em] text-ivory sm:text-5xl lg:text-6xl">
                Discover Tunisia beyond the ordinary.
              </h1>

              <p className="mt-4 max-w-2xl text-base text-ivory/90 leading-relaxed sm:text-lg">
                Curated shared and private excursions across Roman amphitheatres,
                protected Kuriat sea reserves, and two-day Sahara crossings—departing
                directly from Monastir, Sousse, Mahdia, Hammamet, Tunis, and Port El
                Kantaoui.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs">
                <Link
                  href="/tours?city=monastir"
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-sand/50 bg-charcoal/75 px-3 py-1.5 font-medium text-ivory transition-colors hover:border-terracotta hover:bg-terracotta"
                >
                  <span>Monastir ({tourCountsByCity.monastir ?? 23} tours)</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
                <Link
                  href="/sahara"
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-sand/40 bg-charcoal/75 px-3 py-1.5 font-medium text-ivory transition-colors hover:border-sand hover:bg-ivory hover:text-charcoal"
                >
                  <span>2-Day Sahara Hub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
                <Link
                  href="/experiences"
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-sand/40 bg-charcoal/75 px-3 py-1.5 font-medium text-ivory transition-colors hover:border-sand hover:bg-ivory hover:text-charcoal"
                >
                  <span>5 Experience Categories</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 lg:flex lg:justify-end">
              <div className="rounded-[4px] border border-sand/35 bg-charcoal/80 p-4 text-xs text-ivory/85 backdrop-blur-[2px] max-w-sm">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-sand">
                  {brandConfig.name} · Mediterranean Craft
                </p>
                <p className="mt-2 leading-relaxed">
                  {allTours.length} vetted routes from 2-hour coastal sails to
                  overnight desert camps—never multi-week bus marathons and zero
                  hidden per-person markups on private charters.
                </p>
                <Link
                  href="/build-your-trip"
                  className="mt-3 inline-flex items-center gap-1 font-semibold text-sand hover:text-ivory"
                >
                  <span>Combine tours in Build Your Trip</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          </div>

          {/* Integrated Functional Search Widget */}
          <div className="mt-8 sm:mt-10">
            <HeroSearchWidget />
          </div>
        </div>
      </section>

      {/* 2. FEATURED EXPERIENCES — ASYMMETRIC SHOWCASE */}
      <section className="border-b border-sand bg-ivory py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                Editorial Selection
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                Featured Tunisia experiences
              </h2>
            </div>
            <Link
              href="/tours"
              className={buttonVariants({ variant: "editorial", size: "md" })}
            >
              <span>Browse full {allTours.length}-tour catalogue</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          {/* Asymmetric 7/12 Lead + 5/12 Stacked Pair */}
          {leadFeatured && (
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <article className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-linen lg:col-span-7">
                <Link
                  href={`/tours/${leadFeatured.slug}`}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-charcoal"
                >
                  {leadCover && (
                    <Image
                      src={leadCover.src}
                      alt={leadCover.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  )}
                  <div className="absolute left-4 top-4">
                    <Badge tone="ivory" className="bg-ivory/95">
                      {getCategoryMeta(leadFeatured.category)?.name ??
                        leadFeatured.category}
                    </Badge>
                  </div>
                </Link>

                <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.08em] text-slate">
                      <span>{leadFeatured.durationLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadFeatured.destinationRegion}</span>
                    </div>

                    <Link href={`/tours/${leadFeatured.slug}`} className="mt-3 block">
                      <h3 className="font-serif text-2xl sm:text-3xl font-medium leading-tight text-charcoal transition-colors group-hover:text-terracotta">
                        {leadFeatured.title}
                      </h3>
                    </Link>

                    <p className="mt-3 text-sm sm:text-base text-charcoal/80 leading-relaxed">
                      {leadFeatured.summary}
                    </p>

                    <ul className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs text-charcoal/85">
                      {leadFeatured.highlights.slice(0, 4).map((hl) => (
                        <li key={hl} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-terracotta shrink-0" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-sand pt-4">
                    <div>
                      <span className="block font-mono text-[11px] uppercase tracking-[0.1em] text-slate">
                        From Monastir
                      </span>
                      <span className="font-serif text-2xl font-semibold text-charcoal">
                        {leadStartPrice && !leadStartPrice.isOnRequest
                          ? formatPrice(
                              leadStartPrice.amount,
                              leadStartPrice.currency,
                            )
                          : "Price on request"}
                      </span>
                      {leadStartPrice && !leadStartPrice.isOnRequest && (
                        <span className="ml-1.5 text-xs text-slate">
                          {leadStartPrice.basis.replace("-", " ")}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/tours/${leadFeatured.slug}`}
                      className={buttonVariants({ variant: "primary", size: "md" })}
                    >
                      <span>View Full Itinerary</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </article>

              {/* Stacked Compact Pair */}
              <div className="flex flex-col gap-6 lg:col-span-5">
                {secondaryFeatured.map((tour) => (
                  <TourCard
                    key={tour.id}
                    tour={tour}
                    variant="compact"
                    className="flex-1"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Supporting Featured Trio */}
          {gridFeatured.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {gridFeatured.map((tour) => (
                <TourCard key={tour.id} tour={tour} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. EXPLORE BY 6 DEPARTURE DESTINATIONS */}
      <section className="border-b border-sand bg-linen py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
                Six Verified Coastal & Capital Hubs
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                Explore by departure destination
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                Monastir anchors our Sahel network with {tourCountsByCity.monastir ?? 23}{" "}
                direct departures, alongside dedicated pickups in Sousse, Mahdia,
                Port El Kantaoui, Hammamet, and Tunis.
              </p>
            </div>
            <Link
              href="/destinations"
              className={buttonVariants({ variant: "editorial", size: "md" })}
            >
              <span>All 6 hub dossiers</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-8">
            <DepartureHubsExplorer cities={cities} tours={allTours} />
          </div>
        </div>
      </section>

      {/* 4. POPULAR DEMO EXCURSIONS (CONTEXT-AWARE) */}
      <section className="border-b border-sand bg-ivory py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <HomePopularExcursions tours={allTours} />
        </div>
      </section>

      {/* 5. SHORT, HALF-DAY & FULL-DAY EXPERIENCES — EDITORIAL RHYTHM */}
      <section className="border-b border-sand bg-linen py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                Paced For Your Week
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                Short, half-day & full-day rhythms
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                Balance pool or beach mornings with brisk 2-hour coastal rides,
                half-day medina dives, or full-day UNESCO circuits.
              </p>
            </div>
            <Link
              href="/experiences"
              className={buttonVariants({ variant: "editorial", size: "md" })}
            >
              <span>Browse by experience category</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {[
              {
                label: "Short · 2 – 2.5 Hours",
                subtitle: "Golden-hour saddles, olive-grove quads & quick harbour sails.",
                href: "/tours?duration=short",
                items: shortTours,
                tone: "olive" as const,
              },
              {
                label: "Half-Day · 3.5 – 5.5 Hours",
                subtitle: "Back by lunch or sunset: Ribat forts, El Jem tunnels & wildlife parks.",
                href: "/tours?duration=half-day",
                items: halfDayTours,
                tone: "mediterranean" as const,
              },
              {
                label: "Full-Day · 6 – 9.5 Hours",
                subtitle: "Deep cultural loops, Kuriat reserve crossings & Dougga hill ruins.",
                href: "/tours?duration=full-day",
                items: fullDayTours,
                tone: "terracotta" as const,
              },
            ].map((bucket) => (
              <div
                key={bucket.label}
                className="flex flex-col justify-between rounded-[4px] border border-sand bg-ivory p-6"
              >
                <div>
                  <Badge tone={bucket.tone}>{bucket.label}</Badge>
                  <p className="mt-3 text-sm text-slate leading-relaxed">
                    {bucket.subtitle}
                  </p>

                  <ul className="mt-5 divide-y divide-sand border-y border-sand">
                    {bucket.items.map((tour) => {
                      const sp = getStartingPriceForTour(tour);
                      return (
                        <li key={tour.id}>
                          <Link
                            href={`/tours/${tour.slug}`}
                            className="group flex items-start justify-between gap-3 py-3.5 transition-colors"
                          >
                            <div>
                              <span className="font-serif text-base font-medium text-charcoal group-hover:text-terracotta">
                                {tour.title}
                              </span>
                              <span className="mt-1 flex items-center gap-2 font-mono text-[11px] text-slate">
                                <Clock className="h-3 w-3 text-terracotta" strokeWidth={1.75} />
                                <span>{tour.durationLabel}</span>
                              </span>
                            </div>
                            <span className="shrink-0 font-serif text-base font-semibold text-charcoal">
                              {!sp.isOnRequest && sp.amount !== null
                                ? formatPrice(sp.amount, sp.currency)
                                : "Quote"}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <Link
                  href={bucket.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
                >
                  <span>Filter all in catalogue</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. SAHARA ADVENTURES (<= 2 DAYS) — DARK CHARCOAL EDITORIAL CHAPTER */}
      <section className="border-b border-sand bg-charcoal py-16 text-ivory sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-[2px] border border-terracotta/50 bg-terracotta/20 px-3 py-1">
                <SunMedium className="h-3.5 w-3.5 text-sand" strokeWidth={1.75} />
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-sand">
                  Strictly 2 Days / 1 Night · Zero Multi-Week Marathons
                </span>
              </div>

              <h2 className="mt-4 font-serif text-3xl sm:text-4xl lg:text-5xl font-medium leading-[1.1] text-ivory">
                Sahara crossings built around your coastal week.
              </h2>

              <p className="mt-4 text-base text-ivory/80 leading-relaxed">
                Leave Monastir, Sousse, Mahdia, Hammamet, or Tunis after early
                breakfast and return the next evening—crossing Matmata troglodyte
                courtyards, Douz dunes, Ksar Ghilane thermal springs, Chott El
                Jerid salt flats, and Chebika canyon waterfalls.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/sahara"
                  className={buttonVariants({ variant: "primary", size: "lg" })}
                >
                  <span>Explore the 2-Day Sahara Hub</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <Link
                  href="/tours?category=sahara-desert"
                  className="inline-flex items-center gap-2 rounded-[3px] border border-sand/40 px-5 py-3 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-charcoal"
                >
                  <span>Filter Sahara Tours</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-sand/25">
                <Image
                  src="/images/hero/hero-sahara-dunes.webp"
                  alt="Golden sand dunes of the Grand Erg Oriental near Douz in southern Tunisia"
                  fill
                  sizes="(max-width: 1024px) 100vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-sand/25">
                <Image
                  src="/images/destinations/matmata-troglodyte-pit.webp"
                  alt="Traditional sunken courtyard of a troglodyte cave dwelling in Matmata"
                  fill
                  sizes="(max-width: 1024px) 100vw, 25vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {saharaTours.map((tour) => {
              const sp = getStartingPriceForTour(tour, "monastir");
              return (
                <Link
                  key={tour.id}
                  href={`/tours/${tour.slug}`}
                  className="group flex flex-col justify-between rounded-[4px] border border-sand/25 bg-ivory/5 p-5 transition-colors hover:border-terracotta hover:bg-ivory/10"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-sand">
                      <span>{tour.durationLabel}</span>
                      <span>{tour.checkpoints.length} stops</span>
                    </div>
                    <h3 className="mt-2.5 font-serif text-xl font-medium text-ivory group-hover:text-sand">
                      {tour.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs text-ivory/75 leading-relaxed">
                      {tour.subtitle}
                    </p>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between border-t border-sand/20 pt-3">
                    <span className="font-serif text-lg font-semibold text-ivory">
                      {!sp.isOnRequest && sp.amount !== null
                        ? `From ${formatPrice(sp.amount, sp.currency)}`
                        : "Price on request"}
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 text-sand transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={1.75}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. CURATED COLLECTIONS SHOWCASE */}
      <section className="border-b border-sand bg-ivory py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
                Editorial Stories & Ready Packages
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                Curated collections
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                Select thematic chapters—from Monastir signature itineraries to
                private fleet charters—or send any combination straight into Build
                Your Trip.
              </p>
            </div>
            <Link
              href="/collections"
              className={buttonVariants({ variant: "editorial", size: "md" })}
            >
              <span>Explore all {extendedCollections.length} collections</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {featuredCollections.map((col) => {
              const asset = mediaMap.get(col.heroImageId);
              return (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className="group grid grid-cols-1 overflow-hidden rounded-[4px] border border-sand bg-linen transition-colors hover:border-charcoal/40 sm:grid-cols-12"
                >
                  <div className="relative aspect-[4/3] sm:aspect-auto sm:col-span-5 overflow-hidden bg-charcoal">
                    {asset && (
                      <Image
                        src={asset.path}
                        alt={asset.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, 25vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    )}
                  </div>
                  <div className="flex flex-col justify-between p-5 sm:col-span-7 sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            col.collectionKind === "package"
                              ? "terracotta"
                              : "mediterranean"
                          }
                        >
                          {col.collectionKind === "package"
                            ? "Package Plan"
                            : "Editorial Dossier"}
                        </Badge>
                        <span className="font-mono text-[11px] text-slate">
                          {col.items.length} excursions
                        </span>
                      </div>
                      <h3 className="mt-3 font-serif text-2xl font-medium text-charcoal group-hover:text-terracotta">
                        {col.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm text-slate leading-relaxed">
                        {col.subtitle}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-sand pt-3 text-xs">
                      <span className="text-slate">{col.idealFor}</span>
                      <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-[0.08em] text-mediterranean group-hover:text-terracotta">
                        <span>Open</span>
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. INTERACTIVE TUNISIA DESTINATION DISCOVERY MAP */}
      <section className="border-b border-sand bg-linen py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                Interactive Geography
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                Map your departure hub & route landmarks
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                Click any departure hub or landmark pin to see verified coordinates
                and jump straight to departures or itineraries.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {EXPERIENCE_CATEGORIES.slice(0, 3).map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/experiences/${cat.slug}`}
                  className="rounded-[2px] border border-sand bg-ivory px-3 py-1.5 text-xs font-medium text-charcoal hover:border-terracotta hover:text-terracotta"
                >
                  {cat.shortName}
                </Link>
              ))}
            </div>
          </div>

          <HomeDiscoveryMap
            cities={cities}
            tourCountsByCity={tourCountsByCity}
          />
        </div>
      </section>

      {/* 9. PERSONALIZED TRIP CTA */}
      <section className="border-b border-sand bg-ivory py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 rounded-[4px] border border-sand bg-linen p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <Badge tone="mediterranean">Custom Multi-Day Planner</Badge>
              <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                Build a conflict-free Tunisia itinerary around your stay.
              </h2>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-charcoal/80 leading-relaxed">
                Combine a half-day El Jem visit, a Kuriat yacht sail, and a 2-day
                Sahara crossing on your exact holiday dates. Our planner checks
                weekday schedules, blackout dates, and 2-day overlaps live before
                generating a custom operator quote request.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/build-your-trip"
                  className={buttonVariants({ variant: "primary", size: "lg" })}
                >
                  <span>Open Build Your Trip</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <Link
                  href="/tours"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  <span>Compare All Tours</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:col-span-5">
              <div className="rounded-[4px] border border-sand bg-ivory p-4">
                <Users className="h-5 w-5 text-terracotta" strokeWidth={1.5} />
                <p className="mt-3 font-serif text-lg font-medium text-charcoal">
                  Shared or Private
                </p>
                <p className="mt-1 text-xs text-slate leading-relaxed">
                  Mix small-group day trips with private flat-rate vehicles or yachts.
                </p>
              </div>
              <div className="rounded-[4px] border border-sand bg-ivory p-4">
                <CalendarCheck className="h-5 w-5 text-mediterranean" strokeWidth={1.5} />
                <p className="mt-3 font-serif text-lg font-medium text-charcoal">
                  Live Conflict Checks
                </p>
                <p className="mt-1 text-xs text-slate leading-relaxed">
                  Flags same-day time clashes and Day 2 Sahara overlaps automatically.
                </p>
              </div>
              <div className="col-span-2 rounded-[4px] border border-sand bg-ivory p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-olive">
                  Example 5-Day Monastir Framework
                </p>
                <p className="mt-1.5 text-sm text-charcoal">
                  Day 1 Monastir Ribat · Day 2 Kuriat Islands Sail · Day 4–5 Two-Day
                  Sahara Express
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. WHY TRAVEL WITH US + HOW BOOKING WORKS */}
      <section className="border-b border-sand bg-linen py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                Why Travel With {brandConfig.name}
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                Grounded local logistics, zero marketplace noise.
              </h2>
              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {WHY_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="rounded-[4px] border border-sand bg-ivory p-5"
                    >
                      <Icon
                        className="h-5 w-5 text-mediterranean"
                        strokeWidth={1.5}
                      />
                      <h3 className="mt-3 font-serif text-lg font-medium text-charcoal">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate leading-relaxed">
                        {pillar.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
                How Booking Works
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                From selection to printable voucher in four steps.
              </h2>
              <ol className="mt-8 divide-y divide-sand border-y border-sand bg-ivory px-5">
                {BOOKING_STEPS.map((item) => (
                  <li key={item.step} className="flex gap-4 py-4">
                    <span className="font-mono text-sm font-semibold text-terracotta shrink-0">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="font-serif text-lg font-medium text-charcoal">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm text-slate leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* 11. FAQ PREVIEW & CONTACT STRIP */}
      <section className="bg-ivory py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                    Practical Answers
                  </p>
                  <h2 className="mt-2 font-serif text-3xl font-medium text-charcoal">
                    Frequently asked questions
                  </h2>
                </div>
                <Link
                  href="/faq"
                  className={buttonVariants({ variant: "editorial", size: "sm" })}
                >
                  <span>Full FAQ</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
              <div className="mt-6">
                <Accordion items={HOME_FAQ_ITEMS} defaultOpenIds={["faq-hubs"]} />
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-[4px] border border-sand bg-linen p-6 sm:p-8">
                <div>
                  <Badge tone="olive">Local Desk & Concierge</Badge>
                  <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                    Questions about hotel pickup or private charters?
                  </h2>
                  <p className="mt-2.5 text-sm text-charcoal/80 leading-relaxed">
                    Reach our Sahel operations desk for custom family itineraries,
                    La Goulette port transfers, or group requests.
                  </p>

                  <div className="mt-6 space-y-3 border-t border-sand pt-5 text-sm">
                    <div className="flex items-center gap-3 text-charcoal">
                      <Phone
                        className="h-4 w-4 text-terracotta shrink-0"
                        strokeWidth={1.75}
                      />
                      <span className="font-mono">{brandConfig.supportPhone}</span>
                    </div>
                    <div className="flex items-center gap-3 text-charcoal">
                      <Mail
                        className="h-4 w-4 text-mediterranean shrink-0"
                        strokeWidth={1.75}
                      />
                      <span>{brandConfig.supportEmail}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/contact"
                    className={buttonVariants({ variant: "secondary", size: "md" })}
                  >
                    <span>Contact Concierge</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                  <Link
                    href="/booking/manage"
                    className={buttonVariants({ variant: "outline", size: "md" })}
                  >
                    <span>Manage Demo Booking</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

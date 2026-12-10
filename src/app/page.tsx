import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Car,
  Compass,
  Mail,
  Phone,
  Sun,
  SunMedium,
  Users,
} from "lucide-react";
import { CATEGORY_EDITORIAL_MAP } from "@/app/experiences/categoryEditorial";
import { DepartureHubsExplorer } from "@/components/home/DepartureHubsExplorer";
import { HeroSearchWidget } from "@/components/home/HeroSearchWidget";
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
    id: "faq-cities",
    title: "Which departure cities in Tunisia are supported?",
    meta: "Departure cities",
    content:
      "Excursions depart from six coastal and capital cities: Monastir (our primary Sahel departure city), Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui. Hotel, marina, or central pickup areas are listed on every itinerary.",
  },
  {
    id: "faq-seasons",
    title: "Which seasons can I travel, and do all excursions run year-round?",
    meta: "Seasons",
    content:
      "Cultural heritage tours, city walks, and 2-day Sahara crossings run across the year and are especially comfortable in autumn, winter, and spring. Sea and island excursions typically operate between April and October, weather permitting. Seasonal availability shown here is illustrative and subject to operator confirmation.",
  },
  {
    id: "faq-sahara",
    title: "How long are the Sahara desert excursions?",
    meta: "2-Day Sahara",
    content:
      "All Sahara excursions are designed as 2-day / 1-night journeys from your coastal stay, covering Matmata, Douz, Chott El Jerid, or Ksar Ghilane and returning to your hotel the next evening.",
  },
  {
    id: "faq-pricing",
    title: "How do per-person, per-vehicle, and on-request prices work?",
    meta: "Pricing",
    content:
      "Shared group tours are priced per adult and child, while private boats and dedicated cars use a flat per-group or per-vehicle rate that does not multiply by passenger count. Bespoke itineraries and sample experiences show Price on request for direct operator quoting.",
  },
  {
    id: "faq-preview",
    title: "Does this preview process live payments or real reservations?",
    meta: "Preview",
    content:
      "This preview demonstrates excursion browsing, date and seasonal availability checks, trip planning, and a local reservation walkthrough. No real card charges are made and requests are saved only in your browser until live operator channels are connected.",
  },
];

const BOOKING_STEPS = [
  {
    step: "01",
    title: "Pick your departure city",
    body: "Choose Monastir, Tunis, Hammamet, Mahdia, Sousse, or Port El Kantaoui to see relevant departures, pickup windows, and starting prices.",
  },
  {
    step: "02",
    title: "Check dates, seasons & format",
    body: "Filter by travel date or season, check illustrative operating schedules, and choose between shared small-group tours and flat-rate private options.",
  },
  {
    step: "03",
    title: "Review the route & inclusions",
    body: "Inspect the stop-by-stop itinerary, route map, included and excluded services, and any optional extras before deciding.",
  },
  {
    step: "04",
    title: "Save a preview booking or enquiry",
    body: "Walk through the demo booking checkout, request a quote for custom dates, or combine excursions and transfers in Build Your Trip.",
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

  // Keep Section 2 (Featured) and Section 6 (Sahara) completely free of duplicates
  const featuredNonSahara = allTours
    .filter((t) => t.featured && t.category !== "sahara-desert")
    .sort((a, b) => (a.featuredPriority ?? 50) - (b.featuredPriority ?? 50))
    .slice(0, 6);

  const leadFeatured = featuredNonSahara[0] ?? allTours[0];
  const secondaryFeatured = featuredNonSahara.slice(1, 3);
  const gridFeatured = featuredNonSahara.slice(3, 6);

  const saharaTours = allTours
    .filter((t) => t.category === "sahara-desert" && t.durationDays <= 2)
    .slice(0, 4);

  const summerCollection = extendedCollections.find(
    (c) => c.slug === "summer-in-tunisia",
  );
  const beyondSummerCollection = extendedCollections.find(
    (c) => c.slug === "tunisia-beyond-summer",
  );
  const mediaMap = new Map(mediaManifest.map((m) => [m.id, m]));

  const monastirCount = allTours.filter((t) =>
    t.departureCitySlugs.includes("monastir"),
  ).length;

  const leadCover = leadFeatured ? getCoverImage(leadFeatured) : undefined;
  const leadStartPrice = leadFeatured
    ? getStartingPriceForTour(leadFeatured, "monastir")
    : null;

  return (
    <div className="bg-ivory text-charcoal">
      {/* 1. HERO WITH NATURAL HEADLINE & SEARCH */}
      <section className="relative flex min-h-[76svh] sm:min-h-0 flex-col justify-end overflow-hidden border-b border-sand bg-charcoal text-ivory">
        <div className="absolute inset-0">
          <Image
            src="/images/hero/hero-monastir-ribat.webp"
            alt="Stone battlements of the 8th-century Ribat of Monastir overlooking the Mediterranean seafront"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[60%_38%] sm:object-center opacity-65"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/70 to-charcoal/30"
          />
        </div>

        <div className="relative mx-auto w-full max-w-7xl px-4 pb-8 pt-8 sm:px-6 sm:pb-16 sm:pt-24 lg:px-8 lg:pb-20 lg:pt-28">
          <div className="max-w-3xl">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-[2px] border border-sand/40 bg-charcoal/75 px-3 py-1">
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-sand">
                Monastir &amp; 5 Coastal &amp; Capital Departure Cities
              </span>
            </div>

            <h1 className="mt-4 sm:mt-5 font-serif text-[clamp(2rem,8.4vw,3.75rem)] font-medium leading-[1.06] tracking-[-0.02em] text-ivory text-balance">
              Tunisia excursions shaped around your stay.
            </h1>

            <p className="mt-3 sm:mt-4 max-w-2xl text-[15px] sm:text-lg text-ivory/90 leading-relaxed">
              Shared small-group and private day trips across Roman monuments,
              turquoise islands, coastal medinas, and 2-day Sahara routes —
              departing from Monastir, Tunis, Hammamet, Mahdia, Sousse, and Port
              El Kantaoui.
            </p>

            <div className="mt-5 sm:mt-6 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 text-xs">
              <Link
                href="/tours?city=monastir"
                className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-sand/50 bg-charcoal/80 px-3.5 py-2 sm:px-3 sm:py-1.5 font-medium text-ivory transition-colors hover:border-terracotta hover:bg-terracotta"
              >
                <span>Tours from Monastir ({monastirCount})</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
              <Link
                href="/tours?season=summer"
                className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-sand/40 bg-charcoal/80 px-3.5 py-2 sm:px-3 sm:py-1.5 font-medium text-ivory transition-colors hover:border-sand hover:bg-ivory hover:text-charcoal"
              >
                <span>Summer in Tunisia</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
              <Link
                href="/collections/tunisia-beyond-summer"
                className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-sand/40 bg-charcoal/80 px-3.5 py-2 sm:px-3 sm:py-1.5 font-medium text-ivory transition-colors hover:border-sand hover:bg-ivory hover:text-charcoal"
              >
                <span>Tunisia Beyond Summer</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
              <Link
                href="/sahara"
                className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-sand/40 bg-charcoal/80 px-3.5 py-2 sm:px-3 sm:py-1.5 font-medium text-ivory transition-colors hover:border-sand hover:bg-ivory hover:text-charcoal"
              >
                <span>2-Day Sahara Trips</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>

          {/* Integrated Functional Search Widget */}
          <div className="mt-5 sm:mt-10">
            <HeroSearchWidget />
          </div>
        </div>
      </section>

      {/* 2. FEATURED EXCURSIONS — CURATED ASYMMETRIC SHOWCASE */}
      <section className="overflow-x-clip border-b border-sand bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                Handpicked Day Trips
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                Featured Tunisia excursions
              </h2>
            </div>
            <Link
              href="/tours"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "min-h-[44px] sm:min-h-0 self-start md:self-auto",
              })}
            >
              <span>Browse all {allTours.length} excursions</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          {leadFeatured && (
            <div className="mt-7 sm:mt-10 grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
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

                <div className="flex flex-1 flex-col justify-between p-4 sm:p-8">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-xs uppercase tracking-[0.08em] text-slate">
                      <span>{leadFeatured.durationLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadFeatured.destinationRegion}</span>
                    </div>

                    <Link
                      href={`/tours/${leadFeatured.slug}`}
                      className="mt-2.5 sm:mt-3 block"
                    >
                      <h3 className="font-serif text-2xl sm:text-3xl font-medium leading-tight text-charcoal transition-colors group-hover:text-terracotta text-balance">
                        {leadFeatured.title}
                      </h3>
                    </Link>

                    <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-charcoal/80 leading-relaxed">
                      {leadFeatured.summary}
                    </p>

                    <ul className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs sm:text-sm text-charcoal/85">
                      {leadFeatured.highlights.slice(0, 4).map((hl) => (
                        <li key={hl} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-terracotta shrink-0" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 sm:mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-sand pt-4">
                    <div>
                      <span className="block font-mono text-[11px] uppercase tracking-[0.1em] text-slate">
                        {leadStartPrice?.priceScopeLabel ??
                          "Lowest across departure cities"}
                      </span>
                      <span className="font-serif text-2xl font-semibold text-charcoal">
                        {leadStartPrice &&
                        !leadStartPrice.isOnRequest &&
                        leadStartPrice.amount !== null
                          ? formatPrice(
                              leadStartPrice.amount,
                              leadStartPrice.currency,
                            )
                          : "Price on request"}
                      </span>
                      {leadStartPrice &&
                        !leadStartPrice.isOnRequest &&
                        leadStartPrice.amount !== null && (
                          <span className="ml-1.5 text-xs text-slate">
                            {leadStartPrice.basis.replace("-", " ")}
                          </span>
                        )}
                    </div>

                    <Link
                      href={`/tours/${leadFeatured.slug}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "md",
                        className: "min-h-[44px] w-full sm:w-auto",
                      })}
                    >
                      <span>View Itinerary</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </article>

              {/* Stacked Compact Pair */}
              <div className="flex flex-col gap-5 sm:gap-6 lg:col-span-5">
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

          {gridFeatured.length > 0 && (
            <div className="mt-5 sm:mt-6 -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
              {gridFeatured.map((tour) => (
                <div
                  key={tour.id}
                  className="w-[80vw] max-w-[310px] shrink-0 snap-start md:w-auto md:max-w-none"
                >
                  <TourCard tour={tour} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. SUMMER & BEYOND SUMMER SEASONAL COLLECTIONS SPOTLIGHT */}
      <section className="overflow-x-clip border-b border-sand bg-linen py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
                <Sun className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                <span>Year-Round Discovery</span>
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                Travel Tunisia by season
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                Explore warm-water island crossings in summer, or discover
                mild-weather Roman ruins, mountain footpaths, and desert dunes
                from autumn through spring.
              </p>
            </div>
            <Link
              href="/collections"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "min-h-[44px] sm:min-h-0 self-start md:self-auto",
              })}
            >
              <span>All {extendedCollections.length} curated collections</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-7 sm:mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Summer in Tunisia */}
            {summerCollection && (
              <article className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory">
                <Link
                  href={`/collections/${summerCollection.slug}`}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-charcoal"
                >
                  {mediaMap.get(summerCollection.heroImageId) && (
                    <Image
                      src={mediaMap.get(summerCollection.heroImageId)!.path}
                      alt={mediaMap.get(summerCollection.heroImageId)!.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  )}
                  <div className="absolute left-4 top-4">
                    <Badge tone="terracotta">
                      {summerCollection.durationBadge}
                    </Badge>
                  </div>
                </Link>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
                  <div>
                    <h3 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                      <Link
                        href={`/collections/${summerCollection.slug}`}
                        className="transition-colors hover:text-terracotta"
                      >
                        {summerCollection.title}
                      </Link>
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-base text-charcoal/80 leading-relaxed">
                      {summerCollection.subtitle}
                    </p>
                    <p className="mt-2 text-xs text-slate">
                      {summerCollection.items.length} curated summer excursions ·{" "}
                      {summerCollection.idealFor}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-sand pt-4">
                    <Link
                      href={`/collections/${summerCollection.slug}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>Open collection</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                    <Link
                      href="/tours?season=summer"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>Filter Summer tours</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </article>
            )}

            {/* Tunisia Beyond Summer */}
            {beyondSummerCollection && (
              <article className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory">
                <Link
                  href={`/collections/${beyondSummerCollection.slug}`}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-charcoal"
                >
                  {mediaMap.get(beyondSummerCollection.heroImageId) && (
                    <Image
                      src={
                        mediaMap.get(beyondSummerCollection.heroImageId)!.path
                      }
                      alt={
                        mediaMap.get(beyondSummerCollection.heroImageId)!.alt
                      }
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  )}
                  <div className="absolute left-4 top-4">
                    <Badge tone="olive">
                      {beyondSummerCollection.durationBadge}
                    </Badge>
                  </div>
                </Link>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
                  <div>
                    <h3 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                      <Link
                        href={`/collections/${beyondSummerCollection.slug}`}
                        className="transition-colors hover:text-terracotta"
                      >
                        {beyondSummerCollection.title}
                      </Link>
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-base text-charcoal/80 leading-relaxed">
                      {beyondSummerCollection.subtitle}
                    </p>
                    <p className="mt-2 text-xs text-slate">
                      {beyondSummerCollection.items.length} curated off-peak
                      excursions · {beyondSummerCollection.idealFor}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-sand pt-4">
                    <Link
                      href={`/collections/${beyondSummerCollection.slug}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>Open collection</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                    <Link
                      href="/tours?season=autumn"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>Autumn</span>
                    </Link>
                    <Link
                      href="/tours?season=winter"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>Winter</span>
                    </Link>
                    <Link
                      href="/tours?season=spring"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>Spring</span>
                    </Link>
                  </div>
                </div>
              </article>
            )}
          </div>

          <p className="mt-4 text-xs text-slate">
            Illustrative seasonal availability — subject to operator
            confirmation.
          </p>
        </div>
      </section>

      {/* 4. EXPLORE BY DEPARTURE CITY (ALL 6 CITIES VISIBLE) */}
      <section className="overflow-x-clip border-b border-sand bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
                Six Supported Departure Cities
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                Explore by departure city
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                Monastir anchors our Sahel routes with {monastirCount}{" "}
                excursions, alongside dedicated departures from Tunis, Hammamet,
                Mahdia, Sousse, and Port El Kantaoui.
              </p>
            </div>
            <Link
              href="/destinations"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "min-h-[44px] sm:min-h-0 self-start md:self-auto",
              })}
            >
              <span>All 6 destination guides</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-6 sm:mt-8">
            <DepartureHubsExplorer cities={cities} tours={allTours} />
          </div>
        </div>
      </section>

      {/* 5. EXPERIENCE CATEGORIES */}
      <section className="overflow-x-clip border-b border-sand bg-linen py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                Five Travel Styles
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                Browse by experience category
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                Match your week to Roman heritage, desert dunes, coastal sails,
                active countryside trails, or relaxed family outings.
              </p>
            </div>
            <Link
              href="/experiences"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "min-h-[44px] sm:min-h-0 self-start md:self-auto",
              })}
            >
              <span>Compare all 5 categories</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-7 sm:mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {EXPERIENCE_CATEGORIES.map((category) => {
              const editorial = CATEGORY_EDITORIAL_MAP[category.slug];
              const count = allTours.filter(
                (t) =>
                  t.category === category.slug ||
                  t.secondaryCategories.includes(category.slug),
              ).length;

              return (
                <article
                  key={category.slug}
                  className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory transition-colors hover:border-charcoal/40"
                >
                  <Link
                    href={`/experiences/${category.slug}`}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-charcoal"
                  >
                    <Image
                      src={editorial.heroImage}
                      alt={editorial.heroAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-slate">
                        {count} excursions
                      </p>
                      <h3 className="mt-1 font-serif text-lg font-medium text-charcoal group-hover:text-terracotta">
                        <Link href={`/experiences/${category.slug}`}>
                          {category.name}
                        </Link>
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate leading-relaxed">
                        {category.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-sand pt-3 text-xs">
                      <Link
                        href={`/experiences/${category.slug}`}
                        className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 font-semibold text-mediterranean hover:text-terracotta"
                      >
                        <span>Explore</span>
                        <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                      </Link>
                      <Link
                        href={`/tours?category=${category.slug}`}
                        className="inline-flex min-h-[44px] sm:min-h-0 items-center text-slate hover:text-charcoal"
                      >
                        Filter →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. SAHARA FEATURE (<= 2 DAYS / 1 NIGHT) */}
      <section className="overflow-x-clip border-b border-sand bg-charcoal py-12 text-ivory sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-7 sm:gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-[2px] border border-terracotta/50 bg-terracotta/20 px-3 py-1">
                <SunMedium
                  className="h-3.5 w-3.5 shrink-0 text-sand"
                  strokeWidth={1.75}
                />
                <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.1em] sm:tracking-[0.12em] text-sand">
                  2 Days / 1 Night · Especially Comfortable Autumn to Spring
                </span>
              </div>

              <h2 className="mt-4 font-serif text-[clamp(1.75rem,6vw,3rem)] font-medium leading-[1.1] text-ivory text-balance">
                Sahara crossings built around your coastal stay.
              </h2>

              <p className="mt-3 sm:mt-4 text-[15px] sm:text-base text-ivory/85 leading-relaxed">
                Leave Monastir, Sousse, Mahdia, Hammamet, or Tunis in the
                morning and return the next evening — crossing Matmata
                troglodyte courtyards, Douz dunes, Ksar Ghilane thermal springs,
                Chott El Jerid salt flats, and Chebika canyon waterfalls.
              </p>

              <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <Link
                  href="/sahara"
                  className={buttonVariants({
                    variant: "primary",
                    size: "lg",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>Compare 2-Day Sahara Routes</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <Link
                  href="/tours?category=sahara-desert"
                  className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[3px] border border-sand/40 px-5 py-3 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-charcoal"
                >
                  <span>Filter Sahara Tours</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-sand/25">
                <Image
                  src="/images/hero/hero-sahara-dunes.webp"
                  alt="Golden sand dunes of the Grand Erg Oriental near Douz in southern Tunisia"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-sand/25">
                <Image
                  src="/images/destinations/matmata-troglodyte-pit.webp"
                  alt="Traditional sunken courtyard of a troglodyte cave dwelling in Matmata"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          <div className="mt-8 sm:mt-10 -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0">
            {saharaTours.map((tour) => {
              const sp = getStartingPriceForTour(tour, "monastir");
              return (
                <Link
                  key={tour.id}
                  href={`/tours/${tour.slug}`}
                  className="group flex w-[78vw] max-w-[290px] shrink-0 snap-start sm:w-auto sm:max-w-none flex-col justify-between rounded-[4px] border border-sand/25 bg-ivory/5 p-4 sm:p-5 transition-colors hover:border-terracotta hover:bg-ivory/10"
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

                  <div className="mt-5 flex items-end justify-between gap-2 border-t border-sand/20 pt-3">
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-sand/80">
                        {sp.priceScopeLabel}
                      </span>
                      <span className="font-serif text-lg font-semibold text-ivory">
                        {!sp.isOnRequest && sp.amount !== null
                          ? `From ${formatPrice(sp.amount, sp.currency)}`
                          : "Price on request"}
                      </span>
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-sand transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={1.75}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. BUILD YOUR TRIP & PRIVATE TRANSFERS CTA */}
      <section className="border-b border-sand bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:gap-8 rounded-[4px] border border-sand bg-linen p-5 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <Badge tone="mediterranean">Custom Multi-Day Planner</Badge>
              <h2 className="mt-3 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                Plan a custom multi-day Tunisia itinerary
              </h2>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-charcoal/80 leading-relaxed">
                Combine coastal day trips, cultural routes, and a 2-day Sahara
                crossing on your preferred dates. Review seasonal schedules and
                timing checks together, or submit a private airport and hotel
                transfer enquiry in the same place.
              </p>
              <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <Link
                  href="/build-your-trip"
                  className={buttonVariants({
                    variant: "primary",
                    size: "lg",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>Open Build Your Trip</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <Link
                  href="/contact"
                  className={buttonVariants({
                    variant: "outline",
                    size: "lg",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>Private Transfer Enquiry</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 lg:col-span-5">
              <div className="rounded-[4px] border border-sand bg-ivory p-4">
                <Users className="h-5 w-5 text-terracotta" strokeWidth={1.5} />
                <p className="mt-2.5 font-serif text-lg font-medium text-charcoal">
                  Shared or Private
                </p>
                <p className="mt-1 text-xs text-slate leading-relaxed">
                  Mix small-group day trips with flat-rate private vehicles or
                  boats.
                </p>
              </div>
              <div className="rounded-[4px] border border-sand bg-ivory p-4">
                <CalendarCheck
                  className="h-5 w-5 text-mediterranean"
                  strokeWidth={1.5}
                />
                <p className="mt-2.5 font-serif text-lg font-medium text-charcoal">
                  Schedule &amp; Season Checks
                </p>
                <p className="mt-1 text-xs text-slate leading-relaxed">
                  Flags overlapping days, seasonal closures, and weekday
                  schedules as you plan.
                </p>
              </div>
              <div className="min-[360px]:col-span-2 rounded-[4px] border border-sand bg-ivory p-4">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-olive">
                  <Car className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Airport &amp; Hotel Transfers</span>
                </div>
                <p className="mt-1.5 text-sm text-charcoal">
                  Enquire for private airport-to-hotel, hotel-to-airport, or
                  city-to-city transfers (quoted on request).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. BRIEF BOOKING EXPLANATION */}
      <section className="border-b border-sand bg-linen py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
              How Booking Works
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
              Simple planning in four steps
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate leading-relaxed">
              Every excursion clearly states its departure city, seasonal
              operating window, and pricing basis before you submit a request.
            </p>
          </div>

          <ol className="mt-6 sm:mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BOOKING_STEPS.map((item) => (
              <li
                key={item.step}
                className="flex flex-col rounded-[4px] border border-sand bg-ivory p-5"
              >
                <span className="font-mono text-sm font-semibold text-terracotta">
                  {item.step}
                </span>
                <h3 className="mt-2.5 font-serif text-lg font-medium text-charcoal">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate leading-relaxed">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>

          <p className="mt-5 flex items-start gap-2 rounded-[3px] border border-sand bg-ivory/80 px-4 py-3 text-xs text-slate leading-relaxed">
            <Compass
              className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
              strokeWidth={1.75}
            />
            <span>{brandConfig.demoDisclaimer}</span>
          </p>
        </div>
      </section>

      {/* 9. FAQ & HONEST CONTACT STRIP */}
      <section className="bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                    Practical Answers
                  </p>
                  <h2 className="mt-2 font-serif text-[clamp(1.5rem,5vw,1.875rem)] font-medium text-charcoal text-balance">
                    Frequently asked questions
                  </h2>
                </div>
                <Link
                  href="/faq"
                  className={buttonVariants({
                    variant: "editorial",
                    size: "sm",
                    className: "min-h-[44px] sm:min-h-0",
                  })}
                >
                  <span>Full FAQ</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
              <div className="mt-5 sm:mt-6">
                <Accordion
                  items={HOME_FAQ_ITEMS}
                  defaultOpenIds={["faq-cities"]}
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-[4px] border border-sand bg-linen p-5 sm:p-8">
                <div>
                  <Badge tone="olive">Local Tunisia Operator</Badge>
                  <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-medium text-charcoal text-balance">
                    Questions about hotel pickup, seasons, or private quotes?
                  </h2>
                  <p className="mt-2.5 text-sm text-charcoal/80 leading-relaxed">
                    Ask about custom family itineraries, private transfers, or
                    group arrangements departing from Monastir and five other
                    Tunisia cities.
                  </p>

                  <div className="mt-5 sm:mt-6 space-y-2 border-t border-sand pt-4 text-sm">
                    {brandConfig.hasConfiguredContact ? (
                      <>
                        {brandConfig.supportPhone && (
                          <a
                            href={`tel:${brandConfig.supportPhone.replace(/\s+/g, "")}`}
                            className="flex min-h-[44px] items-center gap-3 text-charcoal hover:text-terracotta"
                          >
                            <Phone
                              className="h-4 w-4 text-terracotta shrink-0"
                              strokeWidth={1.75}
                            />
                            <span className="font-mono">
                              {brandConfig.supportPhone}
                            </span>
                          </a>
                        )}
                        {brandConfig.supportEmail && (
                          <a
                            href={`mailto:${brandConfig.supportEmail}`}
                            className="flex min-h-[44px] items-center gap-3 text-charcoal hover:text-terracotta break-all sm:break-normal"
                          >
                            <Mail
                              className="h-4 w-4 text-mediterranean shrink-0"
                              strokeWidth={1.75}
                            />
                            <span>{brandConfig.supportEmail}</span>
                          </a>
                        )}
                      </>
                    ) : (
                      <p
                        data-testid="home-demo-contact-notice"
                        className="rounded-[3px] border border-sand bg-ivory p-3.5 text-xs text-slate leading-relaxed"
                      >
                        {brandConfig.demoContactNotice}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                  <Link
                    href="/contact"
                    className={buttonVariants({
                      variant: "secondary",
                      size: "md",
                      className: "min-h-[44px] w-full sm:w-auto",
                    })}
                  >
                    <span>Send Preview Inquiry</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                  <Link
                    href="/booking/manage"
                    className={buttonVariants({
                      variant: "outline",
                      size: "md",
                      className: "min-h-[44px] w-full sm:w-auto",
                    })}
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

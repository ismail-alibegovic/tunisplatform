import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Compass,
  MapPin,
  Sun,
  SunMedium,
} from "lucide-react";
import { SaharaRouteOverview } from "@/components/sahara/SaharaRouteOverview";
import { TourCard } from "@/components/tours/TourCard";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import { DEPARTURE_HUBS } from "@/config/navigation";
import { getSeasonShortLabel } from "@/lib/availability";
import { getServerCatalogService } from "@/lib/services/catalogServer";
import { SEASONS } from "@/types/domain";

export const metadata: Metadata = {
  title: "2-Day Sahara Desert Experiences from Coastal Tunisia",
  description: `Compare ${brandConfig.name}'s 2-day / 1-night Sahara crossings across Matmata, Douz, Ksar Ghilane, Chott El Jerid, and Chebika — departing from Monastir, Sousse, Mahdia, Hammamet, Tunis, and Port El Kantaoui.`,
  robots: {
    index: false,
    follow: false,
  },
};

const SAHARA_LANDMARKS_COMPARISON = [
  {
    name: "Matmata",
    subtitle: "Subterranean Troglodyte Hills",
    image: "/images/destinations/matmata-troglodyte-pit.webp",
    alt: "Sunken limestone courtyard of a traditional troglodyte home in Matmata",
    terrain: "Ochre rocky plateau & sunken courtyard caves",
    highlight: "Hand-excavated Amazigh underground homes & Berber tea visits",
    bestFor: "Architectural heritage & Day 1 cultural transition south",
    routes: "Sahara Express, Ksar Ghilane & Matmata, Private Starlight Camp",
  },
  {
    name: "Douz (Sabria Dunes)",
    subtitle: "Gateway to the Grand Erg Oriental",
    image: "/images/destinations/douz-desert-dunes.webp",
    alt: "Rippled golden sand dunes stretching across the Sahara near Douz",
    terrain: "Rolling fine golden sand dunes at the edge of the Erg",
    highlight: "Sunset camel caravan or 4x4 crossing to desert tented camp",
    bestFor: "Classic Sahara sand-dune silhouettes & stargazing nights",
    routes: "Sahara Express, Private Starlight Camp",
  },
  {
    name: "Ksar Ghilane",
    subtitle: "Thermal Desert Oasis & Roman Fort",
    image: "/images/destinations/ksar-ghilane-oasis.webp",
    alt: "Warm natural spring lagoon ringed by palm trees at Ksar Ghilane oasis",
    terrain: "Red-ochre deep dunes surrounding a natural hot spring",
    highlight: "Warm 32°C oasis spring swim & desert-edge Tisavar Roman ruins",
    bestFor: "Deeper southern solitude & optional quad rides across red dunes",
    routes: "Two-Day Ksar Ghilane & Matmata",
  },
  {
    name: "Chott El Jerid",
    subtitle: "Tunisia's Vast Desert Salt Lake",
    image: "/images/destinations/chott-el-jerid-horizon.webp",
    alt: "Mineral crust and wide salt-pan horizon across Chott El Jerid at sunrise",
    terrain:
      "5,000 km² crystalline endorheic salt flat between Kebili & Tozeur",
    highlight:
      "Dawn sunrise mirages & crystalline mineral flats en route to Chebika",
    bestFor: "Day 2 dawn photography linking dunes to Atlas mountain oases",
    routes: "Sahara Express, Star Wars & Oases, Private Starlight Camp",
  },
];

export default async function SaharaPage() {
  const catalog = await getServerCatalogService();
  const allTours = catalog.getAllTours();

  // Strictly <= 2-day Sahara tours only
  const saharaTours = allTours.filter(
    (t) => t.category === "sahara-desert" && t.durationDays <= 2,
  );

  // Build dynamic pickup coverage per supported departure city
  const cityCoverage = DEPARTURE_HUBS.map((city) => {
    const matching = saharaTours
      .map((tour) => {
        const option = tour.departureOptions.find(
          (opt) => opt.citySlug === city.slug && opt.isAvailable,
        );
        return option ? { tour, option } : null;
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    return {
      city,
      matching,
    };
  });

  return (
    <div className="bg-ivory">
      {/* Dark Desert Editorial Hero */}
      <section className="relative flex min-h-[64svh] sm:min-h-0 flex-col justify-end overflow-hidden border-b border-sand bg-charcoal text-ivory">
        <div className="absolute inset-0">
          <Image
            src="/images/hero/hero-sahara-dunes.webp"
            alt="Sweeping golden sand dunes of the Grand Erg Oriental in southern Tunisia"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[55%_45%] sm:object-center opacity-50"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-charcoal via-charcoal/80 to-charcoal/40"
          />
        </div>

        <div className="relative mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-[2px] border border-terracotta/60 bg-terracotta/25 px-3 py-1">
              <SunMedium
                className="h-3.5 w-3.5 shrink-0 text-sand"
                strokeWidth={1.75}
              />
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-sand">
                2 Days / 1 Night · Designed Around Your Coastal Stay
              </span>
            </div>

            <h1 className="mt-4 font-serif text-[clamp(2rem,8vw,3.75rem)] font-medium leading-[1.08] text-ivory text-balance">
              Two-Day Sahara Desert Crossings
            </h1>

            <p className="mt-3 sm:mt-4 text-[15px] sm:text-lg text-ivory/85 leading-relaxed">
              Experience southern Tunisia&apos;s troglodyte hills, salt flats,
              thermal oasis springs, and Grand Erg dunes in one overnight loop —
              and return to your coastal hotel by the second evening.
            </p>

            <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <Link
                href="/tours?category=sahara-desert"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "min-h-[44px] w-full sm:w-auto",
                })}
              >
                <span>Browse All {saharaTours.length} Sahara Tours</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <Link
                href="/build-your-trip?collection=into-the-sahara"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[3px] border border-sand/50 bg-charcoal/60 px-6 py-3 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-charcoal"
              >
                <span>Pair With Coastal Excursions</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Seasonal Guidance Strip */}
      <section className="border-b border-sand bg-linen py-6 sm:py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-terracotta">
                <Sun className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Best Seasons for the Sahara</span>
              </p>
              <p className="mt-1.5 text-sm text-charcoal/85 leading-relaxed">
                Sahara crossings are especially recommended in{" "}
                <strong className="font-semibold text-charcoal">
                  autumn, winter, and spring
                </strong>{" "}
                for comfortable daytime dune temperatures and clear starlit
                nights. Summer departures run with early-morning pacing.
              </p>
              <p className="mt-1 text-xs text-slate">
                Illustrative seasonal availability — subject to operator
                confirmation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {SEASONS.map((s) => {
                const isPeakDesert = s !== "summer";
                return (
                  <Link
                    key={s}
                    href={`/tours?category=sahara-desert&season=${s}`}
                    className={buttonVariants({
                      variant: isPeakDesert ? "secondary" : "outline",
                      size: "sm",
                      className: "min-h-[44px] sm:min-h-0",
                    })}
                  >
                    {getSeasonShortLabel(s)}
                  </Link>
                );
              })}
              <Link
                href="/collections/tunisia-beyond-summer"
                className={buttonVariants({
                  variant: "editorial",
                  size: "sm",
                  className: "min-h-[44px] sm:min-h-0",
                })}
              >
                <span>Tunisia Beyond Summer</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* All <= 2-Day Sahara Tours */}
      <section className="border-b border-sand bg-ivory py-10 sm:py-16 lg:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                Four Focused Overnight Routes
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                Choose your 2-day Sahara itinerary
              </h2>
            </div>
            <Link
              href="/collections/into-the-sahara"
              className={buttonVariants({
                variant: "editorial",
                size: "sm",
                className: "min-h-[44px] sm:min-h-0 self-start md:self-auto",
              })}
            >
              <span>View Into the Sahara Collection</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2">
            {saharaTours.map((tour) => (
              <TourCard key={tour.id} tour={tour} showVerification />
            ))}
          </div>
        </div>
      </section>

      {/* Matmata vs Douz vs Ksar Ghilane vs Chott El Jerid Comparison */}
      <section className="overflow-x-clip border-b border-sand bg-linen py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
              Landscape &amp; Stop Comparison
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
              Matmata vs Douz vs Ksar Ghilane vs Chott El Jerid
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate leading-relaxed">
              Each southern region offers distinct geology and overnight
              atmosphere. Compare them side by side before picking your route.
            </p>
          </div>

          <div className="mt-6 sm:mt-8 -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0">
            {SAHARA_LANDMARKS_COMPARISON.map((place) => (
              <article
                key={place.name}
                className="flex w-[80vw] max-w-[300px] shrink-0 snap-start sm:w-auto sm:max-w-none flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-charcoal">
                  <Image
                    src={place.image}
                    alt={place.alt}
                    fill
                    sizes="(max-width: 640px) 80vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-terracotta">
                      {place.subtitle}
                    </p>
                    <h3 className="mt-1 font-serif text-xl font-medium text-charcoal">
                      {place.name}
                    </h3>
                    <dl className="mt-3 space-y-2.5 text-xs">
                      <div>
                        <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                          Terrain
                        </dt>
                        <dd className="mt-0.5 text-charcoal/85">
                          {place.terrain}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                          Signature Highlight
                        </dt>
                        <dd className="mt-0.5 text-charcoal/85">
                          {place.highlight}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono uppercase tracking-[0.06em] text-slate">
                          Best For
                        </dt>
                        <dd className="mt-0.5 text-charcoal/85">
                          {place.bestFor}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <div className="mt-4 border-t border-sand pt-3 text-[11px] text-mediterranean">
                    Included on:{" "}
                    <strong className="font-medium">{place.routes}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Sahara Route Overview */}
      <section className="overflow-x-clip border-b border-sand bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 sm:mb-8 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
              Interactive Route Map &amp; Stops
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
              Compare Day 1 &amp; Day 2 stops on the map
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate leading-relaxed">
              Select any 2-day Sahara itinerary below to inspect its departure
              city, overnight desert stop, and return route.
            </p>
          </div>

          <SaharaRouteOverview saharaTours={saharaTours} />
        </div>
      </section>

      {/* Pickup Coverage Across All 6 Departure Cities */}
      <section className="border-b border-sand bg-linen py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
              Departure Cities &amp; Schedules
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
              Sahara departures by departure city
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate leading-relaxed">
              Every 2-day desert itinerary lists its morning departure time and
              next-evening return window for your departure city.
            </p>
          </div>

          <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cityCoverage.map(({ city, matching }) => (
              <div
                key={city.slug}
                className="flex flex-col justify-between rounded-[4px] border border-sand bg-ivory p-4 sm:p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-serif text-xl font-medium text-charcoal">
                      <MapPin
                        className="h-4 w-4 text-terracotta"
                        strokeWidth={1.75}
                      />
                      {city.name}
                    </span>
                    <Badge tone={city.isPrimary ? "terracotta" : "linen"}>
                      {matching.length} route{matching.length === 1 ? "" : "s"}
                    </Badge>
                  </div>

                  {matching.length > 0 ? (
                    <ul className="mt-4 divide-y divide-sand border-y border-sand">
                      {matching.map(({ tour, option }) => (
                        <li key={tour.id} className="text-xs">
                          <Link
                            href={`/tours/${tour.slug}`}
                            className="block min-h-[44px] py-2.5 group"
                          >
                            <span className="font-semibold text-charcoal group-hover:text-terracotta">
                              {tour.title}
                            </span>
                            <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-slate">
                              <Clock
                                className="h-3 w-3 shrink-0 text-mediterranean"
                                strokeWidth={1.75}
                              />
                              <span>
                                Departs {option.schedule.departureTime} ·
                                Returns {option.schedule.returnTime}
                              </span>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-xs text-slate leading-relaxed">
                      Guests based in {city.name} can request a custom private
                      4x4 Sahara departure via Build Your Trip.
                    </p>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Link
                    href={`/destinations/${city.slug}`}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center font-semibold text-mediterranean hover:text-terracotta"
                  >
                    Tours from {city.name} →
                  </Link>
                  <Link
                    href={`/tours?city=${city.slug}&category=sahara-desert`}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center text-slate hover:text-charcoal"
                  >
                    Filter Sahara
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Build Your Trip CTA */}
      <section className="bg-ivory py-10 sm:py-16 lg:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 rounded-[4px] border border-sand bg-charcoal p-5 text-ivory sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-sand">
                <Compass
                  className="h-3.5 w-3.5 shrink-0 text-terracotta"
                  strokeWidth={1.75}
                />
                <span>Plan Sahara &amp; Coastal Days Together</span>
              </div>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-ivory text-balance">
                Planning a 2-day Sahara trip alongside coastal excursions?
              </h2>
              <p className="mt-2 text-sm text-ivory/80 leading-relaxed">
                Use Build Your Trip to arrange your coastal day trips and 2-day
                Sahara crossing on your holiday dates, with schedule checks that
                flag Day 2 return overlaps and seasonal availability.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 shrink-0">
              <Link
                href="/build-your-trip?collection=into-the-sahara"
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
                href="/tours"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[3px] border border-sand/50 px-5 py-3 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-charcoal"
              >
                <span>All {allTours.length} Excursions</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

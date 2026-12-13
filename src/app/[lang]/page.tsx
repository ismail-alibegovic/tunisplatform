import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Car,
  Clock,
  Compass,
  Mail,
  Phone,
  Sparkles,
  Sun,
  SunMedium,
  Users,
} from "lucide-react";
import { getCategoryEditorialMap } from "@/app/[lang]/experiences/categoryEditorial";
import { DepartureHubsExplorer } from "@/components/home/DepartureHubsExplorer";
import { HeroSearchWidget } from "@/components/home/HeroSearchWidget";
import { HomeDiscoveryMap } from "@/components/home/HomeDiscoveryMap";
import { HomePopularExcursions } from "@/components/home/HomePopularExcursions";
import { TourCard } from "@/components/tours/TourCard";
import { Accordion } from "@/components/ui/Accordion";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { brandConfig, getBrandCopy } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import {
  getCategoryMeta,
  getLocalizedExperienceCategories,
} from "@/config/navigation";
import { getMessages } from "@/lib/i18n";
import {
  formatDurationBadge,
  formatPriceEur,
  formatStopsCount,
  formatToursCount,
} from "@/lib/i18n/formatting";
import { getMediaManifest } from "@/lib/data";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
  getLocalizedEditorial,
  getLocalizedMediaMap,
} from "@/lib/localizeData";
import { getStartingPriceForTour } from "@/lib/pricing";
import { getPricingBasisLabel } from "@/lib/terminology";
import type { Tour } from "@/types/domain";

function getCoverImage(tour: Tour) {
  return tour.images.find((img) => img.isPrimary) ?? tour.images[0];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.meta.defaultTitle,
    description: messages.meta.defaultDescription,
    alternates: {
      canonical: `/${locale}`,
      languages: {
        en: "/en",
        pl: "/pl",
      },
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) {
    notFound();
  }
  const locale: ActiveLocale = lang;

  const [catalog, extendedCollections, mediaManifest, mediaMap, editorial] =
    await Promise.all([
      getLocalizedCatalogService(locale),
      getLocalizedCollections(locale),
      getMediaManifest(),
      getLocalizedMediaMap(locale),
      getLocalizedEditorial(locale),
    ]);
  const mediaPathMap = new Map(mediaManifest.map((m) => [m.id, m.path]));

  const messages = getMessages(locale);
  const brandCopy = getBrandCopy(locale);
  const localizedCategories = getLocalizedExperienceCategories(locale);
  const categoryEditorialMap = getCategoryEditorialMap(locale, editorial);

  const allTours = catalog.getAllTours();
  const cities = catalog.getAllDepartureCities();

  // Short (1-3h) & half-day excursions curated for hotel guests
  const hotelFriendlySlugs = [
    "mediterranean-catamaran-sailing",
    "sahel-olive-groves-quad-safari",
    "monastir-ribat-medina-half-day",
    "camel-caravan-sunset-experience",
    "el-jem-roman-amphitheatre-half-day",
  ];
  const shortAndHalfDayTours = hotelFriendlySlugs
    .map((slug) => allTours.find((t) => t.slug === slug))
    .filter((t): t is Tour => Boolean(t))
    .slice(0, 4);

  // Featured non-Sahara showcase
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
  const hotelHolidayCollection = extendedCollections.find(
    (c) => c.slug === "perfect-for-your-hotel-holiday",
  );
  const vipCollection = extendedCollections.find(
    (c) => c.slug === "the-vip-collection",
  );

  const tourCountsByCity: Record<string, number> = {};
  for (const city of cities) {
    tourCountsByCity[city.slug] = allTours.filter((t) =>
      t.departureCitySlugs.includes(city.slug),
    ).length;
  }
  const monastirCount = tourCountsByCity["monastir"] ?? 0;

  const leadCover = leadFeatured ? getCoverImage(leadFeatured) : undefined;
  const leadStartPrice = leadFeatured
    ? getStartingPriceForTour(leadFeatured, "monastir", locale)
    : null;

  const isPl = locale === "pl";

  // Exact required Hero & Short Experiences copy
  const heroCopy = isPl
    ? {
        eyebrow: "Monastir i 5 miast wyjazdu w Tunezji",
        headline: "Małe przygody. Niezapomniane wspomnienia.",
        subheadline:
          "Odkryj piękno Tunezji, nie rezygnując z wypoczynku. Nasze starannie wybrane wycieczki pozwolą Ci poznać niezwykłe miejsca, pozostawiając mnóstwo czasu na relaks i korzystanie z atrakcji hotelu.",
        primaryCta: "Odkryj wycieczki",
        secondaryCta: "Znajdź krótkie wycieczki",
        heroAlt:
          mediaMap["hero-monastir-ribat"]?.alt ||
          "Kamienne mury VIII-wiecznego Ribatu w Monastirze nad brzegiem Morza Śródziemnego",
      }
    : {
        eyebrow: "Monastir & 5 Coastal & Capital Departure Cities",
        headline: "Small adventures. Unforgettable memories.",
        subheadline:
          "Discover the beauty of Tunisia without missing a moment of your holiday. Our carefully selected excursions let you explore incredible places while leaving plenty of time to relax and enjoy your hotel.",
        primaryCta: "Explore excursions",
        secondaryCta: "Find short experiences",
        heroAlt:
          mediaMap["hero-monastir-ribat"]?.alt ||
          "Stone battlements of the 8th-century Ribat of Monastir overlooking the Mediterranean seafront",
      };

  const shortExperiencesCopy = isPl
    ? {
        eyebrow: "Wycieczki dopasowane do rytmu urlopu w hotelu",
        title: "Odrobina przygody. Mnóstwo czasu na relaks.",
        subtitle:
          "Odkrywaj piękne miejsca, poznawaj autentyczną kulturę Tunezji i przeżywaj niezapomniane chwile, nie rezygnując z całego dnia wypoczynku.",
        notes: [
          "Wyjazdy trwające 2–5 godzin: poranne zwiedzanie mediny lub popołudniowy rejs o zachodzie słońca.",
          "Dogodne godziny startu z Monastiru, Susy, Port El Kantaoui, Hammametu, Mahdii i Tunisu — z odbiorem spod hotelu tam, gdzie jest dostępny.",
          "Powrót na obiad, relaks przy basenie lub kolację w hotelu bez pośpiechu.",
        ],
        shortFilterCta: "Wycieczki 1–3 godziny",
        collectionCta: "Idealne uzupełnienie wakacji",
      }
    : {
        eyebrow: "Short & Half-Day Hotel Escapes",
        title: "A little adventure. Plenty of time to relax.",
        subtitle:
          "Discover beautiful places, experience authentic Tunisian culture and enjoy memorable moments without giving up an entire day of your holiday.",
        notes: [
          "Focused 2 to 5-hour outings: morning heritage walks, olive-grove quad trails, or afternoon sea sails.",
          "Convenient departures from Monastir, Sousse, Port El Kantaoui, Hammamet, Mahdia, and Tunis — with hotel pickup where available.",
          "Planned so you return in comfortable time for the pool, afternoon rest, or hotel dinner.",
        ],
        shortFilterCta: "Browse 1–3h experiences",
        collectionCta: "Perfect for Your Hotel Holiday",
      };

  const quickDurationLinks = [
    {
      href: "/tours?duration=short",
      label: messages.home.search.quickDurations.short,
      hint: isPl ? "Do 3 godz." : "Up to 3h",
    },
    {
      href: "/tours?duration=half-day",
      label: messages.home.search.quickDurations.halfDay,
      hint: isPl ? "3,5–5,5 godz." : "3.5–5.5h",
    },
    {
      href: "/tours?duration=full-day",
      label: messages.home.search.quickDurations.fullDay,
      hint: isPl ? "6+ godz." : "6h+",
    },
    {
      href: "/tours?duration=two-day",
      label: messages.home.search.quickDurations.sahara,
      hint: isPl ? "2 dni / 1 noc" : "2 days / 1 night",
    },
  ];

  return (
    <div className="bg-ivory text-charcoal">
      {/* 1. HERO WITH EXACT COPY, CTAs, SEARCH WIDGET & QUICK DURATION FILTERS */}
      <section className="relative flex min-h-[76svh] sm:min-h-0 flex-col justify-end overflow-hidden border-b border-sand bg-charcoal text-ivory">
        <div className="absolute inset-0">
          <Image
            src="/images/hero/hero-monastir-ribat.webp"
            alt={heroCopy.heroAlt}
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

        <div className="relative mx-auto w-full max-w-7xl px-4 pb-8 pt-8 sm:px-6 sm:pb-16 sm:pt-20 lg:px-8 lg:pb-20 lg:pt-24">
          <div className="max-w-3xl">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-[2px] border border-sand/40 bg-charcoal/75 px-3 py-1">
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-sand">
                {heroCopy.eyebrow}
              </span>
            </div>

            <h1 className="mt-4 sm:mt-5 font-serif text-[clamp(2rem,8.4vw,3.75rem)] font-medium leading-[1.06] tracking-[-0.02em] text-ivory text-balance">
              {heroCopy.headline}
            </h1>

            <p className="mt-3 sm:mt-4 max-w-2xl text-[15px] sm:text-lg text-ivory/90 leading-relaxed">
              {heroCopy.subheadline}
            </p>

            <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <LocaleLink
                href="/tours"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "min-h-[44px] w-full sm:w-auto",
                })}
              >
                <span>{heroCopy.primaryCta}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </LocaleLink>
              <LocaleLink
                href="/tours?duration=short-half"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[3px] border border-sand/50 bg-charcoal/75 px-5 py-3 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-charcoal"
              >
                <span>{heroCopy.secondaryCta}</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
              </LocaleLink>
            </div>

            <p className="mt-4 text-xs text-sand/90">
              {messages.home.hero.trustNote}
            </p>
          </div>

          {/* Integrated Functional Search Widget */}
          <div className="mt-6 sm:mt-9">
            <HeroSearchWidget />
          </div>

          {/* Prominent Quick Duration Filters Strip */}
          <div
            data-testid="quick-duration-filters"
            className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-[4px] border border-sand/25 bg-charcoal/75 px-3.5 py-3 backdrop-blur-xs"
          >
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-sand shrink-0">
              <Clock className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              <span>{messages.home.search.quickDurationLabel}:</span>
            </div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {quickDurationLinks.map((item) => (
                <LocaleLink
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-2 whitespace-nowrap rounded-[3px] border border-sand/40 bg-ivory/10 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-ivory transition-colors hover:border-terracotta hover:bg-terracotta"
                >
                  <span>{item.label}</span>
                  <span className="font-mono text-[10px] font-normal text-sand/90">
                    {item.hint}
                  </span>
                </LocaleLink>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHORT EXPERIENCES FOR HOTEL GUESTS */}
      <section
        data-testid="short-experiences-section"
        className="overflow-x-clip border-b border-sand bg-linen py-10 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{shortExperiencesCopy.eyebrow}</span>
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.5rem)] font-medium leading-[1.12] text-charcoal text-balance">
                {shortExperiencesCopy.title}
              </h2>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-charcoal/85 leading-relaxed">
                {shortExperiencesCopy.subtitle}
              </p>
            </div>

            <div className="lg:col-span-5">
              <ul className="space-y-2 rounded-[4px] border border-sand bg-ivory p-4 text-xs sm:text-sm text-charcoal/85">
                {shortExperiencesCopy.notes.map((note) => (
                  <li key={note} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta" />
                    <span className="leading-relaxed">{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-7 sm:mt-9 -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0">
            {shortAndHalfDayTours.map((tour) => {
              const cover = getCoverImage(tour);
              const sp = getStartingPriceForTour(tour, "monastir", locale);
              const durationBadge = formatDurationBadge(tour, locale);
              return (
                <article
                  key={tour.id}
                  className="group flex w-[80vw] max-w-[300px] shrink-0 snap-start sm:w-auto sm:max-w-none flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory transition-colors hover:border-charcoal/35"
                >
                  <LocaleLink
                    href={`/tours/${tour.slug}`}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-charcoal"
                  >
                    {cover && (
                      <Image
                        src={cover.src}
                        alt={cover.alt}
                        fill
                        sizes="(max-width: 640px) 80vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="absolute left-3 top-3">
                      <Badge tone="ivory" className="bg-ivory/95">
                        {durationBadge}
                      </Badge>
                    </div>
                  </LocaleLink>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-mediterranean">
                        {tour.durationLabel}
                      </p>
                      <h3 className="mt-1.5 font-serif text-lg font-medium leading-snug text-charcoal group-hover:text-terracotta">
                        <LocaleLink href={`/tours/${tour.slug}`}>
                          {tour.title}
                        </LocaleLink>
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate leading-relaxed">
                        {tour.subtitle || tour.summary}
                      </p>
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-2 border-t border-sand pt-3">
                      <div>
                        <span className="block text-[10px] uppercase tracking-[0.06em] text-slate">
                          {sp.priceScopeLabel}
                        </span>
                        <span className="font-serif text-lg font-semibold text-charcoal">
                          {!sp.isOnRequest && sp.amount !== null
                            ? `${messages.pricing.from} ${formatPriceEur(sp.amount, locale)}`
                            : messages.terminology.priceOnRequest}
                        </span>
                      </div>
                      <LocaleLink
                        href={`/tours/${tour.slug}`}
                        className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-xs font-semibold text-mediterranean hover:text-terracotta"
                      >
                        <span>{messages.tourCard.viewDetails}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </LocaleLink>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
            <LocaleLink
              href="/tours?duration=short"
              className={buttonVariants({
                variant: "primary",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              <span>{shortExperiencesCopy.shortFilterCta}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
            <LocaleLink
              href="/collections/perfect-for-your-hotel-holiday"
              className={buttonVariants({
                variant: "outline",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto bg-ivory",
              })}
            >
              <span>{shortExperiencesCopy.collectionCta}</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>
        </div>
      </section>

      {/* 3. FEATURED EXCURSIONS — CURATED ASYMMETRIC SHOWCASE */}
      <section className="overflow-x-clip border-b border-sand bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                {messages.home.featured.eyebrow}
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                {messages.home.featured.title}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                {messages.home.featured.subtitle}
              </p>
            </div>
            <LocaleLink
              href="/tours"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "min-h-[44px] sm:min-h-0 self-start md:self-auto",
              })}
            >
              <span>
                {messages.home.featured.viewAllCta} ({allTours.length})
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          {leadFeatured && (
            <div className="mt-7 sm:mt-10 grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
              <article className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-linen lg:col-span-7">
                <LocaleLink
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
                      {getCategoryMeta(leadFeatured.category, locale)?.name ??
                        leadFeatured.category}
                    </Badge>
                  </div>
                </LocaleLink>

                <div className="flex flex-1 flex-col justify-between p-4 sm:p-8">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-xs uppercase tracking-[0.08em] text-slate">
                      <span>{leadFeatured.durationLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadFeatured.destinationRegion}</span>
                    </div>

                    <LocaleLink
                      href={`/tours/${leadFeatured.slug}`}
                      className="mt-2.5 sm:mt-3 block"
                    >
                      <h3 className="font-serif text-2xl sm:text-3xl font-medium leading-tight text-charcoal transition-colors group-hover:text-terracotta text-balance">
                        {leadFeatured.title}
                      </h3>
                    </LocaleLink>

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
                          messages.pricing.lowestAcrossCities}
                      </span>
                      <span className="font-serif text-2xl font-semibold text-charcoal">
                        {leadStartPrice &&
                        !leadStartPrice.isOnRequest &&
                        leadStartPrice.amount !== null
                          ? formatPriceEur(leadStartPrice.amount, locale)
                          : messages.terminology.priceOnRequest}
                      </span>
                      {leadStartPrice &&
                        !leadStartPrice.isOnRequest &&
                        leadStartPrice.amount !== null && (
                          <span className="ml-1.5 text-xs text-slate">
                            {getPricingBasisLabel(leadStartPrice.basis, locale)}
                          </span>
                        )}
                    </div>

                    <LocaleLink
                      href={`/tours/${leadFeatured.slug}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "md",
                        className: "min-h-[44px] w-full sm:w-auto",
                      })}
                    >
                      <span>{messages.tourCard.viewDetails}</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                    </LocaleLink>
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

      {/* 4. POPULAR EXCURSIONS BY ACTIVE DEPARTURE CITY */}
      <section className="overflow-x-clip border-b border-sand bg-linen py-10 sm:py-16 lg:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <HomePopularExcursions tours={allTours} />
        </div>
      </section>

      {/* 5. STANDARD & VIP EXPERIENCES + CURATED COLLECTIONS */}
      <section className="overflow-x-clip border-b border-sand bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
                <Sparkles className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                <span>{messages.home.vipSection.eyebrow}</span>
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                {messages.home.vipSection.title}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate leading-relaxed">
                {messages.home.vipSection.subtitle}
              </p>

              <div className="mt-5 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <LocaleLink
                  href="/vip"
                  className={buttonVariants({
                    variant: "primary",
                    size: "md",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>{messages.home.vipSection.ctaExploreVip}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </LocaleLink>
                <LocaleLink
                  href="/build-your-trip?tab=quote"
                  className={buttonVariants({
                    variant: "outline",
                    size: "md",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>{messages.home.vipSection.ctaRequestVip}</span>
                </LocaleLink>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-[4px] border border-sand bg-linen p-5 sm:p-6">
                <Badge tone="mediterranean">
                  {messages.terminology.standardOption}
                </Badge>
                <h3 className="mt-3 font-serif text-xl font-medium text-charcoal">
                  {messages.home.vipSection.standardTitle}
                </h3>
                <p className="mt-2 text-sm text-charcoal/80 leading-relaxed">
                  {messages.home.vipSection.standardBody}
                </p>
                <div className="mt-4 pt-3 border-t border-sand">
                  <LocaleLink
                    href="/tours?format=group"
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-xs font-semibold text-mediterranean hover:text-terracotta"
                  >
                    <span>
                      {isPl
                        ? "Zobacz wycieczki standardowe"
                        : "Browse Standard Experiences"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </LocaleLink>
                </div>
              </div>

              <div className="rounded-[4px] border border-terracotta/40 bg-linen p-5 sm:p-6">
                <Badge tone="terracotta">
                  {messages.terminology.vipOption}
                </Badge>
                <h3 className="mt-3 font-serif text-xl font-medium text-charcoal">
                  {messages.home.vipSection.vipTitle}
                </h3>
                <p className="mt-2 text-sm text-charcoal/80 leading-relaxed">
                  {messages.home.vipSection.vipBody}
                </p>
                <div className="mt-4 pt-3 border-t border-sand">
                  <LocaleLink
                    href="/collections/the-vip-collection"
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
                  >
                    <span>
                      {vipCollection?.title ??
                        messages.footer.links.vipCollection}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </LocaleLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. SEASONAL & HOTEL COLLECTIONS SPOTLIGHT */}
      <section className="overflow-x-clip border-b border-sand bg-linen py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
                <Sun className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                <span>{messages.home.seasonal.eyebrow}</span>
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                {messages.home.seasonal.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                {messages.home.seasonal.subtitle}
              </p>
            </div>
            <LocaleLink
              href="/collections"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "min-h-[44px] sm:min-h-0 self-start md:self-auto",
              })}
            >
              <span>
                {messages.home.collections.viewAllCta} (
                {extendedCollections.length})
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          <div className="mt-7 sm:mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Summer in Tunisia */}
            {summerCollection && (
              <article className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory">
                <LocaleLink
                  href={`/collections/${summerCollection.slug}`}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-charcoal"
                >
                  {mediaPathMap.get(summerCollection.heroImageId) && (
                    <Image
                      src={mediaPathMap.get(summerCollection.heroImageId)!}
                      alt={
                        mediaMap[summerCollection.heroImageId]?.alt ||
                        summerCollection.title
                      }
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
                </LocaleLink>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
                  <div>
                    <h3 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                      <LocaleLink
                        href={`/collections/${summerCollection.slug}`}
                        className="transition-colors hover:text-terracotta"
                      >
                        {summerCollection.title}
                      </LocaleLink>
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-base text-charcoal/80 leading-relaxed">
                      {summerCollection.subtitle}
                    </p>
                    <p className="mt-2 text-xs text-slate">
                      {formatToursCount(summerCollection.items.length, locale)}{" "}
                      · {summerCollection.idealFor}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-sand pt-4">
                    <LocaleLink
                      href={`/collections/${summerCollection.slug}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>{messages.home.collections.viewCollectionCta}</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </LocaleLink>
                    <LocaleLink
                      href="/tours?season=summer"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>{messages.home.seasonal.exploreSummer}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </LocaleLink>
                  </div>
                </div>
              </article>
            )}

            {/* Tunisia Beyond Summer */}
            {beyondSummerCollection && (
              <article className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory">
                <LocaleLink
                  href={`/collections/${beyondSummerCollection.slug}`}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-charcoal"
                >
                  {mediaPathMap.get(beyondSummerCollection.heroImageId) && (
                    <Image
                      src={mediaPathMap.get(beyondSummerCollection.heroImageId)!}
                      alt={
                        mediaMap[beyondSummerCollection.heroImageId]?.alt ||
                        beyondSummerCollection.title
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
                </LocaleLink>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
                  <div>
                    <h3 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                      <LocaleLink
                        href={`/collections/${beyondSummerCollection.slug}`}
                        className="transition-colors hover:text-terracotta"
                      >
                        {beyondSummerCollection.title}
                      </LocaleLink>
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-base text-charcoal/80 leading-relaxed">
                      {beyondSummerCollection.subtitle}
                    </p>
                    <p className="mt-2 text-xs text-slate">
                      {formatToursCount(
                        beyondSummerCollection.items.length,
                        locale,
                      )}{" "}
                      · {beyondSummerCollection.idealFor}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-sand pt-4">
                    <LocaleLink
                      href={`/collections/${beyondSummerCollection.slug}`}
                      className={buttonVariants({
                        variant: "primary",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>{messages.home.collections.viewCollectionCta}</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </LocaleLink>
                    <LocaleLink
                      href="/tours?season=autumn"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>{messages.availability.seasonShort.autumn}</span>
                    </LocaleLink>
                    <LocaleLink
                      href="/tours?season=winter"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>{messages.availability.seasonShort.winter}</span>
                    </LocaleLink>
                    <LocaleLink
                      href="/tours?season=spring"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "min-h-[44px] sm:min-h-0",
                      })}
                    >
                      <span>{messages.availability.seasonShort.spring}</span>
                    </LocaleLink>
                  </div>
                </div>
              </article>
            )}

            {/* Perfect for Your Hotel Holiday */}
            {hotelHolidayCollection && (
              <article className="group flex flex-col justify-between rounded-[4px] border border-sand bg-ivory p-5 sm:p-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone="mediterranean">
                      {hotelHolidayCollection.durationBadge}
                    </Badge>
                    <span className="font-mono text-xs text-slate">
                      {formatToursCount(
                        hotelHolidayCollection.items.length,
                        locale,
                      )}
                    </span>
                  </div>
                  <h3 className="mt-3 font-serif text-2xl font-medium text-charcoal">
                    <LocaleLink
                      href={`/collections/${hotelHolidayCollection.slug}`}
                      className="transition-colors hover:text-terracotta"
                    >
                      {hotelHolidayCollection.title}
                    </LocaleLink>
                  </h3>
                  <p className="mt-2 text-sm text-charcoal/80 leading-relaxed">
                    {hotelHolidayCollection.subtitle}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-sand pt-4">
                  <LocaleLink
                    href={`/collections/${hotelHolidayCollection.slug}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "min-h-[44px] sm:min-h-0",
                    })}
                  >
                    <span>{messages.home.collections.viewCollectionCta}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </LocaleLink>
                </div>
              </article>
            )}

            {/* The VIP Collection */}
            {vipCollection && (
              <article className="group flex flex-col justify-between rounded-[4px] border border-terracotta/35 bg-ivory p-5 sm:p-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone="terracotta">
                      {vipCollection.durationBadge}
                    </Badge>
                    <span className="font-mono text-xs text-slate">
                      {formatToursCount(vipCollection.items.length, locale)}
                    </span>
                  </div>
                  <h3 className="mt-3 font-serif text-2xl font-medium text-charcoal">
                    <LocaleLink
                      href={`/collections/${vipCollection.slug}`}
                      className="transition-colors hover:text-terracotta"
                    >
                      {vipCollection.title}
                    </LocaleLink>
                  </h3>
                  <p className="mt-2 text-sm text-charcoal/80 leading-relaxed">
                    {vipCollection.subtitle}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-sand pt-4">
                  <LocaleLink
                    href={`/collections/${vipCollection.slug}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "min-h-[44px] sm:min-h-0",
                    })}
                  >
                    <span>{messages.home.collections.viewCollectionCta}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </LocaleLink>
                  <LocaleLink
                    href="/vip"
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
                  >
                    <span>{messages.home.vipSection.ctaExploreVip}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </LocaleLink>
                </div>
              </article>
            )}
          </div>

          <p className="mt-4 text-xs text-slate">
            {isPl
              ? "Przykładowa dostępność sezonowa — ostateczne potwierdzenie należy do lokalnego organizatora."
              : "Illustrative seasonal availability — subject to operator confirmation."}
          </p>
        </div>
      </section>

      {/* 7. EXPLORE BY DEPARTURE CITY + INTERACTIVE DISCOVERY MAP */}
      <section className="overflow-x-clip border-b border-sand bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
                {messages.home.destinations.eyebrow}
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                {messages.home.destinations.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                {isPl
                  ? `Monastir jest naszą główną bazą w Sahelu (${formatToursCount(monastirCount, locale)}), obok regularnych wyjazdów z Tunisu, Hammametu, Mahdii, Susy oraz Port El Kantaoui.`
                  : `Monastir anchors our Sahel routes with ${monastirCount} excursions, alongside dedicated departures from Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.`}
              </p>
            </div>
            <LocaleLink
              href="/destinations"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "min-h-[44px] sm:min-h-0 self-start md:self-auto",
              })}
            >
              <span>{messages.footer.links.allDepartureCities}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          <div className="mt-6 sm:mt-8">
            <DepartureHubsExplorer cities={cities} tours={allTours} />
          </div>

          <div className="mt-8 sm:mt-10">
            <HomeDiscoveryMap
              cities={cities}
              tourCountsByCity={tourCountsByCity}
            />
          </div>
        </div>
      </section>

      {/* 8. EXPERIENCE CATEGORIES */}
      <section className="overflow-x-clip border-b border-sand bg-linen py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                {messages.home.categories.eyebrow}
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                {messages.home.categories.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                {messages.home.categories.subtitle}
              </p>
            </div>
            <LocaleLink
              href="/experiences"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "min-h-[44px] sm:min-h-0 self-start md:self-auto",
              })}
            >
              <span>
                {isPl
                  ? "Porównaj wszystkie 5 kategorii"
                  : "Compare all 5 categories"}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          <div className="mt-7 sm:mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {localizedCategories.map((category) => {
              const catEditorial = categoryEditorialMap[category.slug];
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
                  <LocaleLink
                    href={`/experiences/${category.slug}`}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-charcoal"
                  >
                    <Image
                      src={catEditorial.heroImage}
                      alt={catEditorial.heroAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </LocaleLink>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-slate">
                        {formatToursCount(count, locale)}
                      </p>
                      <h3 className="mt-1 font-serif text-lg font-medium text-charcoal group-hover:text-terracotta">
                        <LocaleLink href={`/experiences/${category.slug}`}>
                          {category.name}
                        </LocaleLink>
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate leading-relaxed">
                        {category.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-sand pt-3 text-xs">
                      <LocaleLink
                        href={`/experiences/${category.slug}`}
                        className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 font-semibold text-mediterranean hover:text-terracotta"
                      >
                        <span>{messages.home.categories.exploreCategory}</span>
                        <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                      </LocaleLink>
                      <LocaleLink
                        href={`/tours?category=${category.slug}`}
                        className="inline-flex min-h-[44px] sm:min-h-0 items-center text-slate hover:text-charcoal"
                      >
                        {isPl ? "Filtruj →" : "Filter →"}
                      </LocaleLink>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. SAHARA FEATURE (<= 2 DAYS / 1 NIGHT) */}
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
                  {messages.home.saharaSpotlight.eyebrow}
                </span>
              </div>

              <h2 className="mt-4 font-serif text-[clamp(1.75rem,6vw,3rem)] font-medium leading-[1.1] text-ivory text-balance">
                {messages.home.saharaSpotlight.title}
              </h2>

              <p className="mt-3 sm:mt-4 text-[15px] sm:text-base text-ivory/85 leading-relaxed">
                {messages.home.saharaSpotlight.subtitle}
              </p>

              <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <LocaleLink
                  href="/sahara"
                  className={buttonVariants({
                    variant: "primary",
                    size: "lg",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>{messages.home.saharaSpotlight.cta}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </LocaleLink>
                <LocaleLink
                  href="/tours?category=sahara-desert"
                  className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[3px] border border-sand/40 px-5 py-3 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-charcoal"
                >
                  <span>
                    {isPl
                      ? "Filtruj wyprawy na Saharę"
                      : "Filter Sahara Tours"}
                  </span>
                </LocaleLink>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-sand/25">
                <Image
                  src="/images/hero/hero-sahara-dunes.webp"
                  alt={
                    mediaMap["hero-sahara-dunes"]?.alt ||
                    "Golden sand dunes of the Grand Erg Oriental near Douz in southern Tunisia"
                  }
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] border border-sand/25">
                <Image
                  src="/images/destinations/matmata-troglodyte-pit.webp"
                  alt={
                    mediaMap["matmata-troglodyte-pit"]?.alt ||
                    "Traditional sunken courtyard of a troglodyte cave dwelling in Matmata"
                  }
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          <div className="mt-8 sm:mt-10 -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-2 snap-x snap-mandatory scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0">
            {saharaTours.map((tour) => {
              const sp = getStartingPriceForTour(tour, "monastir", locale);
              return (
                <LocaleLink
                  key={tour.id}
                  href={`/tours/${tour.slug}`}
                  className="group flex w-[78vw] max-w-[290px] shrink-0 snap-start sm:w-auto sm:max-w-none flex-col justify-between rounded-[4px] border border-sand/25 bg-ivory/5 p-4 sm:p-5 transition-colors hover:border-terracotta hover:bg-ivory/10"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-sand">
                      <span>{tour.durationLabel}</span>
                      <span>
                        {formatStopsCount(tour.checkpoints.length, locale)}
                      </span>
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
                          ? `${messages.pricing.from} ${formatPriceEur(sp.amount, locale)}`
                          : messages.terminology.priceOnRequest}
                      </span>
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-sand transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={1.75}
                    />
                  </div>
                </LocaleLink>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. BUILD YOUR TRIP & VIP TRANSFERS CTA */}
      <section className="border-b border-sand bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:gap-8 rounded-[4px] border border-sand bg-linen p-5 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <Badge tone="mediterranean">
                {messages.home.finalCta.eyebrow}
              </Badge>
              <h2 className="mt-3 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
                {messages.home.finalCta.title}
              </h2>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-charcoal/80 leading-relaxed">
                {messages.home.finalCta.subtitle}
              </p>
              <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <LocaleLink
                  href="/build-your-trip"
                  className={buttonVariants({
                    variant: "primary",
                    size: "lg",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>{messages.home.finalCta.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </LocaleLink>
                <LocaleLink
                  href="/build-your-trip?tab=transfer"
                  className={buttonVariants({
                    variant: "outline",
                    size: "lg",
                    className: "min-h-[44px] w-full sm:w-auto",
                  })}
                >
                  <span>
                    {isPl
                      ? "Zapytanie o Transfer VIP"
                      : "VIP Transfer Enquiry"}
                  </span>
                </LocaleLink>
              </div>
            </div>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 lg:col-span-5">
              <div className="rounded-[4px] border border-sand bg-ivory p-4">
                <Users className="h-5 w-5 text-terracotta" strokeWidth={1.5} />
                <p className="mt-2.5 font-serif text-lg font-medium text-charcoal">
                  {messages.terminology.standardOrVip}
                </p>
                <p className="mt-1 text-xs text-slate leading-relaxed">
                  {isPl
                    ? "Łącz wycieczki grupowe z dedykowanymi pojazdami i łodziami VIP w stałej stawce."
                    : "Mix small-group day trips with flat-rate VIP vehicles or boats."}
                </p>
              </div>
              <div className="rounded-[4px] border border-sand bg-ivory p-4">
                <CalendarCheck
                  className="h-5 w-5 text-mediterranean"
                  strokeWidth={1.5}
                />
                <p className="mt-2.5 font-serif text-lg font-medium text-charcoal">
                  {isPl
                    ? "Kontrola terminów i sezonów"
                    : "Schedule & Season Checks"}
                </p>
                <p className="mt-1 text-xs text-slate leading-relaxed">
                  {isPl
                    ? "Planer wykrywa nakładające się dni, sezony oraz dni kursowania na bieżąco."
                    : "Flags overlapping days, seasonal closures, and weekday schedules as you plan."}
                </p>
              </div>
              <div className="min-[360px]:col-span-2 rounded-[4px] border border-sand bg-ivory p-4">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-olive">
                  <Car className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{messages.terminology.vipTransfer}</span>
                </div>
                <p className="mt-1.5 text-sm text-charcoal">
                  {isPl
                    ? `Zapytaj o Transfer VIP z lotniska do hotelu, powrotny na lotnisko lub między miastami (${messages.terminology.priceOnRequest}).`
                    : `Enquire for VIP airport-to-hotel, hotel-to-airport, or city-to-city transfers (${messages.terminology.priceOnRequest}).`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. 4-STEP PLANNING GUIDE */}
      <section className="border-b border-sand bg-linen py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-mediterranean">
              {messages.home.howItWorks.eyebrow}
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.65rem,5.5vw,2.25rem)] font-medium text-charcoal text-balance">
              {messages.home.howItWorks.title}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate leading-relaxed">
              {isPl
                ? "Każda wycieczka jasno określa miasto wyjazdu, sezonowe okno kursowania oraz zasady wyceny przed wysłaniem zgłoszenia."
                : "Every excursion clearly states its departure city, seasonal operating window, and pricing basis before you submit a request."}
            </p>
          </div>

          <ol className="mt-6 sm:mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {messages.home.howItWorks.steps.map((item) => (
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
            <span>{brandCopy.demoDisclaimer}</span>
          </p>
        </div>
      </section>

      {/* 12. FAQ & HONEST DEMO CONTACT STRIP */}
      <section className="bg-ivory py-10 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-terracotta">
                    {messages.home.faq.eyebrow}
                  </p>
                  <h2 className="mt-2 font-serif text-[clamp(1.5rem,5vw,1.875rem)] font-medium text-charcoal text-balance">
                    {messages.home.faq.title}
                  </h2>
                </div>
                <LocaleLink
                  href="/faq"
                  className={buttonVariants({
                    variant: "editorial",
                    size: "sm",
                    className: "min-h-[44px] sm:min-h-0",
                  })}
                >
                  <span>{messages.home.faq.viewAllCta}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </LocaleLink>
              </div>
              <div className="mt-5 sm:mt-6">
                <Accordion
                  items={messages.home.faq.items}
                  defaultOpenIds={["faq-cities"]}
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-[4px] border border-sand bg-linen p-5 sm:p-8">
                <div>
                  <Badge tone="olive">
                    {isPl
                      ? "Lokalny organizator w Tunezji"
                      : "Local Tunisia Operator"}
                  </Badge>
                  <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-medium text-charcoal text-balance">
                    {isPl
                      ? "Pytania o odbiór z hotelu, sezony lub wyceny VIP?"
                      : "Questions about hotel pickup, seasons, or VIP quotes?"}
                  </h2>
                  <p className="mt-2.5 text-sm text-charcoal/80 leading-relaxed">
                    {isPl
                      ? "Zapytaj o indywidualne programy rodzinne, Transfer VIP lub wyjazdy grupowe z Monastiru oraz pięciu innych miast w Tunezji."
                      : "Ask about custom family itineraries, VIP transfers, or group arrangements departing from Monastir and five other Tunisia cities."}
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
                        {brandCopy.demoContactNotice}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                  <LocaleLink
                    href="/contact"
                    className={buttonVariants({
                      variant: "secondary",
                      size: "md",
                      className: "min-h-[44px] w-full sm:w-auto",
                    })}
                  >
                    <span>
                      {isPl ? "Wyślij zapytanie (podgląd)" : "Send Preview Inquiry"}
                    </span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </LocaleLink>
                  <LocaleLink
                    href="/booking/manage"
                    className={buttonVariants({
                      variant: "outline",
                      size: "md",
                      className: "min-h-[44px] w-full sm:w-auto",
                    })}
                  >
                    <span>{messages.nav.manageBooking}</span>
                  </LocaleLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

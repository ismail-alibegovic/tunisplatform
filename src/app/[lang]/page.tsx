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
  Globe,
  Mail,
  Phone,
  Sparkles,
  Sun,
  SunMedium,
  Users,
} from "lucide-react";
import { getCategoryEditorialMap } from "@/app/[lang]/experiences/categoryEditorial";
import { DepartureHubsExplorer } from "@/components/home/DepartureHubsExplorer";
import {
  ExperienceCategoriesIndex,
  type ExperienceCategoryIndexItem,
} from "@/components/home/ExperienceCategoriesIndex";
import { HeroSearchWidget } from "@/components/home/HeroSearchWidget";
import { HomePopularExcursions } from "@/components/home/HomePopularExcursions";
import { TunisiaDiscoveryMap } from "@/components/home/TunisiaDiscoveryMap";
import { EditorialReveal } from "@/components/motion";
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
  const isPl = locale === "pl";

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

  // 1-3h & half-day excursions tailored for hotel stays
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

  const leadShortTour = shortAndHalfDayTours[0];
  const stackedShortTours = shortAndHalfDayTours.slice(1, 4);

  // Handpicked featured non-Sahara showcase
  const featuredNonSahara = allTours
    .filter((t) => t.featured && t.category !== "sahara-desert")
    .sort((a, b) => (a.featuredPriority ?? 50) - (b.featuredPriority ?? 50))
    .slice(0, 5);

  const leadFeatured = featuredNonSahara[0] ?? allTours[0];
  const secondaryFeatured = featuredNonSahara.slice(1, 3);
  const coastalRibbonTour =
    allTours.find((t) => t.slug === "kuriat-islands-sea-escape") ??
    featuredNonSahara[3];

  const saharaTours = allTours
    .filter((t) => t.category === "sahara-desert" && t.durationDays <= 2)
    .slice(0, 4);

  const summerCollection = extendedCollections.find(
    (c) => c.slug === "summer-in-tunisia",
  );
  const beyondSummerCollection = extendedCollections.find(
    (c) => c.slug === "tunisia-beyond-summer",
  );

  // 6 signature curated collections for Section 12
  const curatedCollectionSlugs = [
    "perfect-for-your-hotel-holiday",
    "short-experiences",
    "the-vip-collection",
    "best-of-monastir",
    "mediterranean-escapes",
    "into-the-sahara",
  ];
  const showcaseCollections = curatedCollectionSlugs
    .map((slug) => extendedCollections.find((c) => c.slug === slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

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

  const coastalRibbonCover = coastalRibbonTour
    ? getCoverImage(coastalRibbonTour)
    : undefined;
  const coastalRibbonPrice = coastalRibbonTour
    ? getStartingPriceForTour(coastalRibbonTour, "monastir", locale)
    : null;

  const categoryIndexItems: ExperienceCategoryIndexItem[] =
    localizedCategories.map((category) => {
      const catEditorial = categoryEditorialMap[category.slug];
      const count = allTours.filter(
        (t) =>
          t.category === category.slug ||
          t.secondaryCategories.includes(category.slug),
      ).length;
      return {
        slug: category.slug,
        name: category.name,
        shortName: category.shortName,
        description: category.description,
        eyebrow: catEditorial.eyebrow,
        heroImage: catEditorial.heroImage,
        heroAlt: catEditorial.heroAlt,
        count,
      };
    });

  const heroBadge = isPl
    ? "Tunezja · 6 miast wyjazdu na wybrzeżu i w stolicy"
    : "Tunisia · 6 Coastal & Capital Departures";
  const heroAlt =
    mediaMap["hero-monastir-ribat"]?.alt ||
    (isPl
      ? "Kamienne mury VIII-wiecznego Ribatu w Monastirze nad brzegiem Morza Śródziemnego"
      : "Stone battlements of the 8th-century Ribat of Monastir overlooking the Mediterranean seafront");

  const shortExperiencesBenefits = isPl
    ? [
        "Wypady 1–3 godziny i półdniowe: poranne zwiedzanie mediny, quady wśród gajów oliwnych lub rejs o zachodzie słońca.",
        "Odbiór spod hoteli w Monastirze, Susy, Port El Kantaoui, Hammamecie, Mahdii i Tunisie.",
        "Zaplanowane tak, by wrócić z zapasem czasu na obiad, relaks przy basenie lub kolację w hotelu.",
      ]
    : [
        "Focused 1–3 hour and half-day outings: morning heritage walks, olive-grove quad trails, or sunset sails.",
        "Convenient hotel pickups across Monastir, Sousse, Port El Kantaoui, Hammamet, Mahdia, and Tunis.",
        "Timed so you return comfortably for the pool, afternoon rest, or evening dinner at your hotel.",
      ];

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
    <div className="bg-ivory text-ink">
      {/* SECTION 2: FULL-BLEED PANORAMIC HERO (NEVER opacity:0 for instant LCP) */}
      <section className="relative flex min-h-[82svh] sm:min-h-[88svh] flex-col justify-end overflow-hidden bg-petrol-deep text-ivory">
        <div className="absolute inset-0">
          <Image
            src="/images/hero/hero-monastir-ribat.webp"
            alt={heroAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover object-[62%_38%] sm:object-center opacity-75"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-petrol-deep via-petrol/65 to-petrol-deep/35"
          />
        </div>

        <div className="relative mx-auto w-full max-w-7xl px-4 pb-12 pt-16 sm:px-6 sm:pb-20 sm:pt-28 lg:px-8 lg:pb-24">
          <div className="max-w-4xl">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-[2px] border border-aqua/35 bg-petrol-deep/80 px-3 py-1.5 backdrop-blur-xs">
              <Globe className="h-3.5 w-3.5 text-aqua" strokeWidth={1.6} />
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-ivory/95">
                {heroBadge}
              </span>
            </div>

            <h1 className="mt-5 sm:mt-6 type-display-hero text-ivory">
              {isPl ? (
                <>
                  Wykorzystaj{" "}
                  <em className="italic text-aqua">każdy dzień</em> w pełni.
                </>
              ) : (
                <>
                  Make <em className="italic text-aqua">more</em> of every day.
                </>
              )}
            </h1>

            <p className="mt-4 sm:mt-5 max-w-2xl text-[15px] sm:text-lg text-ivory/90 leading-relaxed">
              {messages.home.hero.subheadline}
            </p>

            <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <LocaleLink
                href="/tours"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "min-h-[44px] w-full sm:w-auto",
                })}
              >
                <span>
                  {isPl ? "Odkryj wycieczki" : "Explore excursions"}
                </span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </LocaleLink>
              <LocaleLink
                href="/tours?duration=short-half"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[2px] border border-ivory/45 bg-petrol-deep/65 px-6 py-3 text-sm font-semibold text-ivory transition-colors hover:border-ivory hover:bg-ivory hover:text-petrol-deep"
              >
                <span>
                  {isPl ? "Znajdź krótkie wycieczki" : "Find short experiences"}
                </span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
              </LocaleLink>
            </div>

            <p className="mt-5 font-mono text-[11px] tracking-[0.06em] text-aqua/90">
              {messages.home.hero.trustNote}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3: ANCHORED FUNCTIONAL SEARCH BAR + QUICK DURATION FILTER */}
      <section className="relative z-10 border-b border-sand bg-linen pb-8 pt-4 sm:pb-10 sm:pt-0">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="sm:-mt-10">
            <HeroSearchWidget />
          </div>

          <div
            data-testid="quick-duration-filters"
            className="mt-4 flex flex-col gap-3 border-t border-sand/80 pt-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-petrol shrink-0">
              <Clock className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              <span>{messages.home.search.quickDurationLabel}:</span>
            </div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {quickDurationLinks.map((item) => (
                <LocaleLink
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-2 whitespace-nowrap rounded-[2px] border border-sand bg-ivory px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-ink transition-colors hover:border-petrol hover:bg-petrol hover:text-ivory"
                >
                  <span>{item.label}</span>
                  <span className="font-mono text-[10px] font-normal opacity-75">
                    {item.hint}
                  </span>
                </LocaleLink>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: PROMINENT SHORT EXCURSION DISCOVERY (DEEP PETROL + IVORY SPREAD) */}
      <section
        data-testid="short-experiences-section"
        className="overflow-x-clip bg-petrol py-14 text-ivory sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end border-b border-aqua/20 pb-8 sm:pb-10">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-aqua">
                <Clock className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                <span>{messages.home.shortExperiences.eyebrow}</span>
              </p>
              <h2 className="mt-3 type-display-section text-ivory">
                {isPl ? (
                  <>
                    Odrobina przygody.{" "}
                    <em className="italic text-aqua">
                      Mnóstwo czasu na relaks.
                    </em>
                  </>
                ) : (
                  <>
                    A little adventure.{" "}
                    <em className="italic text-aqua">
                      Plenty of time to relax.
                    </em>
                  </>
                )}
              </h2>
              <p className="mt-3.5 max-w-2xl text-sm sm:text-base text-ivory/85 leading-relaxed">
                {messages.home.shortExperiences.subtitle}
              </p>
            </div>

            <div className="lg:col-span-5">
              <ul className="space-y-2.5 border-l-2 border-terracotta pl-4 text-xs sm:text-sm text-ivory/90">
                {shortExperiencesBenefits.map((note) => (
                  <li key={note} className="leading-relaxed">
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          </EditorialReveal>

          {/* Asymmetric 1 Lead + 3 Compact Editorial Spread */}
          <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {leadShortTour && (
              <article className="group flex flex-col overflow-hidden rounded-[4px] bg-ivory text-ink lg:col-span-7">
                <LocaleLink
                  href={`/tours/${leadShortTour.slug}`}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-petrol-deep"
                >
                  {getCoverImage(leadShortTour) && (
                    <Image
                      src={getCoverImage(leadShortTour)!.src}
                      alt={getCoverImage(leadShortTour)!.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}
                  <div className="absolute left-4 top-4">
                    <Badge tone="ivory" className="bg-ivory/95">
                      {formatDurationBadge(leadShortTour, locale)}
                    </Badge>
                  </div>
                </LocaleLink>
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-8">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-petrol">
                      {leadShortTour.durationLabel} ·{" "}
                      {leadShortTour.destinationRegion}
                    </p>
                    <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-normal text-ink group-hover:text-terracotta transition-colors">
                      <LocaleLink href={`/tours/${leadShortTour.slug}`}>
                        {leadShortTour.title}
                      </LocaleLink>
                    </h3>
                    <p className="mt-2 text-sm text-ink/80 leading-relaxed">
                      {leadShortTour.summary}
                    </p>
                  </div>
                  <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-sand pt-4">
                    {(() => {
                      const sp = getStartingPriceForTour(
                        leadShortTour,
                        "monastir",
                        locale,
                      );
                      return (
                        <div>
                          <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                            {sp.priceScopeLabel}
                          </span>
                          <span className="font-serif text-2xl text-ink">
                            {!sp.isOnRequest && sp.amount !== null
                              ? `${messages.pricing.from} ${formatPriceEur(sp.amount, locale)}`
                              : messages.terminology.priceOnRequest}
                          </span>
                        </div>
                      );
                    })()}
                    <LocaleLink
                      href={`/tours/${leadShortTour.slug}`}
                      className={buttonVariants({ variant: "primary", size: "md" })}
                    >
                      <span>{messages.tourCard.viewDetails}</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                    </LocaleLink>
                  </div>
                </div>
              </article>
            )}

            <div className="flex flex-col justify-between gap-4 lg:col-span-5">
              {stackedShortTours.map((tour) => {
                const cover = getCoverImage(tour);
                const sp = getStartingPriceForTour(tour, "monastir", locale);
                return (
                  <article
                    key={tour.id}
                    className="group flex flex-1 gap-4 overflow-hidden rounded-[4px] bg-ivory p-3.5 text-ink transition-colors hover:bg-linen"
                  >
                    <LocaleLink
                      href={`/tours/${tour.slug}`}
                      className="relative aspect-[4/3] w-28 sm:w-32 shrink-0 overflow-hidden rounded-[2px] bg-petrol-deep"
                    >
                      {cover && (
                        <Image
                          src={cover.src}
                          alt={cover.alt}
                          fill
                          sizes="128px"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      )}
                    </LocaleLink>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-terracotta-hover">
                          {formatDurationBadge(tour, locale)} ·{" "}
                          {tour.durationLabel}
                        </p>
                        <h3 className="mt-1 font-serif text-lg sm:text-xl font-normal leading-snug text-ink group-hover:text-terracotta">
                          <LocaleLink href={`/tours/${tour.slug}`}>
                            {tour.title}
                          </LocaleLink>
                        </h3>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-sand pt-2">
                        <span className="font-serif text-base font-medium text-ink">
                          {!sp.isOnRequest && sp.amount !== null
                            ? `${messages.pricing.from} ${formatPriceEur(sp.amount, locale)}`
                            : messages.terminology.priceOnRequest}
                        </span>
                        <LocaleLink
                          href={`/tours/${tour.slug}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-petrol hover:text-terracotta"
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
          </div>

          <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
            <LocaleLink
              href="/tours?duration=short"
              className={buttonVariants({
                variant: "primary",
                size: "md",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              <span>
                {isPl ? "Wycieczki 1–3 godziny" : "Browse 1–3h experiences"}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
            <LocaleLink
              href="/collections/short-experiences"
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[2px] border border-aqua/40 px-5 py-2.5 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-petrol-deep"
            >
              <span>{messages.home.shortExperiences.cta}</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
            <LocaleLink
              href="/collections/perfect-for-your-hotel-holiday"
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold text-aqua hover:text-ivory"
            >
              <span>{messages.home.shortExperiences.viewCollectionCta}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>
        </div>
      </section>

      {/* SECTION 5: HANDPICKED EXPERIENCES (ASYMMETRIC MAGAZINE + PANORAMIC RIBBON + HUB SWITCHER) */}
      <section className="overflow-x-clip border-b border-sand bg-ivory py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 border-b border-sand pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                {messages.home.featured.eyebrow}
              </p>
              <h2 className="mt-2 type-display-section text-ink">
                {messages.home.featured.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                {messages.home.featured.subtitle}
              </p>
            </div>
            <LocaleLink
              href="/tours"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "self-start md:self-auto",
              })}
            >
              <span>
                {messages.home.featured.viewAllCta} ({allTours.length})
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          {leadFeatured && (
            <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <article className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-linen/50 lg:col-span-7">
                <LocaleLink
                  href={`/tours/${leadFeatured.slug}`}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-petrol-deep"
                >
                  {leadCover && (
                    <Image
                      src={leadCover.src}
                      alt={leadCover.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  )}
                  <div className="absolute left-4 top-4">
                    <Badge tone="ivory" className="bg-ivory/95">
                      {getCategoryMeta(leadFeatured.category, locale)?.name ??
                        leadFeatured.category}
                    </Badge>
                  </div>
                </LocaleLink>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-8">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.1em] text-slate">
                      <span>{leadFeatured.durationLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadFeatured.destinationRegion}</span>
                    </div>

                    <LocaleLink
                      href={`/tours/${leadFeatured.slug}`}
                      className="mt-3 block"
                    >
                      <h3 className="font-serif text-2xl sm:text-4xl font-normal leading-tight text-ink transition-colors group-hover:text-terracotta text-balance">
                        {leadFeatured.title}
                      </h3>
                    </LocaleLink>

                    <p className="mt-3 text-sm sm:text-base text-ink/80 leading-relaxed">
                      {leadFeatured.summary}
                    </p>

                    <ul className="mt-5 grid grid-cols-1 gap-2 border-t border-sand pt-4 sm:grid-cols-2 text-xs sm:text-sm text-ink/85">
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
                      <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate">
                        {leadStartPrice?.priceScopeLabel ??
                          messages.pricing.lowestAcrossCities}
                      </span>
                      <span className="font-serif text-2xl text-ink">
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

              {/* Stacked Compact Editorial Pair */}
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

          {/* Panoramic Coastal Feature Ribbon */}
          {coastalRibbonTour && coastalRibbonCover && (
            <article className="mt-6 grid grid-cols-1 overflow-hidden rounded-[4px] border border-sand bg-linen lg:grid-cols-12">
              <LocaleLink
                href={`/tours/${coastalRibbonTour.slug}`}
                className="relative aspect-[16/9] lg:aspect-auto lg:min-h-[240px] lg:col-span-5 overflow-hidden bg-petrol-deep"
              >
                <Image
                  src={coastalRibbonCover.src}
                  alt={coastalRibbonCover.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </LocaleLink>
              <div className="flex flex-col justify-between gap-4 p-5 sm:p-8 lg:col-span-7 lg:flex-row lg:items-center">
                <div className="max-w-xl">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-petrol">
                    {coastalRibbonTour.durationLabel} ·{" "}
                    {coastalRibbonTour.destinationRegion}
                  </p>
                  <h3 className="mt-1.5 font-serif text-2xl sm:text-3xl font-normal text-ink">
                    <LocaleLink
                      href={`/tours/${coastalRibbonTour.slug}`}
                      className="hover:text-terracotta transition-colors"
                    >
                      {coastalRibbonTour.title}
                    </LocaleLink>
                  </h3>
                  <p className="mt-2 text-sm text-ink/80 leading-relaxed">
                    {coastalRibbonTour.summary}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-start lg:items-end gap-2.5">
                  <div className="lg:text-right">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-slate">
                      {coastalRibbonPrice?.priceScopeLabel}
                    </span>
                    <span className="font-serif text-2xl text-ink">
                      {coastalRibbonPrice &&
                      !coastalRibbonPrice.isOnRequest &&
                      coastalRibbonPrice.amount !== null
                        ? `${messages.pricing.from} ${formatPriceEur(coastalRibbonPrice.amount, locale)}`
                        : messages.terminology.priceOnRequest}
                    </span>
                  </div>
                  <LocaleLink
                    href={`/tours/${coastalRibbonTour.slug}`}
                    className={buttonVariants({ variant: "petrol", size: "md" })}
                  >
                    <span>{messages.tourCard.viewDetails}</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </LocaleLink>
                </div>
              </div>
            </article>
          )}

          {/* Live Departure-City Switcher Strip */}
          <div className="mt-12 sm:mt-16">
            <HomePopularExcursions tours={allTours} />
          </div>
        </div>
      </section>

      {/* SECTION 6: EXPERIENCE CATEGORIES (01–05 NUMBERED EDITORIAL INDEX + HOVER PREVIEW) */}
      <section className="overflow-x-clip border-b border-sand bg-linen py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                {messages.home.categories.eyebrow}
              </p>
              <h2 className="mt-2 type-display-section text-ink">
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
                className: "self-start md:self-auto",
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

          <ExperienceCategoriesIndex
            items={categoryIndexItems}
            locale={locale}
            exploreLabel={messages.home.categories.exploreCategory}
          />
        </div>
      </section>

      {/* SECTION 7: INTERACTIVE BRANDED TUNISIA DEPARTURE MAP (DEEP PETROL STAGE) */}
      <section className="overflow-x-clip bg-petrol-deep py-14 text-ivory sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-aqua">
                {messages.home.destinations.discoveryEyebrow}
              </p>
              <h2 className="mt-2 type-display-section text-ivory">
                {messages.home.destinations.discoveryTitle}
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-ivory/80 leading-relaxed">
                {isPl
                  ? `Monastir jest naszą główną bazą w Sahelu (${formatToursCount(monastirCount, locale)}), obok regularnych wyjazdów z Tunisu, Hammametu, Mahdii, Susy oraz Port El Kantaoui.`
                  : `Monastir anchors our Sahel routes with ${monastirCount} excursions, alongside departures from Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.`}
              </p>
            </div>
            <LocaleLink
              href="/destinations"
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 border-b border-aqua/40 pb-1 text-sm font-semibold text-aqua transition-colors hover:border-ivory hover:text-ivory self-start md:self-auto"
            >
              <span>{messages.footer.links.allDepartureCities}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          <TunisiaDiscoveryMap
            cities={cities}
            tourCountsByCity={tourCountsByCity}
            tours={allTours}
          />
        </div>
      </section>

      {/* SECTION 8: ALL SIX DEPARTURE REGIONS (MONASTIR FLAGSHIP + 5-CITY STRIP) */}
      <section className="overflow-x-clip border-b border-sand bg-ivory py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-petrol">
                {messages.home.destinations.eyebrow}
              </p>
              <h2 className="mt-2 type-display-section text-ink">
                {messages.home.destinations.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                {messages.home.destinations.subtitle}
              </p>
            </div>
            <LocaleLink
              href="/destinations"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "self-start md:self-auto",
              })}
            >
              <span>{messages.footer.links.allDepartureCities}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          <DepartureHubsExplorer cities={cities} tours={allTours} />
        </div>
      </section>

      {/* SECTION 9: DEDICATED SAHARA STORYTELLING (FULL-BLEED PETROL NIGHT <=2 DAYS) */}
      <section className="relative overflow-x-clip bg-petrol-night py-16 text-ivory sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-[2px] border border-terracotta/50 bg-terracotta/20 px-3 py-1">
                <SunMedium
                  className="h-3.5 w-3.5 shrink-0 text-terracotta"
                  strokeWidth={1.75}
                />
                <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-ivory">
                  {messages.home.saharaSpotlight.eyebrow}
                </span>
              </div>

              <h2 className="mt-5 type-display-section text-ivory">
                {messages.home.saharaSpotlight.title}
              </h2>

              <p className="mt-4 text-[15px] sm:text-base text-ivory/85 leading-relaxed">
                {messages.home.saharaSpotlight.subtitle}
              </p>

              <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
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
                  className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-[2px] border border-aqua/40 px-5 py-3 text-sm font-semibold text-ivory transition-colors hover:bg-ivory hover:text-petrol-deep"
                >
                  <span>
                    {isPl
                      ? "Filtruj wyprawy na Saharę"
                      : "Filter Sahara Tours"}
                  </span>
                </LocaleLink>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-3 sm:gap-4 lg:col-span-6">
              <div className="relative col-span-7 aspect-[4/3] overflow-hidden rounded-[4px] border border-aqua/20">
                <Image
                  src="/images/hero/hero-sahara-dunes.webp"
                  alt={
                    mediaMap["hero-sahara-dunes"]?.alt ||
                    "Golden sand dunes of the Grand Erg Oriental near Douz in southern Tunisia"
                  }
                  fill
                  sizes="(max-width: 1024px) 60vw, 30vw"
                  className="object-cover"
                />
              </div>
              <div className="col-span-5 flex flex-col gap-3 sm:gap-4">
                <div className="relative flex-1 overflow-hidden rounded-[4px] border border-aqua/20">
                  <Image
                    src="/images/destinations/matmata-troglodyte-pit.webp"
                    alt={
                      mediaMap["matmata-troglodyte-pit"]?.alt ||
                      "Traditional sunken courtyard of a troglodyte cave dwelling in Matmata"
                    }
                    fill
                    sizes="(max-width: 1024px) 40vw, 20vw"
                    className="object-cover"
                  />
                </div>
                <div className="relative flex-1 overflow-hidden rounded-[4px] border border-aqua/20">
                  <Image
                    src="/images/destinations/ksar-ghilane-oasis.webp"
                    alt={
                      mediaMap["ksar-ghilane-oasis"]?.alt ||
                      "Warm palm oasis lagoon at Ksar Ghilane in the Tunisian Sahara"
                    }
                    fill
                    sizes="(max-width: 1024px) 40vw, 20vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {saharaTours.map((tour) => {
              const sp = getStartingPriceForTour(tour, "monastir", locale);
              return (
                <LocaleLink
                  key={tour.id}
                  href={`/tours/${tour.slug}`}
                  className="group flex flex-col justify-between rounded-[4px] border border-aqua/20 bg-petrol/45 p-5 transition-colors hover:border-terracotta hover:bg-petrol/80"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-aqua">
                      <span>{tour.durationLabel}</span>
                      <span>
                        {formatStopsCount(tour.checkpoints.length, locale)}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-serif text-xl font-normal text-ivory group-hover:text-aqua transition-colors">
                      {tour.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs text-ivory/75 leading-relaxed">
                      {tour.subtitle}
                    </p>
                  </div>

                  <div className="mt-5 flex items-end justify-between gap-2 border-t border-aqua/15 pt-3">
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-aqua/80">
                        {sp.priceScopeLabel}
                      </span>
                      <span className="font-serif text-lg text-ivory">
                        {!sp.isOnRequest && sp.amount !== null
                          ? `${messages.pricing.from} ${formatPriceEur(sp.amount, locale)}`
                          : messages.terminology.priceOnRequest}
                      </span>
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-aqua transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={1.75}
                    />
                  </div>
                </LocaleLink>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 10: VIP EXPERIENCES (HIGH-CONTRAST LIMESTONE & DEEP PETROL DIPTYCH) */}
      <section className="overflow-x-clip border-b border-sand bg-linen py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-petrol">
                <Sparkles
                  className="h-3.5 w-3.5 text-terracotta"
                  strokeWidth={1.75}
                />
                <span>{messages.home.vipSection.eyebrow}</span>
              </p>
              <h2 className="mt-3 type-display-section text-ink">
                {isPl ? (
                  <>
                    Twoja podróż.{" "}
                    <em className="italic text-petrol">Na Twoich zasadach.</em>
                  </>
                ) : (
                  <>
                    Your journey.{" "}
                    <em className="italic text-petrol">Your way.</em>
                  </>
                )}
              </h2>
              <p className="mt-3.5 text-sm sm:text-base text-ink/80 leading-relaxed">
                {messages.home.vipSection.subtitle}
              </p>

              <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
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
                  href="/collections/the-vip-collection"
                  className={buttonVariants({
                    variant: "outline",
                    size: "md",
                    className: "min-h-[44px] w-full sm:w-auto bg-ivory",
                  })}
                >
                  <span>{messages.footer.links.vipCollection}</span>
                </LocaleLink>
              </div>
            </div>

            {/* Limestone vs Deep Petrol Diptych */}
            <div className="grid grid-cols-1 overflow-hidden rounded-[4px] border border-sand sm:grid-cols-2 lg:col-span-7">
              <div className="flex flex-col justify-between bg-ivory p-6 sm:p-8">
                <div>
                  <Badge tone="mediterranean">
                    {messages.terminology.standardOption}
                  </Badge>
                  <h3 className="mt-4 font-serif text-2xl font-normal text-ink">
                    {messages.home.vipSection.standardTitle}
                  </h3>
                  <p className="mt-2.5 text-sm text-ink/80 leading-relaxed">
                    {messages.home.vipSection.standardBody}
                  </p>
                </div>
                <div className="mt-6 border-t border-sand pt-4">
                  <LocaleLink
                    href="/tours?format=group"
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-semibold text-petrol hover:text-terracotta"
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

              <div className="flex flex-col justify-between bg-petrol p-6 text-ivory sm:p-8">
                <div>
                  <span className="inline-flex items-center rounded-[2px] border border-aqua/40 bg-petrol-deep/70 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-aqua">
                    {messages.terminology.vipOption}
                  </span>
                  <h3 className="mt-4 font-serif text-2xl font-normal text-ivory">
                    {messages.home.vipSection.vipTitle}
                  </h3>
                  <p className="mt-2.5 text-sm text-ivory/85 leading-relaxed">
                    {messages.home.vipSection.vipBody}
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-aqua/20 pt-4">
                  <LocaleLink
                    href="/vip"
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-semibold text-aqua hover:text-ivory"
                  >
                    <span>{messages.home.vipSection.ctaExploreVip}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </LocaleLink>
                  <LocaleLink
                    href="/build-your-trip?tab=quote"
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta hover:underline"
                  >
                    <span>{messages.home.vipSection.ctaRequestVip}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </LocaleLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 11: SEASONAL EXPERIENCES (50/50 EDITORIAL SPLIT) */}
      <section className="overflow-x-clip border-b border-sand bg-ivory py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 border-b border-sand pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-petrol">
                <Sun
                  className="h-3.5 w-3.5 text-terracotta"
                  strokeWidth={1.75}
                />
                <span>{messages.home.seasonal.eyebrow}</span>
              </p>
              <h2 className="mt-2 type-display-section text-ink">
                {messages.home.seasonal.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                {messages.home.seasonal.subtitle}
              </p>
            </div>
            <p className="font-mono text-[11px] text-slate">
              {isPl
                ? "Orientacyjna dostępność sezonowa · Jun–Aug vs Sep–May"
                : "Illustrative seasonal calendar · Jun–Aug vs Sep–May"}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-10">
            {/* Summer in Tunisia */}
            {summerCollection && (
              <article className="group flex flex-col">
                <LocaleLink
                  href={`/tours?season=summer`}
                  className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-petrol-deep"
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
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}
                </LocaleLink>
                <div className="mt-5 flex flex-1 flex-col justify-between border-t border-sand pt-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="terracotta">
                        {summerCollection.durationBadge}
                      </Badge>
                      <span className="font-mono text-xs text-slate">
                        {formatToursCount(summerCollection.items.length, locale)}
                      </span>
                    </div>
                    <h3 className="mt-3 font-serif text-3xl font-normal text-ink">
                      {summerCollection.title}
                    </h3>
                    <p className="mt-2 text-sm sm:text-base text-ink/80 leading-relaxed">
                      {messages.home.seasonal.summerSubtitle}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <LocaleLink
                      href="/tours?season=summer"
                      className={buttonVariants({
                        variant: "primary",
                        size: "md",
                      })}
                    >
                      <span>{messages.home.seasonal.exploreSummer}</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </LocaleLink>
                    <LocaleLink
                      href={`/collections/${summerCollection.slug}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "md",
                      })}
                    >
                      <span>{messages.home.collections.viewCollectionCta}</span>
                    </LocaleLink>
                  </div>
                </div>
              </article>
            )}

            {/* Tunisia Beyond Summer */}
            {beyondSummerCollection && (
              <article className="group flex flex-col">
                <LocaleLink
                  href="/tours?season=autumn"
                  className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-petrol-deep"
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
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}
                </LocaleLink>
                <div className="mt-5 flex flex-1 flex-col justify-between border-t border-sand pt-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="olive">
                        {beyondSummerCollection.durationBadge}
                      </Badge>
                      <span className="font-mono text-xs text-slate">
                        {formatToursCount(
                          beyondSummerCollection.items.length,
                          locale,
                        )}
                      </span>
                    </div>
                    <h3 className="mt-3 font-serif text-3xl font-normal text-ink">
                      {beyondSummerCollection.title}
                    </h3>
                    <p className="mt-2 text-sm sm:text-base text-ink/80 leading-relaxed">
                      {messages.home.seasonal.offSeasonSubtitle}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <LocaleLink
                      href="/tours?season=autumn"
                      className={buttonVariants({
                        variant: "petrol",
                        size: "md",
                      })}
                    >
                      <span>{messages.availability.seasonShort.autumn}</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                    </LocaleLink>
                    <LocaleLink
                      href="/tours?season=winter"
                      className={buttonVariants({
                        variant: "outline",
                        size: "md",
                      })}
                    >
                      <span>{messages.availability.seasonShort.winter}</span>
                    </LocaleLink>
                    <LocaleLink
                      href="/tours?season=spring"
                      className={buttonVariants({
                        variant: "outline",
                        size: "md",
                      })}
                    >
                      <span>{messages.availability.seasonShort.spring}</span>
                    </LocaleLink>
                    <LocaleLink
                      href={`/collections/${beyondSummerCollection.slug}`}
                      className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 px-2 text-xs font-semibold text-petrol hover:text-terracotta"
                    >
                      <span>{messages.home.collections.viewCollectionCta}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </LocaleLink>
                  </div>
                </div>
              </article>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 12: CURATED COLLECTIONS (MAGAZINE COVER SHOWCASE) */}
      <section className="overflow-x-clip border-b border-sand bg-linen py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 border-b border-sand pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                {messages.home.collections.eyebrow}
              </p>
              <h2 className="mt-2 type-display-section text-ink">
                {messages.home.collections.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate leading-relaxed">
                {messages.home.collections.subtitle}
              </p>
            </div>
            <LocaleLink
              href="/collections"
              className={buttonVariants({
                variant: "editorial",
                size: "md",
                className: "self-start md:self-auto",
              })}
            >
              <span>
                {messages.home.collections.viewAllCta} (
                {extendedCollections.length})
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </LocaleLink>
          </div>

          {/* Asymmetric Magazine Covers: 2 Large Lead Covers + 4 Architectural Covers */}
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-12">
            {showcaseCollections.slice(0, 2).map((col, idx) => {
              const imgSrc = mediaPathMap.get(col.heroImageId);
              const imgAlt = mediaMap[col.heroImageId]?.alt || col.title;
              return (
                <LocaleLink
                  key={col.slug}
                  href={`/collections/${col.slug}`}
                  className="group relative flex min-h-[300px] sm:min-h-[340px] flex-col justify-end overflow-hidden rounded-[4px] bg-petrol-deep p-6 text-ivory md:col-span-6"
                >
                  {imgSrc && (
                    <Image
                      src={imgSrc}
                      alt={imgAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover opacity-75 transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-petrol-deep via-petrol-deep/55 to-transparent" />
                  <div className="relative z-10">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-aqua">
                      0{idx + 1} · {col.durationBadge} ·{" "}
                      {formatToursCount(col.items.length, locale)}
                    </p>
                    <h3 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-ivory">
                      {col.title}
                    </h3>
                    <p className="mt-2 max-w-md text-sm text-ivory/85 leading-relaxed">
                      {col.subtitle}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-aqua group-hover:text-ivory">
                      <span>{messages.home.collections.viewCollectionCta}</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                  </div>
                </LocaleLink>
              );
            })}

            {showcaseCollections.slice(2, 6).map((col, idx) => {
              const imgSrc = mediaPathMap.get(col.heroImageId);
              const imgAlt = mediaMap[col.heroImageId]?.alt || col.title;
              return (
                <LocaleLink
                  key={col.slug}
                  href={`/collections/${col.slug}`}
                  className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory md:col-span-6 lg:col-span-3"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-petrol-deep">
                    {imgSrc && (
                      <Image
                        src={imgSrc}
                        alt={imgAlt}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-petrol">
                        0{idx + 3} · {formatToursCount(col.items.length, locale)}
                      </p>
                      <h3 className="mt-1.5 font-serif text-xl font-normal text-ink group-hover:text-terracotta transition-colors">
                        {col.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate leading-relaxed">
                        {col.subtitle}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 border-t border-sand pt-3 text-xs font-semibold text-petrol group-hover:text-terracotta">
                      <span>{messages.home.collections.viewCollectionCta}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                  </div>
                </LocaleLink>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 13: PERSONALIZED TRIP BUILDER & VIP TRANSFERS */}
      <section className="border-b border-sand bg-ivory py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 rounded-[4px] border border-sand bg-linen p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <Badge tone="petrol">{messages.home.finalCta.eyebrow}</Badge>
              <h2 className="mt-3 type-display-section text-ink">
                {messages.home.finalCta.title}
              </h2>
              <p className="mt-3 max-w-2xl text-sm sm:text-base text-ink/80 leading-relaxed">
                {messages.home.finalCta.subtitle}
              </p>
              <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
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
                    className: "min-h-[44px] w-full sm:w-auto bg-ivory",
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

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3.5 lg:col-span-5">
              <div className="rounded-[4px] border border-sand bg-ivory p-4 sm:p-5">
                <Users className="h-5 w-5 text-terracotta" strokeWidth={1.5} />
                <p className="mt-2.5 font-serif text-xl text-ink">
                  {messages.terminology.standardOrVip}
                </p>
                <p className="mt-1 text-xs text-slate leading-relaxed">
                  {isPl
                    ? "Łącz wycieczki grupowe z dedykowanymi pojazdami i łodziami VIP w stałej stawce."
                    : "Mix small-group day trips with flat-rate VIP vehicles or boats."}
                </p>
              </div>
              <div className="rounded-[4px] border border-sand bg-ivory p-4 sm:p-5">
                <CalendarCheck
                  className="h-5 w-5 text-petrol"
                  strokeWidth={1.5}
                />
                <p className="mt-2.5 font-serif text-xl text-ink">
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
              <div className="min-[360px]:col-span-2 rounded-[4px] border border-sand bg-ivory p-4 sm:p-5">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-petrol">
                  <Car className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{messages.terminology.vipTransfer}</span>
                </div>
                <p className="mt-1.5 text-sm text-ink">
                  {isPl
                    ? `Zapytaj o Transfer VIP z lotniska do hotelu, powrotny na lotnisko lub między miastami (${messages.terminology.priceOnRequest}).`
                    : `Enquire for VIP airport-to-hotel, hotel-to-airport, or city-to-city transfers (${messages.terminology.priceOnRequest}).`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 14: HOTEL HOLIDAY POSITIONING (EXPRESSIVE EDITORIAL MANIFESTO) */}
      <section className="bg-petrol py-16 text-ivory sm:py-24">
        <EditorialReveal className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-aqua">
            {messages.home.manifesto.eyebrow}
          </p>
          <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,3.75rem)] font-normal leading-[1.08] text-ivory">
            {messages.home.manifesto.title}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg text-ivory/85 leading-relaxed">
            {messages.home.manifesto.body}
          </p>
          <p className="mt-7 inline-block border-y border-aqua/30 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-aqua">
            {messages.home.manifesto.highlight}
          </p>
        </EditorialReveal>
      </section>

      {/* SECTION 15: BOOKING GUIDANCE (01–04 HAIRLINE PROGRESSION) */}
      <section className="border-b border-sand bg-ivory py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-petrol">
              {messages.home.howItWorks.eyebrow}
            </p>
            <h2 className="mt-2 type-display-section text-ink">
              {messages.home.howItWorks.title}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate leading-relaxed">
              {isPl
                ? "Każda wycieczka jasno określa miasto wyjazdu, sezonowe okno kursowania oraz zasady wyceny przed wysłaniem zgłoszenia."
                : "Every excursion clearly states its departure city, seasonal operating window, and pricing basis before you submit a request."}
            </p>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {messages.home.howItWorks.steps.map((item) => (
              <li
                key={item.step}
                className="flex flex-col border-t-2 border-sand pt-5"
              >
                <span className="font-mono text-sm font-medium tracking-[0.1em] text-terracotta">
                  {item.step}
                </span>
                <h3 className="mt-3 font-serif text-xl sm:text-2xl font-normal text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate leading-relaxed">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>

          <p className="mt-10 flex items-start gap-2.5 border-t border-sand pt-5 text-xs text-slate leading-relaxed">
            <Compass
              className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
              strokeWidth={1.75}
            />
            <span>{brandCopy.demoDisclaimer}</span>
          </p>
        </div>
      </section>

      {/* SECTION 16: FAQ & HONEST SUPPORT (SPLIT EDITORIAL ACCORDION + PREVIEW NOTICE) */}
      <section className="bg-linen py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                    {messages.home.faq.eyebrow}
                  </p>
                  <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-ink text-balance">
                    {messages.home.faq.title}
                  </h2>
                </div>
                <LocaleLink
                  href="/faq"
                  className={buttonVariants({
                    variant: "editorial",
                    size: "sm",
                  })}
                >
                  <span>{messages.home.faq.viewAllCta}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </LocaleLink>
              </div>
              <div className="mt-6">
                <Accordion
                  items={messages.home.faq.items}
                  defaultOpenIds={["faq-cities"]}
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-[4px] border border-sand bg-ivory p-6 sm:p-8">
                <div>
                  <Badge tone="olive">
                    {isPl
                      ? "Lokalny organizator w Tunezji"
                      : "Local Tunisia Operator"}
                  </Badge>
                  <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-normal text-ink text-balance">
                    {isPl
                      ? "Pytania o odbiór z hotelu, sezony lub wyceny VIP?"
                      : "Questions about hotel pickup, seasons, or VIP quotes?"}
                  </h2>
                  <p className="mt-2.5 text-sm text-ink/80 leading-relaxed">
                    {isPl
                      ? "Zapytaj o indywidualne programy rodzinne, Transfer VIP lub wyjazdy grupowe z Monastiru oraz pięciu innych miast w Tunezji."
                      : "Ask about custom family itineraries, VIP transfers, or group arrangements departing from Monastir and five other Tunisia cities."}
                  </p>

                  <div className="mt-6 space-y-2 border-t border-sand pt-4 text-sm">
                    {brandConfig.hasConfiguredContact ? (
                      <>
                        {brandConfig.supportPhone && (
                          <a
                            href={`tel:${brandConfig.supportPhone.replace(/\s+/g, "")}`}
                            className="flex min-h-[44px] items-center gap-3 text-ink hover:text-terracotta"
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
                            className="flex min-h-[44px] items-center gap-3 text-ink hover:text-terracotta break-all sm:break-normal"
                          >
                            <Mail
                              className="h-4 w-4 text-petrol shrink-0"
                              strokeWidth={1.75}
                            />
                            <span>{brandConfig.supportEmail}</span>
                          </a>
                        )}
                      </>
                    ) : (
                      <p
                        data-testid="home-demo-contact-notice"
                        className="rounded-[2px] border border-sand bg-linen/60 p-3.5 text-xs text-slate leading-relaxed"
                      >
                        {brandCopy.demoContactNotice}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                  <LocaleLink
                    href="/contact"
                    className={buttonVariants({
                      variant: "petrol",
                      size: "md",
                      className: "min-h-[44px] w-full sm:w-auto",
                    })}
                  >
                    <span>
                      {isPl
                        ? "Wyślij zapytanie (podgląd)"
                        : "Send Preview Inquiry"}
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

import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { GuideCard } from "@/components/about/GuideCard";
import { RecentlyViewed } from "@/components/discover/RecentlyViewed";
import { ThemeRail } from "@/components/discover/ThemeRail";
import { Handpicked } from "@/components/home/Handpicked";
import {
  HomeHero,
  type HeroDuration,
  type HeroPhoto,
} from "@/components/home/HomeHero";
import { JourneySplit } from "@/components/home/JourneySplit";
import { SeasonPlanner } from "@/components/home/SeasonPlanner";
import { ShortDayChart } from "@/components/home/ShortDayChart";
import { TunisiaMasterMap } from "@/components/maps/TunisiaMasterMap";
import { buttonVariants } from "@/components/ui/Button";
import { DayLine } from "@/components/ui/DayLine";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getAttractions, getGuides, getMediaManifest } from "@/lib/data";
import { formatClock, getDaySpan } from "@/lib/dayline";
import { getMessages } from "@/lib/i18n";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { fill } from "@/lib/i18n/pages";
import { getSiteCopy } from "@/lib/i18n/site";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
  getLocalizedDestinations,
  getLocalizedMediaMap,
} from "@/lib/localizeData";
import { toTourIndex } from "@/lib/tourIndex";
import { toTourView, type TourView } from "@/lib/tourView";
import { cn } from "@/lib/utils";
import type { ExperienceCategorySlug, Season, Tour } from "@/types/domain";

const HERO_PHOTOS: Record<HeroDuration, { id: string; position?: string }> = {
  all: { id: "monastir-ribat-walls", position: "50% 64%" },
  "half-day": { id: "monastir-ribat-walls", position: "50% 64%" },
  "full-day": { id: "sidi-bou-said-rooftops" },
  "two-day": { id: "hero-sahara-dunes" },
};

const SEASON_PHOTOS: Record<Season, { id: string; position?: string }> = {
  spring: { id: "zaghouan-zriba-el-oulia", position: "45% 50%" },
  summer: { id: "activity-catamaran-sailing", position: "32% 50%" },
  "peak-summer": { id: "mahdia-fishing-port", position: "42% 50%" },
  autumn: { id: "douz-desert-gateway", position: "38% 50%" },
  winter: { id: "dougga-capitol-front", position: "74% 50%" },
};

const TRIP_PATHS = [
  { key: "group", href: "/tours?format=standard", photo: "kairouan-sidi-sahbi-courtyard" },
  { key: "vip", href: "/tours?format=vip", photo: "activity-private-yacht" },
  { key: "plan", href: "/build-your-trip", photo: "sidi-bou-said-streets" },
  { key: "transfer", href: "/build-your-trip?tab=transfer", photo: "hammamet-yasmine-marina" },
] as const;

const PICKS = [
  "el-jem-kairouan-monastir-heritage",
  "zriba-el-oulia-zaghouan",
  "mediterranean-catamaran-sailing",
  "tunis-medina-carthage-sidi-bou-said",
];

const CATEGORY_PHOTOS: {
  slug: ExperienceCategorySlug;
  key: "culture" | "sea" | "sahara" | "adventure" | "family";
  photoId: string;
}[] = [
  {
    slug: "cultural-historical",
    key: "culture",
    photoId: "kairouan-sidi-sahbi-courtyard",
  },
  {
    slug: "mediterranean-coastal",
    key: "sea",
    photoId: "activity-fishing-boat",
  },
  { slug: "sahara-desert", key: "sahara", photoId: "activity-desert-camp-stars" },
  {
    slug: "adventure-outdoor",
    key: "adventure",
    photoId: "activity-horseback-riding",
  },
  { slug: "family", key: "family", photoId: "friguia-park-giraffes" },
];

const COLLECTION_TILES: { slug: string; className: string }[] = [
  { slug: "perfect-for-your-hotel-holiday", className: "lg:col-span-5 lg:row-span-2" },
  { slug: "best-of-monastir", className: "lg:col-span-4" },
  { slug: "family-adventures", className: "lg:col-span-3" },
  { slug: "the-vip-collection", className: "lg:col-span-3" },
  { slug: "culinary-artisan-tunisia", className: "lg:col-span-4" },
];

const PLAN_DAYS: (string | null)[] = [
  "el-jem-monastir-day",
  null,
  "mediterranean-catamaran-sailing",
  "kairouan-half-day-discovery",
];

const VIP_EXAMPLE = "el-jem-kairouan-monastir-heritage";
const SAHARA_EXAMPLE = "two-day-sahara-express";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);
  return {
    title: { absolute: messages.meta.defaultTitle },
    description: messages.meta.defaultDescription,
    alternates: {
      canonical: `/${locale}`,
      languages: { en: "/en", pl: "/pl" },
    },
  };
}

function bySlug(tours: Tour[], slug: string): Tour {
  const tour = tours.find((t) => t.slug === slug);
  if (!tour) throw new Error(`Homepage references unknown tour "${slug}"`);
  return tour;
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const locale = lang;
  const copy = getSiteCopy(locale);
  const messages = getMessages(locale);

  const [catalog, collections, manifest, mediaText, guides, towns, places] =
    await Promise.all([
      getLocalizedCatalogService(locale),
      getLocalizedCollections(locale),
      getMediaManifest(),
      getLocalizedMediaMap(locale),
      getGuides(),
      getLocalizedDestinations(locale),
      getAttractions(),
    ]);
  const tours = catalog.getAllTours();
  const photo = (id: string) => {
    const asset = manifest.find((m) => m.id === id);
    if (!asset) throw new Error(`Unknown photo "${id}"`);
    return { src: asset.path, alt: mediaText[id]?.alt ?? asset.alt };
  };
  const view = (slug: string): TourView => toTourView(bySlug(tours, slug));

  const heroPhotos = Object.fromEntries(
    Object.entries(HERO_PHOTOS).map(([key, { id, position }]) => [
      key,
      { src: photo(id).src, position } satisfies HeroPhoto,
    ]),
  ) as Record<HeroDuration, HeroPhoto>;
  const seasonPhotos = Object.fromEntries(
    Object.entries(SEASON_PHOTOS).map(([key, { id, position }]) => [
      key,
      { src: photo(id).src, position },
    ]),
  ) as Record<Season, HeroPhoto>;
  const regions = Object.entries(getDiscoverCopy(locale).guide.regions).filter(
    ([key]) => key !== "all",
  );
  const index = toTourIndex(tours);
  const dayTours = tours
    .filter((tour) => tour.durationDays === 1)
    .map(toTourView);
  const stayZones = towns.flatMap((town) =>
    town.pickupZones.map(({ id, name, pickupWindow }) => ({
      id,
      city: town.slug,
      name,
      window: pickupWindow,
    })),
  );

  const sahara = bySlug(tours, SAHARA_EXAMPLE);
  const saharaOption =
    sahara.departureOptions.find((o) => o.citySlug === "monastir") ??
    sahara.departureOptions[0];
  const saharaStops = sahara.checkpoints.slice(1, -1);

  const vipTour = view(VIP_EXAMPLE);
  const vipPrices = vipTour.departures.monastir;

  return (
    <>
      <HomeHero tours={index} photos={heroPhotos} />

      <ThemeRail locale={locale} photo={photo} />
      <RecentlyViewed tours={index} className="page-shell pt-8 sm:pt-14" />

      <nav
        aria-label={copy.tripPaths.label}
        data-testid="home-trip-paths"
        className="page-shell pt-8 sm:pt-14"
      >
        <ul className="grid grid-cols-2 border-y border-ink/15 lg:grid-cols-4">
          {TRIP_PATHS.map(({ key, href, photo: photoId }, i) => (
            <li
              key={key}
              className={cn(
                "min-w-0 border-ink/15",
                i % 2 === 1 && "border-l",
                i === 2 && "lg:border-l",
                i > 1 && "max-lg:border-t",
              )}
            >
              <LocaleLink
                href={href}
                className={cn(
                  "group flex min-h-20 items-center gap-2 py-3 transition-colors hover:text-accent min-[360px]:gap-3 sm:gap-4 sm:px-5 sm:py-5",
                  i % 2 === 1 && "max-sm:pl-2.5 min-[360px]:max-sm:pl-3",
                )}
              >
                <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-full bg-aqua max-[359px]:h-10 max-[359px]:w-10 sm:h-14 sm:w-14">
                  <Image
                    src={photo(photoId).src}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </span>
                <span className="min-w-0 text-[15px] font-extrabold leading-[1.12] tracking-[-0.025em] sm:text-xl">
                  {copy.tripPaths[key]}
                </span>
                <ArrowUpRight
                  className="ml-auto h-5 w-5 shrink-0 text-accent max-sm:hidden"
                  aria-hidden="true"
                />
              </LocaleLink>
            </li>
          ))}
        </ul>
      </nav>

      <JourneySplit locale={locale} photo={photo} />

      <SeasonPlanner tours={index} photos={seasonPhotos} />

      <ShortDayChart tours={dayTours} zones={stayZones} />

      <TunisiaMasterMap tours={index} />

      <Handpicked tours={PICKS.map(view)} />

      {/* Categories: one long sentence you can click */}
      <section className="page-shell pb-20 sm:pb-32">
        <h2 className="text-[clamp(1.25rem,2vw,1.6rem)] leading-tight text-slate">
          <SplitTitle parts={copy.categories.title} />
        </h2>
        <ul className="mt-6 flex flex-col">
          {CATEGORY_PHOTOS.map((cat, i) => {
            const count = tours.filter(
              (t) =>
                t.category === cat.slug ||
                t.secondaryCategories.includes(cat.slug),
            ).length;
            return (
              <li
                key={cat.slug}
                className={cn(i % 2 === 1 && "sm:pl-[12%]", i === 2 && "sm:pl-[4%]")}
              >
                <LocaleLink
                  href={`/experiences/${cat.slug}`}
                  className="group inline-flex items-center gap-[0.25em] whitespace-nowrap text-[clamp(1.75rem,7.9vw,7.6rem)] font-extrabold leading-[1.08] tracking-[-0.06em] transition-colors hover:text-accent"
                >
                  {i % 2 === 1 && (
                    <CategoryPhoto src={photo(cat.photoId).src} />
                  )}
                  <span>{copy.categories[cat.key]}</span>
                  {i % 2 === 0 && (
                    <CategoryPhoto src={photo(cat.photoId).src} />
                  )}
                  <span className="self-start pt-[0.5em] text-[clamp(0.95rem,1.4vw,1.25rem)] font-bold tracking-normal text-slate tabular-nums">
                    {count}
                  </span>
                </LocaleLink>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Sahara: two days on two lines */}
      <section className="on-dark relative isolate overflow-hidden bg-petrol-deep text-ivory">
        <Image
          src={photo("hero-sahara-dunes").src}
          alt=""
          fill
          sizes="100vw"
          className="-z-20 object-cover max-sm:!h-[31rem]"
        />
        <div className="absolute inset-0 -z-10 max-sm:h-[31rem] max-sm:bg-[linear-gradient(180deg,rgba(7,61,69,0.85)_0%,rgba(7,61,69,0.4)_40%,rgba(4,42,48,0)_52%,rgba(4,42,48,0)_72%,rgba(4,42,48,1)_100%)] sm:bg-[linear-gradient(180deg,rgba(7,61,69,0.8)_0%,rgba(7,61,69,0.3)_30%,rgba(4,42,48,0)_44%,rgba(4,42,48,0)_52%,rgba(4,42,48,0.96)_76%)]" />
        <div className="page-shell flex min-h-[46rem] flex-col justify-between gap-52 py-14 sm:py-24 lg:min-h-[58rem]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <h2 className="text-[clamp(3rem,8vw,7.5rem)] leading-[0.94] tracking-[-0.06em]">
              <SplitTitle parts={copy.sahara.title} />
            </h2>
            <p className="max-w-sm text-lg font-medium leading-relaxed lg:pt-4">
              {copy.sahara.body}
            </p>
          </div>

          <div>
            <p className="mb-4 text-sm font-medium">{copy.demo.times}</p>
            <div className="grid gap-12 md:grid-cols-2 md:gap-1.5">
              {[1, 2].map((day) => (
                <SaharaDay
                  key={day}
                  day={day}
                  label={day === 1 ? copy.sahara.day1 : copy.sahara.day2}
                  departure={saharaOption.schedule.departureTime}
                  back={saharaOption.schedule.returnTime}
                  outLabel={copy.sahara.out}
                  homeLabel={copy.sahara.home}
                  stops={saharaStops
                    .filter((s) => s.day === day)
                    .map((s) => s.title)}
                />
              ))}
            </div>
            <LocaleLink
              href="/sahara"
              className={buttonVariants({ size: "lg", className: "mt-10" })}
            >
              {copy.sahara.cta} <ArrowRight className="h-5 w-5" />
            </LocaleLink>
          </div>
        </div>
      </section>

      {/* VIP: the boat, then the difference in plain numbers */}
      <section className="page-shell pt-16 sm:pt-28">
        <div className="grid gap-x-12 gap-y-5 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.vip.title} />
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-slate">
            {copy.vip.body}
          </p>
        </div>
        <div className="mt-7 sm:mt-12 lg:grid lg:grid-cols-12 lg:items-end">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] bg-petrol max-sm:-mx-3 sm:aspect-[16/10] sm:rounded-[2.25rem] lg:col-span-9 lg:col-start-1 lg:row-start-1">
            <Image
              src={photo("activity-private-yacht").src}
              alt={photo("activity-private-yacht").alt}
              fill
              sizes="(max-width: 1023px) 100vw, 66rem"
              className="object-cover object-left"
            />
          </div>
          {vipPrices?.standard && vipPrices.vip && (
            <div className="relative -mt-12 rounded-[1.75rem] bg-paper p-5 shadow-[0_28px_60px_-34px_rgba(4,42,48,0.65)] sm:mx-8 sm:p-8 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:mx-0 lg:mb-10 lg:mt-0">
              <p className="text-[15px] leading-snug text-slate">
                {copy.vip.example}:{" "}
                <LocaleLink
                  href={`/tours/${vipTour.slug}`}
                  className="font-semibold text-ink underline decoration-sand decoration-2 underline-offset-4 hover:decoration-terracotta"
                >
                  {vipTour.title}
                </LocaleLink>
                , {copy.vip.from}
              </p>
              <div className="mt-5 grid grid-cols-2 divide-x divide-sand">
                {[
                  { name: copy.vip.standard, price: vipPrices.standard, tone: "" },
                  { name: copy.vip.vip, price: vipPrices.vip, tone: "text-petrol" },
                ].map((tier, i) => (
                  <div key={tier.name} className={cn(i === 0 ? "pr-4 sm:pr-6" : "pl-4 sm:pl-6", tier.tone)}>
                    <h3 className="min-h-[2.3em] text-base leading-[1.15] sm:text-lg">
                      {tier.name}
                    </h3>
                    <p className="mt-3 text-[clamp(2.9rem,12vw,4.75rem)] font-extrabold leading-[0.9] tracking-[-0.07em] tabular-nums lg:text-[clamp(3.4rem,5vw,4.75rem)]">
                      {formatPriceEur(tier.price, locale)}
                    </p>
                    <p className="mt-2 text-sm text-slate">{copy.vip.per}</p>
                    <dl className="mt-5 space-y-1.5 border-t border-ink/10 pt-3 text-[15px]">
                      {[
                        [copy.vip.for2, 2],
                        [copy.vip.for4, 4],
                      ].map(([label, n]) => (
                        <div key={label} className="flex flex-wrap justify-between gap-x-3">
                          <dt className="text-slate">{label}</dt>
                          <dd className="font-bold tabular-nums">
                            {formatPriceEur(tier.price * Number(n), locale)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
              <LocaleLink
                href="/vip"
                className={buttonVariants({ variant: "petrol", size: "lg", className: "mt-6 w-full" })}
              >
                {copy.vip.cta} <ArrowRight className="h-5 w-5" />
              </LocaleLink>
              <p className="mt-3 text-[13px] leading-snug text-slate">
                {copy.demo.rates}. {copy.vip.note}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Collections */}
      <section className="page-shell py-16 sm:py-28">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="type-display-section max-w-4xl">
            <SplitTitle parts={copy.collections.title} />
          </h2>
          <LocaleLink
            href="/collections"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 text-[17px] font-bold text-accent"
          >
            {copy.collections.cta} <ArrowRight className="h-5 w-5" />
          </LocaleLink>
        </div>
        <ul className="rail-bleed rail-grid-sm mt-6 flex snap-x gap-3 overflow-x-auto sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible lg:auto-rows-[19rem] lg:grid-cols-12">
          {COLLECTION_TILES.map((tile) => {
            const collection = collections.find((c) => c.slug === tile.slug);
            if (!collection) return null;
            const image = photo(
              tile.slug === "best-of-monastir"
                ? "monastir-from-ribat-tower"
                : collection.heroImageId,
            );
            return (
              <li
                key={tile.slug}
                className={cn("relative min-h-72 max-sm:w-[74vw] max-sm:shrink-0 max-sm:snap-start lg:min-h-0", tile.className)}
              >
                <LocaleLink
                  href={`/collections/${tile.slug}`}
                  className="group absolute inset-0 overflow-hidden rounded-[1.5rem] bg-petrol text-ivory"
                >
                  <Image
                    src={image.src}
                    alt=""
                    fill
                    sizes="(max-width: 639px) 74vw, (max-width: 1023px) 50vw, 40vw"
                    className="object-cover transition-transform duration-[900ms] group-hover:scale-[1.04]"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-petrol-deep/85 via-petrol-deep/15 to-transparent" />
                  <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
                    <span className="text-[clamp(1.4rem,2.1vw,2rem)] font-extrabold leading-[1.02] tracking-[-0.045em]">
                      {collection.title}
                    </span>
                    <ArrowUpRight className="h-6 w-6 shrink-0" />
                  </span>
                </LocaleLink>
              </li>
            );
          })}
        </ul>
      </section>

      {/* The guide to Tunisia: the headline stands in the open sky again */}
      <section className="px-2 pb-2 sm:px-4 sm:pb-4">
        <div className="on-dark relative isolate flex min-h-[41rem] flex-col justify-between gap-10 overflow-hidden rounded-[1.75rem] bg-petrol text-ivory sm:min-h-[44rem] sm:rounded-[2.25rem] lg:min-h-[50rem]">
          <Image
            src={photo("dougga-theatre-view").src}
            alt={photo("dougga-theatre-view").alt}
            fill
            sizes="100vw"
            className="-z-20 object-cover object-[60%_50%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(7,61,69,0.82)_0%,rgba(7,61,69,0.35)_34%,rgba(7,61,69,0)_50%,rgba(4,42,48,0)_66%,rgba(4,42,48,0.94)_94%)]"
          />
          <div className="page-shell grid gap-x-12 gap-y-4 pt-10 max-sm:px-5 sm:pt-16 lg:grid-cols-[1.5fr_1fr]">
            <h2 className="type-display-section">
              <SplitTitle parts={copy.guideIntro.title} />
            </h2>
            <div className="max-w-md">
              <p className="text-lg font-medium leading-relaxed">
                {fill(copy.guideIntro.body, { count: places.length })}
              </p>
              <LocaleLink
                href="/guide"
                className={buttonVariants({ size: "lg", className: "mt-5" })}
              >
                {copy.guideIntro.cta} <ArrowRight className="h-5 w-5" />
              </LocaleLink>
            </div>
          </div>
          <ul className="page-shell rail-bleed !mx-auto flex gap-x-6 overflow-x-auto whitespace-nowrap pb-6 text-xl font-extrabold tracking-[-0.03em] max-sm:px-5 sm:flex-wrap sm:gap-x-9 sm:pb-9 sm:text-2xl">
            {regions.map(([key, label]) => (
              <li key={key}>
                <LocaleLink
                  href={`/guide#${key}`}
                  className="inline-flex min-h-11 items-center underline decoration-transparent decoration-2 underline-offset-[7px] transition-colors hover:decoration-terracotta"
                >
                  {label}
                </LocaleLink>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Team and guides */}
      <section>
        <div className="page-shell grid gap-x-20 gap-y-12 py-16 sm:py-28 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h2>
              <span className="block text-[clamp(7.5rem,23vw,19rem)] font-extrabold leading-[0.74] tracking-[-0.09em] text-accent">
                {copy.team.big}
              </span>
              <em className="mt-[0.35em] block text-[clamp(2.4rem,5vw,4.6rem)] leading-none">
                {copy.team.title}
              </em>
            </h2>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-slate">
              {copy.team.lead}
            </p>
            <LocaleLink
              href="/about"
              className="mt-5 inline-flex min-h-11 items-center gap-2 font-bold text-accent"
            >
              {copy.team.cta} <ArrowRight className="h-5 w-5" />
            </LocaleLink>
          </div>
          <div className="lg:pt-4">
            <h3 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-none">
              {copy.team.guides}
            </h3>
            <ul className="mt-5 divide-y divide-ink/15 border-y border-ink/15">
              {guides.map((guide) => (
                <li key={guide.id} className="py-5">
                  <GuideCard guide={guide} locale={locale} />
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-relaxed text-slate">
              {copy.team.note}
            </p>
          </div>
        </div>
      </section>

      {/* Trip builder */}
      <section className="bg-linen">
        <div className="page-shell grid gap-10 py-16 sm:py-28 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-20">
        <div>
          <h2 className="type-display-section">
            <SplitTitle parts={copy.planner.title} />
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-slate">
            {copy.planner.body}
          </p>
          <LocaleLink
            href="/build-your-trip"
            className={buttonVariants({ size: "lg", className: "mt-8" })}
          >
            {copy.planner.cta} <ArrowRight className="h-5 w-5" />
          </LocaleLink>
        </div>
        <div>
          <p className="text-[15px] text-slate">{copy.planner.sampleTitle}</p>
          <ol className="mt-3 border-t border-ink/15">
            {PLAN_DAYS.map((slug, i) => {
              const tour = slug ? view(slug) : null;
              const dep = tour?.departures.monastir;
              return (
                <li
                  key={i}
                  className="grid grid-cols-[3.25rem_1fr] items-center gap-x-4 border-b border-ink/15 py-4 sm:grid-cols-[4.5rem_6rem_1fr] sm:gap-x-6"
                >
                  <p className="leading-none">
                    <span className="block text-[13px] text-slate">
                      {copy.planner.day}
                    </span>
                    <span className="text-[2.5rem] font-extrabold tracking-[-0.06em]">
                      {i + 1}
                    </span>
                  </p>
                  {tour && dep ? (
                    <>
                      <span className="relative hidden aspect-square overflow-hidden rounded-2xl sm:block">
                        <Image
                          src={tour.image.src}
                          alt=""
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      </span>
                      <div>
                        <p className="text-lg font-bold leading-tight tracking-[-0.02em]">
                          {tour.title}
                        </p>
                        <DayLine
                          className="mt-3"
                          departure={dep.out}
                          back={dep.back}
                          locale={locale}
                          note={false}
                        />
                      </div>
                    </>
                  ) : (
                    <p className="font-serif text-2xl italic text-slate sm:col-span-2">
                      {copy.planner.rest}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-[13px] text-slate">{copy.demo.times}</p>
        </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="page-shell grid gap-10 py-16 sm:py-28 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
        <div className="arch relative hidden aspect-[3/4] self-start lg:block">
          <Image
            src={photo("sidi-bou-said-door").src}
            alt={photo("sidi-bou-said-door").alt}
            fill
            sizes="33vw"
            className="object-cover"
          />
        </div>
        <div>
          <h2 className="type-display-section">
            <SplitTitle parts={copy.faq.title} />
          </h2>
          <div className="mt-6 border-t border-ink/15">
            {copy.faq.items.map((item, i) => (
              <details
                key={item.q}
                name="home-faq"
                open={i === 0}
                className="group border-b border-ink/15"
              >
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-bold leading-tight tracking-[-0.02em] sm:text-xl [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Plus
                    aria-hidden="true"
                    className="h-6 w-6 shrink-0 transition-transform duration-200 group-open:rotate-45"
                  />
                </summary>
                <p className="max-w-2xl pb-6 text-[17px] leading-relaxed text-slate">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
          <LocaleLink
            href="/faq"
            className="mt-6 inline-flex min-h-11 items-center gap-2 font-bold text-accent"
          >
            {copy.faq.cta} <ArrowRight className="h-5 w-5" />
          </LocaleLink>
        </div>
      </section>

      {/* Contact */}
      <section className="bg-terracotta text-petrol-deep">
        <div className="page-shell flex flex-col gap-8 py-14 sm:py-20 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="max-w-4xl text-[clamp(2.6rem,6.2vw,5.75rem)] leading-[0.94] tracking-[-0.06em]">
            <SplitTitle parts={copy.contact.title} />
          </h2>
          <div className="max-w-sm shrink-0">
            <p className="text-lg font-semibold leading-relaxed">
              {copy.contact.body}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <LocaleLink
                href="/contact"
                className={buttonVariants({ variant: "petrol", size: "lg" })}
              >
                {copy.contact.cta}
              </LocaleLink>
              <LocaleLink
                href="/booking/manage"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className:
                    "border-petrol-deep text-petrol-deep hover:border-petrol-deep hover:bg-petrol-deep hover:text-ivory",
                })}
              >
                {messages.nav.manageBooking}
              </LocaleLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function CategoryPhoto({ src }: { src: string }) {
  return (
    <span className="relative inline-block h-[0.72em] w-[1.5em] shrink-0 overflow-hidden rounded-full bg-linen transition-[width] duration-500 ease-out group-hover:w-[2.4em]">
      <Image
        src={src}
        alt=""
        fill
        sizes="320px"
        className="object-cover"
      />
    </span>
  );
}

function SaharaDay({
  day,
  label,
  departure,
  back,
  outLabel,
  homeLabel,
  stops,
}: {
  day: number;
  label: string;
  departure: string;
  back: string;
  outLabel: string;
  homeLabel: string;
  stops: string[];
}) {
  const span = getDaySpan(departure, back);
  const start = span?.left ?? 0;
  const end = span ? span.left + span.width : 100;
  return (
    <div>
      <p className="text-[clamp(1.6rem,2.6vw,2.4rem)] font-extrabold leading-none tracking-[-0.045em]">
        {label}
      </p>
      <div aria-hidden="true" className="relative mt-5 h-3 rounded-full bg-ivory/25">
        <span
          className="absolute inset-y-0 rounded-full bg-terracotta"
          style={
            day === 1 ? { left: `${start}%`, right: 0 } : { left: 0, width: `${end}%` }
          }
        />
      </div>
      <ul className="mt-4 space-y-1 pr-6 text-[17px] font-medium leading-snug">
        {day === 1 && (
          <li className="tabular-nums">
            {outLabel} {formatClock(departure)}
          </li>
        )}
        {stops.map((stop) => (
          <li key={stop}>{stop}</li>
        ))}
        {day === 2 && (
          <li className="tabular-nums">
            {homeLabel} {formatClock(back)}
          </li>
        )}
      </ul>
    </div>
  );
}

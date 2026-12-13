import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { GuideCard } from "@/components/about/GuideCard";
import { Handpicked } from "@/components/home/Handpicked";
import {
  HomeHero,
  type HeroDuration,
  type HeroExample,
} from "@/components/home/HomeHero";
import { ShortDayChart } from "@/components/home/ShortDayChart";
import { SummerArches } from "@/components/home/SummerArches";
import {
  TunisiaDiscoveryMap,
  type TownOnMap,
} from "@/components/home/TunisiaDiscoveryMap";
import { buttonVariants } from "@/components/ui/Button";
import { DayLine } from "@/components/ui/DayLine";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { getGuides, getMediaManifest } from "@/lib/data";
import { formatClock, getDaySpan } from "@/lib/dayline";
import { getMessages } from "@/lib/i18n";
import { formatPriceEur, formatToursCount } from "@/lib/i18n/formatting";
import { getSiteCopy } from "@/lib/i18n/site";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
  getLocalizedMediaMap,
} from "@/lib/localizeData";
import { SUMMER_PHOTOS } from "@/lib/summer";
import { toTourView, type TourView } from "@/lib/tourView";
import { cn } from "@/lib/utils";
import type { ExperienceCategorySlug, Tour } from "@/types/domain";

const HERO_EXAMPLES: Record<
  HeroDuration,
  { slug: string; photoId: string; position?: string }
> = {
  short: {
    slug: "coastal-horseback-riding",
    photoId: "activity-horseback-riding",
  },
  "half-day": {
    slug: "monastir-ribat-medina-half-day",
    photoId: "monastir-ribat-walls",
    position: "50% 78%",
  },
  "full-day": {
    slug: "tunis-medina-carthage-sidi-bou-said",
    photoId: "sidi-bou-said-rooftops",
  },
  "two-day": {
    slug: "two-day-sahara-express",
    photoId: "hero-sahara-dunes",
  },
};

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
    photoId: "kuriat-islands-beach",
  },
  { slug: "sahara-desert", key: "sahara", photoId: "activity-desert-camp-stars" },
  {
    slug: "adventure-outdoor",
    key: "adventure",
    photoId: "activity-horseback-riding",
  },
  { slug: "family", key: "family", photoId: "friguia-park-giraffes" },
];

const TOWN_PHOTOS: Record<string, string> = {
  monastir: "monastir-ribat-walls",
  tunis: "tunis-medina-bab-el-bhar",
  hammamet: "hammamet-medina-rooftops",
  mahdia: "mahdia-fishing-port",
  sousse: "sousse-boujaffar-coast",
  "port-el-kantaoui": "port-el-kantaoui-marina",
};

const COLLECTION_TILES: { slug: string; className: string }[] = [
  { slug: "perfect-for-your-hotel-holiday", className: "lg:col-span-5 lg:row-span-2" },
  { slug: "best-of-monastir", className: "lg:col-span-4" },
  { slug: "family-adventures", className: "lg:col-span-3" },
  { slug: "the-vip-collection", className: "lg:col-span-3" },
  { slug: "through-the-centuries", className: "lg:col-span-4" },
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

  const [catalog, collections, manifest, mediaText, guides] = await Promise.all(
    [
      getLocalizedCatalogService(locale),
      getLocalizedCollections(locale),
      getMediaManifest(),
      getLocalizedMediaMap(locale),
      getGuides(),
    ],
  );
  const tours = catalog.getAllTours();
  const photo = (id: string) => {
    const asset = manifest.find((m) => m.id === id);
    if (!asset) throw new Error(`Unknown photo "${id}"`);
    return { src: asset.path, alt: mediaText[id]?.alt ?? asset.alt };
  };
  const view = (slug: string): TourView => toTourView(bySlug(tours, slug));

  const heroExamples = Object.fromEntries(
    Object.entries(HERO_EXAMPLES).map(([key, value]) => [
      key,
      {
        view: view(value.slug),
        photo: photo(value.photoId).src,
        position: value.position,
      } satisfies HeroExample,
    ]),
  ) as Record<HeroDuration, HeroExample>;

  const shortTours = tours
    .filter((t) => t.durationDays === 1 && t.durationHours <= 7)
    .map(toTourView);

  const towns: TownOnMap[] = getLocalizedDepartureHubs(locale).map((hub) => ({
    slug: hub.slug,
    name: hub.name,
    description: hub.shortDescription,
    coordinates: hub.coordinates,
    isPrimary: hub.isPrimary,
    tourCount: tours.filter((t) => t.departureCitySlugs.includes(hub.slug))
      .length,
    image: photo(TOWN_PHOTOS[hub.slug]),
  }));

  const summer = collections.find((c) => c.slug === "summer-in-tunisia");
  const summerTours = (summer?.items ?? []).map((item) => {
    const tour = view(item.tourSlug);
    const photoId = SUMMER_PHOTOS[item.tourSlug];
    return photoId ? { ...tour, image: photo(photoId) } : tour;
  });

  const sahara = bySlug(tours, SAHARA_EXAMPLE);
  const saharaOption =
    sahara.departureOptions.find((o) => o.citySlug === "monastir") ??
    sahara.departureOptions[0];
  const saharaStops = sahara.checkpoints.slice(1, -1);

  const vipTour = view(VIP_EXAMPLE);
  const vipPrices = vipTour.departures.monastir;

  return (
    <>
      <HomeHero examples={heroExamples} />

      <ShortDayChart tours={shortTours} />

      <Handpicked tours={PICKS.map(view)} />

      {/* Categories: one long sentence you can click */}
      <section className="page-shell pb-24 sm:pb-36">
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

      <TunisiaDiscoveryMap towns={towns} />

      {/* Six towns as tall doors that open on hover or focus */}
      <section className="page-shell py-20 sm:py-32">
        <h2 className="type-display-section">
          <SplitTitle parts={copy.towns.title} />
        </h2>
        <ul className="mt-10 grid grid-cols-2 gap-3 lg:flex lg:h-[34rem] lg:gap-4">
          {towns.map((town) => (
            <li
              key={town.slug}
              className="relative aspect-[3/4] transition-[flex-grow] duration-500 ease-out lg:aspect-auto lg:min-w-0 lg:flex-1 lg:first:flex-[2.2] lg:hover:flex-[2.6] lg:has-focus-visible:flex-[2.6]"
            >
              <LocaleLink
                href={`/destinations/${town.slug}`}
                className="group absolute inset-0 overflow-hidden rounded-2xl bg-petrol text-ivory lg:rounded-[1.75rem]"
              >
                <Image
                  src={town.image.src}
                  alt=""
                  fill
                  sizes="(max-width: 1023px) 50vw, 33vw"
                  className="object-cover"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-petrol-deep/90 via-petrol-deep/15 to-petrol-deep/10" />
                <span className="absolute inset-x-4 bottom-4 lg:inset-x-5 lg:bottom-5">
                  <span className="block text-[clamp(1.2rem,1.55vw,1.6rem)] font-extrabold leading-none tracking-[-0.045em]">
                    {town.name}
                  </span>
                  <span className="mt-1.5 block text-sm font-medium">
                    {formatToursCount(town.tourCount, locale)}
                  </span>
                </span>
              </LocaleLink>
            </li>
          ))}
        </ul>
      </section>

      {/* Summer */}
      <section className="overflow-hidden bg-sand/55 py-20 sm:py-28">
        <div className="page-shell">
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <h2 className="text-[clamp(3rem,8.6vw,8.5rem)] leading-[0.92] tracking-[-0.06em]">
              <SplitTitle parts={copy.summer.title} />
            </h2>
            <div>
              <p className="max-w-md text-lg leading-relaxed">
                {copy.summer.body}
              </p>
              <LocaleLink
                href="/summer"
                className={buttonVariants({ size: "lg", className: "mt-5" })}
              >
                {copy.summer.cta} <ArrowRight className="h-5 w-5" />
              </LocaleLink>
            </div>
          </div>
          <div className="mt-12 sm:mt-16">
            <SummerArches tours={summerTours} />
          </div>
        </div>
      </section>

      {/* Sahara: two days on two lines */}
      <section className="on-dark relative isolate overflow-hidden bg-petrol-deep text-ivory">
        <Image
          src={photo("hero-sahara-dunes").src}
          alt=""
          fill
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,42,48,0.35)_0%,rgba(4,42,48,0.2)_35%,rgba(4,42,48,0.94)_80%)]" />
        <div className="page-shell flex min-h-[46rem] flex-col justify-between gap-24 py-16 sm:py-24 lg:min-h-[56rem]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <h2 className="text-[clamp(3rem,8vw,7.5rem)] leading-[0.94] tracking-[-0.06em]">
              <SplitTitle parts={copy.sahara.title} />
            </h2>
            <p className="max-w-sm text-lg font-medium leading-relaxed lg:pt-4">
              {copy.sahara.body}
            </p>
          </div>

          <div>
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

      {/* VIP: the difference in plain numbers */}
      <section className="page-shell grid gap-12 py-20 sm:py-32 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <div className="flex flex-col items-start justify-between gap-8">
          <div>
            <h2 className="type-display-section">
              <SplitTitle parts={copy.vip.title} />
            </h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-slate">
              {copy.vip.body}
            </p>
          </div>
          <div>
            <LocaleLink
              href="/vip"
              className={buttonVariants({ variant: "petrol", size: "lg" })}
            >
              {copy.vip.cta} <ArrowRight className="h-5 w-5" />
            </LocaleLink>
            <p className="mt-4 text-sm text-slate">{copy.vip.note}</p>
          </div>
        </div>
        {vipPrices?.standard && vipPrices.vip && (
          <div>
            <p className="text-[15px] text-slate">
              {copy.vip.example}:{" "}
              <LocaleLink
                href={`/tours/${vipTour.slug}`}
                className="font-semibold text-ink underline decoration-sand decoration-2 underline-offset-4 hover:decoration-terracotta"
              >
                {vipTour.title}
              </LocaleLink>
              , {copy.vip.from}
            </p>
            <div className="mt-5 grid overflow-hidden rounded-[1.75rem] sm:grid-cols-2">
              {[
                {
                  name: copy.vip.standard,
                  price: vipPrices.standard,
                  tone: "bg-linen text-ink",
                },
                {
                  name: copy.vip.vip,
                  price: vipPrices.vip,
                  tone: "bg-petrol text-ivory",
                },
              ].map((tier) => (
                <div key={tier.name} className={cn("p-6 sm:p-8", tier.tone)}>
                  <h3 className="text-xl leading-tight">{tier.name}</h3>
                  <p className="mt-8 text-[clamp(4rem,8vw,7rem)] font-extrabold leading-[0.85] tracking-[-0.07em] tabular-nums">
                    {formatPriceEur(tier.price, locale)}
                  </p>
                  <p className="mt-3 font-medium">{copy.vip.per}</p>
                  <dl className="mt-8 space-y-2 border-t border-current/25 pt-4 text-[15px]">
                    {[
                      [copy.vip.for2, 2],
                      [copy.vip.for4, 4],
                    ].map(([label, n]) => (
                      <div key={label} className="flex justify-between gap-4">
                        <dt>{label}</dt>
                        <dd className="font-bold tabular-nums">
                          {formatPriceEur(tier.price * Number(n), locale)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Collections */}
      <section className="page-shell pb-20 sm:pb-32">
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
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:auto-rows-[19rem] lg:grid-cols-12">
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
                className={cn("relative min-h-72 lg:min-h-0", tile.className)}
              >
                <LocaleLink
                  href={`/collections/${tile.slug}`}
                  className="group absolute inset-0 overflow-hidden rounded-[1.5rem] bg-petrol text-ivory"
                >
                  <Image
                    src={image.src}
                    alt=""
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 40vw"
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

      {/* Team and guides */}
      <section className="on-dark bg-petrol text-ivory">
        <div className="page-shell grid gap-x-16 gap-y-14 py-20 sm:py-32 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2>
              <span className="block text-[clamp(8rem,27vw,25rem)] font-extrabold leading-[0.74] tracking-[-0.09em] text-accent">
                {copy.team.big}
              </span>
              <em className="mt-[0.35em] block text-[clamp(2.6rem,6vw,5.5rem)] leading-none">
                {copy.team.title}
              </em>
            </h2>
            <p className="mt-8 max-w-lg text-xl font-medium leading-relaxed">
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
            <ul className="mt-8 space-y-8">
              {guides.map((guide) => (
                <li key={guide.id}>
                  <GuideCard guide={guide} locale={locale} />
                </li>
              ))}
            </ul>
            <p className="mt-8 border-t border-ivory/20 pt-4 text-sm leading-relaxed text-ivory/80">
              {copy.team.note}
            </p>
          </div>
        </div>
      </section>

      {/* Trip builder */}
      <section className="page-shell grid gap-12 py-20 sm:py-32 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-20">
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
          <ol className="mt-3 border-t-2 border-ink">
            {PLAN_DAYS.map((slug, i) => {
              const tour = slug ? view(slug) : null;
              const dep = tour?.departures.monastir;
              return (
                <li
                  key={i}
                  className="grid grid-cols-[3.25rem_1fr] items-center gap-x-4 border-b border-sand py-4 sm:grid-cols-[4.5rem_6rem_1fr] sm:gap-x-6"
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
        </div>
      </section>

      {/* FAQ */}
      <section className="page-shell grid gap-10 pb-20 sm:pb-32 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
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
          <div className="mt-8 border-t-2 border-ink">
            {copy.faq.items.map((item, i) => (
              <details
                key={item.q}
                name="home-faq"
                open={i === 0}
                className="group border-b border-sand"
              >
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-xl font-bold leading-tight tracking-[-0.025em] [&::-webkit-details-marker]:hidden">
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
        <div className="page-shell flex flex-col gap-8 py-16 sm:py-24 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="max-w-4xl text-[clamp(2.8rem,7.4vw,7rem)] leading-[0.94] tracking-[-0.06em]">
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

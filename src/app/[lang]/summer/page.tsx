import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { SummerArches } from "@/components/home/SummerArches";
import { ExcursionFinder } from "@/components/tours/ExcursionFinder";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { MonthStrip } from "@/components/ui/MonthStrip";
import { DemoNote } from "@/components/ui/DemoNote";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale } from "@/config/locales";
import { getPlacesCopy } from "@/lib/i18n/places";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
} from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import { SUMMER_PHOTOS } from "@/lib/summer";
import { toTourView } from "@/lib/tourView";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const copy = getPlacesCopy(isActiveLocale(lang) ? lang : "en").summer;
  return {
    title: copy.metaTitle,
    description: copy.body,
    alternates: {
      canonical: `/${lang}/summer`,
      languages: { en: "/en/summer", pl: "/pl/summer" },
    },
    robots: { index: false, follow: false },
  };
}

export default async function SummerPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPlacesCopy(lang).summer;
  const [catalog, collections, photo] = await Promise.all([
    getLocalizedCatalogService(lang),
    getLocalizedCollections(lang),
    getPhotoLookup(lang),
  ]);
  const collection = collections.find((c) => c.slug === "summer-in-tunisia");
  const tours = (collection?.items ?? []).flatMap(
    ({ tourSlug }) => catalog.getTourBySlug(tourSlug) ?? [],
  );
  const photos = Object.fromEntries(
    Object.entries(SUMMER_PHOTOS).map(([slug, id]) => [slug, photo(id)]),
  );

  return (
    <>
      <header className="overflow-hidden bg-linen pb-14 pt-10 sm:pb-20 sm:pt-16">
        <div className="page-shell grid items-end gap-x-12 gap-y-6 lg:grid-cols-[1.7fr_1fr]">
          <div>
            <p className="text-xl font-bold tracking-[-0.03em] text-accent">
              {copy.name}
            </p>
            <h1 className="mt-3 text-[clamp(3rem,8vw,8.2rem)] leading-[0.92] tracking-[-0.06em]">
              <SplitTitle parts={copy.title} />
            </h1>
          </div>
          <div className="lg:pb-3">
            <p className="max-w-md text-lg leading-relaxed sm:text-xl">
              {copy.body}
            </p>
            <a
              href="#excursions"
              className={buttonVariants({ size: "lg", className: "mt-6" })}
            >
              {copy.cta} <ArrowRight className="h-5 w-5" />
            </a>
          </div>
        </div>
        <div className="page-shell mt-12 sm:mt-16">
          <SummerArches
            tours={tours.map((tour) => ({
              ...toTourView(tour),
              ...(photos[tour.slug] && { image: photos[tour.slug] }),
            }))}
          />
          <DemoNote locale={lang} className="mt-6" />
        </div>
      </header>

      <section
        id="excursions"
        className="page-shell scroll-mt-20 py-20 sm:py-28"
      >
        <h2 className="type-display-section">
          <SplitTitle parts={copy.listTitle} />
        </h2>
        <p className="mb-9 mt-4 max-w-xl text-lg text-slate">{copy.listBody}</p>
        <ExcursionFinder
          testId="summer"
          tours={tours}
          photos={photos}
          moreHref="/tours?season=summer"
        />
      </section>

      <section className="bg-aqua py-16 sm:py-24">
        <div className="page-shell grid gap-x-16 gap-y-12 lg:grid-cols-2">
          <div>
            <h2 className="type-display-section">
              <SplitTitle parts={copy.heatTitle} />
            </h2>
            <dl className="mt-9 border-t border-ink/15">
              {copy.heat.map(([title, body]) => (
                <div
                  key={title}
                  className="grid gap-x-6 gap-y-1 border-b border-ink/20 py-5 sm:grid-cols-[12rem_1fr]"
                >
                  <dt className="text-lg font-extrabold tracking-[-0.02em]">
                    {title}
                  </dt>
                  <dd className="leading-relaxed">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:pt-3">
            <h2 className="text-3xl leading-tight">
              <SplitTitle parts={copy.whenTitle} />
            </h2>
            <div className="mt-6 rounded-[1.5rem] bg-ivory p-5 sm:p-7">
              <MonthStrip
                locale={lang}
                months={Array.from({ length: 12 }, (_, i) => i + 1)}
                bestSeasons={["summer"]}
              />
            </div>
            <p className="mt-5 leading-relaxed">{copy.when}</p>
            <h3 className="mt-8 text-xl">{copy.packTitle}</h3>
            <p className="mt-1 leading-relaxed">{copy.pack}</p>
          </div>
        </div>
      </section>

      <section className="page-shell grid gap-6 py-20 sm:py-28 lg:grid-cols-[1.35fr_1fr]">
        <LocaleLink
          href="/experiences/mediterranean-coastal"
          className="on-dark group relative isolate flex min-h-[26rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-petrol p-7 text-ivory sm:p-10"
        >
          <Image
            src={photo("activity-fishing-boat").src}
            alt=""
            fill
            sizes="(max-width: 1023px) 100vw, 55vw"
            className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.02]"
          />
          <span className="absolute inset-0 -z-10 bg-gradient-to-t from-petrol-deep/90 via-petrol-deep/25 to-transparent" />
          <h2 className="type-display-section">
            <SplitTitle parts={copy.seaTitle} />
          </h2>
          <p className="mt-3 max-w-md text-lg">{copy.seaBody}</p>
          <span className="mt-4 inline-flex items-center gap-2 text-lg font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]">
            {copy.seaCta} <ArrowRight className="h-5 w-5" />
          </span>
        </LocaleLink>
        <LocaleLink
          href="/build-your-trip"
          className="flex min-h-[20rem] flex-col justify-between rounded-[1.75rem] bg-linen p-7 sm:p-10"
        >
          <h2 className="text-[clamp(2rem,3.4vw,3.1rem)] leading-none">
            <SplitTitle parts={copy.planTitle} />
          </h2>
          <span>
            <span className="block text-lg">{copy.planBody}</span>
            <span className="mt-4 inline-flex items-center gap-2 text-lg font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]">
              {copy.planCta} <ArrowRight className="h-5 w-5" />
            </span>
          </span>
        </LocaleLink>
      </section>
    </>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { TripBuilderClient } from "@/components/trip-builder/TripBuilderClient";
import type { BuilderAttraction } from "@/components/trip-builder/tripBuilderTypes";
import { Crumbs } from "@/components/ui/Crumbs";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getAttractions } from "@/lib/data";
import { getMessages } from "@/lib/i18n";
import { getTripBuilderCopy } from "@/lib/i18n/tripBuilderCopy";
import {
  getLocalizedCollections,
  getLocalizedDestinations,
  getLocalizedTours,
} from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const messages = getMessages(locale);

  return {
    title: messages.tripBuilder.title,
    description: messages.tripBuilder.subtitle,
    alternates: {
      canonical: `/${locale}/build-your-trip`,
      languages: {
        en: "/en/build-your-trip",
        pl: "/pl/build-your-trip",
      },
    },
    robots: { index: false, follow: false },
  };
}

export default async function BuildYourTripPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) {
    notFound();
  }
  const locale: ActiveLocale = lang;
  const messages = getMessages(locale);
  const copy = getTripBuilderCopy(locale);

  const [tours, collections, destinations, rawAttractions, photo] =
    await Promise.all([
      getLocalizedTours(locale),
      getLocalizedCollections(locale),
      getLocalizedDestinations(locale),
      getAttractions(),
      getPhotoLookup(locale),
    ]);

  const toursByAttractionId = new Map<string, string[]>();
  for (const tour of tours) {
    for (const cp of tour.checkpoints) {
      if (!cp.attractionId) continue;
      const list = toursByAttractionId.get(cp.attractionId) ?? [];
      if (!list.includes(tour.slug)) {
        list.push(tour.slug);
        toursByAttractionId.set(cp.attractionId, list);
      }
    }
  }

  const attractions: BuilderAttraction[] = rawAttractions.map((attr) => {
    const localized = locale === "pl" ? attr.pl : attr.en;
    return {
      id: attr.id,
      region: attr.region,
      category: attr.category,
      visitMinutes: attr.visitMinutes,
      accessibility: attr.accessibility,
      requirements: attr.requirements,
      name: localized.name,
      description: localized.description,
      photo: photo(attr.coverImageId),
      matchingTourSlugs: toursByAttractionId.get(attr.id) ?? [],
    };
  });

  const pickupLocations = destinations.flatMap((d) => d.pickupZones);
  const heroPhoto = photo("el-jem-exterior");

  return (
    <div className="bg-ivory">
      {/* Editorial Header */}
      <header className="border-b border-sand bg-sand/40 pb-10 pt-8 sm:pb-14 sm:pt-12">
        <div className="page-shell">
          <Crumbs
            locale={locale}
            items={[{ label: copy.crumbHome, href: "/" }]}
            current={copy.crumbCurrent}
          />

          <div className="mt-6 grid items-end gap-x-12 gap-y-8 lg:grid-cols-[1.65fr_1fr]">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-accent">
                {copy.heroEyebrow}
              </p>
              <h1 className="type-display-page mt-3 text-ink">
                <SplitTitle parts={copy.heroTitle} />
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate sm:text-xl">
                {copy.heroBody}
              </p>

              <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3 border-t border-ink/15 pt-5">
                <div className="flex items-baseline gap-2">
                  <dt className="font-display text-2xl text-ink tabular-nums">
                    {tours.length}
                  </dt>
                  <dd className="text-sm font-medium text-slate">
                    {copy.heroStats.excursions}
                  </dd>
                </div>
                <div className="flex items-baseline gap-2">
                  <dt className="font-display text-2xl text-ink tabular-nums">
                    {attractions.length}
                  </dt>
                  <dd className="text-sm font-medium text-slate">
                    {copy.heroStats.attractions}
                  </dd>
                </div>
                <div className="flex items-baseline gap-2">
                  <dt className="font-display text-2xl text-ink tabular-nums">
                    {destinations.length}
                  </dt>
                  <dd className="text-sm font-medium text-slate">
                    {copy.heroStats.cities}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="hidden lg:block">
              <div className="arch relative ml-auto aspect-[4/3] w-full max-w-md bg-linen">
                <Image
                  src={heroPhoto.src}
                  alt={heroPhoto.alt}
                  fill
                  priority
                  sizes="(max-width: 1023px) 100vw, 34vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="page-shell py-12">
            <div className="rounded-[1.5rem] border border-sand bg-linen/60 p-10 text-center text-sm font-semibold text-slate">
              {messages.common.loading}
            </div>
          </div>
        }
      >
        <TripBuilderClient
          tours={tours}
          attractions={attractions}
          collections={collections}
          departureCities={destinations}
          pickupLocations={pickupLocations}
        />
      </Suspense>
    </div>
  );
}

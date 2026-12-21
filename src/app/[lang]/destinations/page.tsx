import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { TunisiaMasterMap } from "@/components/maps/TunisiaMasterMap";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { DemoNote } from "@/components/ui/DemoNote";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { HALF_DAY_MAX_HOURS } from "@/lib/dayline";
import { formatPriceEur, formatToursCount } from "@/lib/i18n/formatting";
import { getPlacesCopy } from "@/lib/i18n/places";
import { getLocalizedCatalogService, getTownOffer } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import { getStartingPriceForTour } from "@/lib/pricing";
import { toTourIndex } from "@/lib/tourIndex";
import { TOWN_PHOTOS } from "@/lib/townPhotos";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const copy = getPlacesCopy(isActiveLocale(lang) ? lang : "en").towns;
  return {
    alternates: localeAlternates(lang, "/destinations"),
    title: copy.metaTitle,
    description: copy.body,
    robots: { index: false, follow: false },
  };
}

export default async function DestinationsPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPlacesCopy(lang).towns;
  const [catalog, photo] = await Promise.all([
    getLocalizedCatalogService(lang),
    getPhotoLookup(lang),
  ]);

  const towns = await Promise.all(getLocalizedDepartureHubs(lang).map(async (hub) => {
    const tours = await getTownOffer(hub.slug, lang);
    const prices = tours.flatMap((tour) => {
      const price = getStartingPriceForTour(tour, hub.slug, lang);
      return price.isOnRequest || !price.amount ? [] : [price.amount];
    });
    return {
      ...hub,
      tourCount: tours.length,
      shortCount: tours.filter(
        (t) => t.durationDays === 1 && t.durationHours <= HALF_DAY_MAX_HOURS,
      ).length,
      lowest: prices.length > 0 ? Math.min(...prices) : null,
      image: photo(TOWN_PHOTOS[hub.slug]),
    };
  }));
  return (
    <>
      <header className="page-shell grid items-end gap-x-12 gap-y-5 pb-10 pt-10 sm:pb-14 sm:pt-16 lg:grid-cols-[1.7fr_1fr]">
        <h1 className="type-display-page">
          <SplitTitle parts={copy.title} />
        </h1>
        <p className="max-w-lg text-lg leading-relaxed text-slate">
          {copy.body}
        </p>
      </header>

      <ul className="page-shell pb-20 sm:pb-28">
        {towns.map((town, i) => (
          <li key={town.slug} className="border-t border-ink/15">
            <LocaleLink
              href={`/destinations/${town.slug}`}
              className="group grid items-center gap-x-10 gap-y-4 py-6 sm:grid-cols-[1fr_15rem] lg:grid-cols-[1.25fr_1fr_20rem] lg:py-7"
            >
              <span className="text-[clamp(2.4rem,6.6vw,6.2rem)] font-extrabold leading-[0.95] tracking-[-0.065em] transition-colors group-hover:text-accent">
                {town.name}
              </span>
              <span className="max-sm:order-last sm:max-lg:col-start-1 sm:max-lg:row-start-2">
                <span className="block text-lg font-bold">
                  {formatToursCount(town.tourCount, lang)}
                  {town.lowest !== null &&
                    `, ${copy.from} ${formatPriceEur(town.lowest, lang)}`}
                </span>
                <span className="mt-1 block max-w-md leading-relaxed text-slate">
                  {town.shortDescription}
                </span>
                <span className="mt-2 block text-[15px] font-semibold">
                  {town.shortCount} {copy.short}
                  {town.isPrimary && `. ${copy.main}.`}
                </span>
              </span>
              <span
                className="relative block aspect-[16/10] overflow-hidden rounded-[1.5rem] bg-linen sm:max-lg:row-span-2"
              >
                <Image
                  src={town.image.src}
                  alt={town.image.alt}
                  fill
                  priority={i < 2}
                  sizes="(max-width: 639px) 100vw, 320px"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </span>
            </LocaleLink>
          </li>
        ))}
        <li className="border-t border-ink/15 pt-4">
          <DemoNote locale={lang} />
        </li>
      </ul>

      <TunisiaMasterMap tours={toTourIndex(catalog.getAllTours())} />

      <section className="page-shell grid gap-x-12 gap-y-4 py-20 sm:py-28 lg:grid-cols-2">
        <h2 className="type-display-section">
          <SplitTitle parts={copy.moreTitle} />
        </h2>
        <div className="lg:pt-2">
          <p className="max-w-lg text-lg leading-relaxed">{copy.moreBody}</p>
          <LocaleLink
            href="/tours"
            className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
          >
            {getPlacesCopy(lang).finder.whole}{" "}
            <ArrowRight className="h-5 w-5" />
          </LocaleLink>
        </div>
      </section>
    </>
  );
}

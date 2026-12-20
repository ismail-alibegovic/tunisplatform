import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowUpRight, CalendarPlus, Check, MapPin } from "lucide-react";
import { TourCard } from "@/components/tours/TourCard";
import { buttonVariants } from "@/components/ui/Button";
import { Crumbs } from "@/components/ui/Crumbs";
import { DemoNote } from "@/components/ui/DemoNote";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { ACTIVE_LOCALES, isActiveLocale, localeAlternates } from "@/config/locales";
import { getAttractions } from "@/lib/data";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { formatMinutesLocalized } from "@/lib/i18n/formatting";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import { getLocalizedCatalogService, getLocalizedAttractions } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import { getPlaceIds } from "@/lib/recommend";
import { toTourIndex } from "@/lib/tourIndex";
import { pickLocalized } from "@/lib/i18n/catalog";

type Params = Promise<{ lang: string; place: string }>;

export const dynamicParams = false;

export async function generateStaticParams() {
  const places = await getAttractions();
  return ACTIVE_LOCALES.flatMap((lang) =>
    places.map(({ id }) => ({ lang, place: id })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang, place: id } = await params;
  const place = (await getAttractions()).find((p) => p.id === id);
  if (!place || !isActiveLocale(lang)) return {};
  return {
    title: pickLocalized(place, lang).name,
    description: pickLocalized(place, lang).description,
    alternates: localeAlternates(lang, `/guide/${id}`),
  };
}

export default async function PlacePage({ params }: { params: Params }) {
  const { lang, place: id } = await params;
  if (!isActiveLocale(lang)) notFound();
  const [places, catalog, photo] = await Promise.all([
    getLocalizedAttractions(lang),
    getLocalizedCatalogService(lang),
    getPhotoLookup(lang),
  ]);
  const place = places.find((p) => p.id === id);
  if (!place) notFound();

  const copy = getDiscoverCopy(lang).guide;
  const detail = getPageCopy(lang).detail;
  const trips = toTourIndex(
    catalog.getAllTours().filter((tour) => getPlaceIds(tour).includes(id)),
  );
  const images = [place.coverImageId, ...place.imageIds].map(photo);
  const region = copy.regions[place.region as keyof typeof copy.regions];
  const facts = [
    fill(copy.visit, { time: formatMinutesLocalized(place.visitMinutes, lang) }),
    ...place.requirements.map((key) => detail.requirements[key]),
    copy.access[place.accessibility],
  ];

  return (
    <>
      <article className="page-shell pb-14 pt-6 sm:pb-20 sm:pt-9">
        <Crumbs
          locale={lang}
          items={[
            { label: detail.home, href: "/" },
            { label: copy.nav, href: "/guide" },
          ]}
          current={pickLocalized(place, lang).name}
        />
        <div className="mt-5 grid gap-x-14 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
          <div className="lg:order-2 lg:self-center">
            <p className="flex items-center gap-1.5 text-[15px] font-semibold text-slate">
              <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
              {region}
            </p>
            <h1 className="type-display-page mt-2 !text-[clamp(2.3rem,5.4vw,4.4rem)]">
              {pickLocalized(place, lang).name}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed">
              {pickLocalized(place, lang).description}
            </p>
            <h2 className="mt-7 border-t border-ink/15 pt-3 text-xl">
              {copy.know}
            </h2>
            <ul className="mt-2" data-testid="place-facts">
              {facts.map((fact) => (
                <li
                  key={fact}
                  className="flex gap-3 border-b border-ink/10 py-2.5 font-medium"
                >
                  <Check
                    className="mt-1 h-4 w-4 shrink-0 text-olive"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  {fact}
                </li>
              ))}
            </ul>
            <LocaleLink
              href={`/build-your-trip?place=${place.id}`}
              data-testid="place-add-to-plan"
              className={buttonVariants({
                variant: "outline",
                className: "mt-5 max-sm:w-full",
              })}
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              {copy.addToPlan}
            </LocaleLink>
          </div>
          <div className="rail-bleed flex snap-x gap-3 overflow-x-auto lg:grid lg:grid-cols-2 lg:self-start lg:overflow-visible">
            {images.map((image, i) => (
              <div
                key={image.src}
                className={
                  i === 0
                    ? "relative aspect-[4/3] w-full shrink-0 snap-start overflow-hidden rounded-[1.75rem] bg-linen max-lg:data-[many]:w-[86vw] lg:col-span-2"
                    : "relative aspect-[4/3] w-[70vw] shrink-0 snap-start overflow-hidden rounded-[1.25rem] bg-linen lg:w-auto"
                }
                data-many={images.length > 1 || undefined}
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  priority={i === 0}
                  sizes="(max-width: 1023px) 90vw, 46vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-9 text-sm text-slate" data-testid="place-sources">
          <h2 className="text-sm font-bold">{copy.sources}</h2>
          {place.verificationStatus !== "source-verified" && (
            <p className="mt-1 font-semibold text-accent">{copy.unverified}</p>
          )}
          <ul className="flex flex-wrap gap-x-5">
            {place.sourceUrls.map((url) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4 hover:text-ink"
                >
                  {new URL(url).hostname.replace(/^www\./, "")}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </article>

      <section className="bg-linen py-14 sm:py-20" data-testid="place-trips">
        <div className="page-shell">
          <h2 className="text-[clamp(1.7rem,3vw,2.6rem)] leading-tight">
            {copy.trips}
          </h2>
          {trips.length === 0 ? (
            <p className="mt-3 max-w-xl text-lg text-slate">{copy.noTrips}</p>
          ) : (
            <div className="rail-bleed rail-grid-sm mt-6 flex snap-x gap-4 overflow-x-auto sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-12 sm:overflow-visible lg:grid-cols-3">
              {trips.map((tour) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  className="max-sm:w-[82vw] max-sm:shrink-0 max-sm:snap-start"
                />
              ))}
            </div>
          )}
          {trips.length > 0 && <DemoNote locale={lang} className="mt-8" />}
          <LocaleLink
            href="/guide"
            className="mt-6 inline-flex min-h-11 items-center font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
          >
            {copy.back}
          </LocaleLink>
        </div>
      </section>
    </>
  );
}

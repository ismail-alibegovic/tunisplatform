import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { Crumbs } from "@/components/ui/Crumbs";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, type ActiveLocale, localeAlternates } from "@/config/locales";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getGuideTopics } from "@/lib/i18n/guideContent";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import { getSiteCopy } from "@/lib/i18n/site";
import { getLocalizedCatalogService, getLocalizedAttractions } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import { getPlaceIds } from "@/lib/recommend";
import { SEASONS } from "@/types/domain";
import { pickLocalized } from "@/lib/i18n/catalog";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const copy = getDiscoverCopy(locale).guide;
  return {
    title: copy.metaTitle,
    description: copy.metaBody,
    alternates: localeAlternates(lang, "/guide"),
  };
}

export default async function GuidePage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const [places, catalog, photo] = await Promise.all([
    getLocalizedAttractions(lang),
    getLocalizedCatalogService(lang),
    getPhotoLookup(lang),
  ]);
  const copy = getDiscoverCopy(lang).guide;
  const site = getSiteCopy(lang);
  const tripCounts = new Map<string, number>();
  for (const tour of catalog.getAllTours()) {
    for (const id of getPlaceIds(tour)) {
      tripCounts.set(id, (tripCounts.get(id) ?? 0) + 1);
    }
  }
  const nameOf = (id: string) => (() => { const p = places.find((item) => item.id === id); return p ? pickLocalized(p, lang).name : undefined; })();
  const regions = Object.entries(copy.regions).filter(([key]) => key !== "all");

  return (
    <>
      <header className="page-shell grid items-center gap-x-14 gap-y-7 pb-10 pt-6 sm:pb-10 sm:pt-9 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Crumbs
            locale={lang}
            items={[{ label: getPageCopy(lang).detail.home, href: "/" }]}
            current={copy.nav}
          />
          <h1 className="type-display-page mt-5">
            <SplitTitle parts={copy.title} />
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate sm:text-xl">
            {fill(copy.body, { count: places.length })}
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] bg-linen">
          <Image
            src={photo("testour-mosque-doors").src}
            alt={photo("testour-mosque-doors").alt}
            fill
            priority
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
        </div>
      </header>

      <section
        data-testid="guide-topics"
        className="page-shell grid items-start gap-x-14 pb-9 sm:pb-14 lg:grid-cols-2"
      >
        {getGuideTopics(lang).map((topic, index) => (
          <details
            key={topic.id}
            id={topic.id}
            open={index < 2}
            className="group scroll-mt-28 border-t border-ink/15"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 py-3.5 [&::-webkit-details-marker]:hidden">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-linen sm:h-[4.5rem] sm:w-[4.5rem]">
                <Image
                  src={photo(topic.photoId).src}
                  alt=""
                  fill
                  sizes="72px"
                  className="object-cover"
                />
              </span>
              <h2 className="flex-1 text-xl leading-tight transition-colors group-hover:text-accent sm:text-2xl">
                {topic.title}
              </h2>
              <ChevronDown
                className="h-5 w-5 shrink-0 text-slate transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="pb-6 sm:pl-[5.5rem]">
              <ul className="space-y-2.5 leading-relaxed">
                {topic.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              {topic.places.length > 0 && (
                <p className="mt-4 text-[15px]">
                  <span className="text-slate">{copy.topicPlaces}: </span>
                  {topic.places.map((id, i) => (
                    <span key={id}>
                      {i > 0 && ", "}
                      <LocaleLink
                        href={`/guide/${id}`}
                        className="font-semibold underline decoration-sand decoration-2 underline-offset-4 hover:decoration-terracotta"
                      >
                        {nameOf(id)}
                      </LocaleLink>
                    </span>
                  ))}
                </p>
              )}
              <div className="mt-1 flex flex-wrap items-center gap-x-6">
                {topic.tripsHref && (
                  <LocaleLink
                    href={topic.tripsHref}
                    className="inline-flex min-h-11 items-center gap-1.5 font-bold text-accent"
                  >
                    {copy.seeAlso}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LocaleLink>
                )}
                {topic.sourceUrl && (
                  <SourceLink url={topic.sourceUrl} label={copy.sourceLabel} />
                )}
              </div>
            </div>
          </details>
        ))}

        <article className="rounded-[1.5rem] mt-10 bg-aqua p-6 lg:col-span-2 lg:p-9">
          <h2 className="text-2xl leading-tight sm:text-3xl">
            <SplitTitle parts={site.seasons.title} />
          </h2>
          <ul className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
            {SEASONS.map((season) => {
              const guide = site.seasons.guide[season];
              return (
                <li key={season}>
                  <h3 className="text-lg leading-tight">{guide.title}</h3>
                  <p className="mt-2 text-[15px] font-semibold tabular-nums">
                    {site.seasons.coast}: {guide.coast}
                  </p>
                  <p className="text-[15px] font-semibold tabular-nums">
                    {site.seasons.south}: {guide.south}
                  </p>
                  <LocaleLink
                    href={`/tours?season=${season}`}
                    className="inline-flex min-h-11 items-center gap-1.5 font-bold underline decoration-2 underline-offset-[5px]"
                  >
                    {copy.seeAlso}
                    <span className="sr-only">: {guide.title}</span>
                  </LocaleLink>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[13px]">{site.seasons.typical}</p>
        </article>
      </section>

      <section className="bg-linen py-8 sm:py-14">
        <div className="page-shell">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.placesTitle} />
          </h2>
          {regions.map(([region, label]) => {
            const local = places.filter((place) => place.region === region);
            return (
              <section
                key={region}
                id={region}
                data-testid={`guide-region-${region}`}
                className="mt-10 scroll-mt-28 sm:mt-10"
              >
                <h3 className="text-2xl leading-tight">{label}</h3>
                <ul className="rail-bleed mt-4 flex snap-x gap-4 overflow-x-auto pb-1 sm:gap-5">
                  {local.map((place) => {
                    const count = tripCounts.get(place.id) ?? 0;
                    return (
                      <li
                        key={place.id}
                        className="w-[min(58vw,13.5rem)] shrink-0 snap-start"
                      >
                        <LocaleLink
                          href={`/guide/${place.id}`}
                          className="group block"
                        >
                          <span className="overflow-hidden rounded-[1.5rem] relative block aspect-[5/6] bg-petrol">
                            <Image
                              src={photo(place.coverImageId).src}
                              alt=""
                              fill
                              sizes="220px"
                              className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-105"
                            />
                          </span>
                          <span className="mt-3 block text-lg font-extrabold leading-tight tracking-[-0.03em] group-hover:text-accent">
                            {pickLocalized(place, lang).name}
                          </span>
                          {count > 0 && (
                            <span className="mt-1 block text-sm text-slate">
                              {count === 1
                                ? copy.tripsCount.one
                                : fill(copy.tripsCount.many, { count })}
                            </span>
                          )}
                        </LocaleLink>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </section>
    </>
  );
}

function SourceLink({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center gap-1 text-sm text-slate underline underline-offset-4 hover:text-ink"
    >
      {fill(label, { host: new URL(url).hostname.replace(/^www\./, "") })}
      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

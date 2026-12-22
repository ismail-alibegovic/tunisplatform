import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { CollectionPlannerClient } from "@/components/collections/CollectionPlannerClient";
import { TourSpread } from "@/components/tours/TourSpread";
import { Crumbs } from "@/components/ui/Crumbs";
import { DemoNote } from "@/components/ui/DemoNote";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { MonthStrip } from "@/components/ui/MonthStrip";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { getExtendedCollections } from "@/lib/data";
import { formatToursCount } from "@/lib/i18n/formatting";
import { getPlacesCopy } from "@/lib/i18n/places";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
} from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";

type Params = Promise<{ lang: string; slug: string }>;

export const dynamicParams = false;

export async function generateStaticParams() {
  const collections = await getExtendedCollections();
  return collections.map((collection) => ({ slug: collection.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const collections = await getLocalizedCollections(
    isActiveLocale(lang) ? lang : "en",
  );
  const collection = collections.find((c) => c.slug === slug);
  if (!collection) return {};
  return {
    alternates: localeAlternates(lang, `/collections/${slug}`),
    title: collection.title,
    description: collection.description,
    robots: { index: false, follow: false },
  };
}

export default async function CollectionPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPlacesCopy(lang).collections;
  const [collections, catalog, photo] = await Promise.all([
    getLocalizedCollections(lang),
    getLocalizedCatalogService(lang),
    getPhotoLookup(lang),
  ]);
  const collection = collections.find((c) => c.slug === slug);
  if (!collection) notFound();

  const items = collection.items.flatMap((item) => {
    const tour = catalog.getTourBySlug(item.tourSlug);
    return tour ? [{ ...item, tour }] : [];
  });
  const isSet = collection.collectionKind === "package";
  const seasons = collection.seasonFocus ?? [];
  const others = collections
    .filter((c) => c.slug !== slug)
    .sort(
      (a, b) =>
        Number(b.collectionKind === collection.collectionKind) -
        Number(a.collectionKind === collection.collectionKind),
    )
    .slice(0, 4);

  return (
    <>
      <header className="page-shell pt-8 sm:pt-10">
        <Crumbs
          locale={lang}
          items={[{ label: copy.parent, href: "/collections" }]}
          current={collection.title}
        />
        <div className="mt-7 grid gap-x-14 gap-y-8 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div className="lg:pb-4">
            <h1 className="type-display-page">{collection.title}</h1>
            <p className="mt-5 max-w-xl text-[clamp(1.4rem,2.2vw,2rem)] leading-tight">
              <em>{collection.subtitle}</em>
            </p>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate">
              {collection.description}
            </p>
            <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-3 border-t border-ink/15 pt-4">
              <div>
                <dt className="text-sm text-slate">{copy.forWhom}</dt>
                <dd className="font-bold">{collection.idealFor}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate">
                  {collection.durationBadge}
                </dt>
                <dd className="font-bold">
                  {formatToursCount(items.length, lang)}
                </dd>
              </div>
            </dl>
          </div>
          <div className="overflow-hidden rounded-[1.5rem] relative aspect-[4/3] bg-linen sm:aspect-[5/4] lg:aspect-[6/7]">
            <Image
              src={photo(collection.heroImageId).src}
              alt={photo(collection.heroImageId).alt}
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 44vw"
              className="object-cover"
            />
          </div>
        </div>
      </header>

      {seasons.length > 0 && (
        <section
          data-testid="collection-seasonal-context"
          className="page-shell pt-8 sm:pt-12"
        >
          <div className="grid gap-x-14 gap-y-6 rounded-[1.75rem] bg-aqua p-6 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div className="rounded-[1.25rem] bg-ivory p-5 sm:p-7">
              <MonthStrip
                locale={lang}
                months={Array.from({ length: 12 }, (_, i) => i + 1)}
                bestSeasons={seasons}
              />
            </div>
            <div>
              <p className="text-lg leading-relaxed">{copy.seasonNote}</p>
              <LocaleLink
                href={`/tours?season=${seasons[0]}`}
                className="mt-2 inline-flex min-h-11 items-center gap-2 text-lg font-bold underline decoration-2 underline-offset-[6px]"
              >
                {copy.seasonLink} <ArrowRight className="h-5 w-5" />
              </LocaleLink>
            </div>
          </div>
        </section>
      )}

      <section className="page-shell py-9 sm:py-14">
        <p
          data-testid="collection-kind-callout"
          className="max-w-2xl text-[clamp(1.4rem,2.2vw,2rem)] font-extrabold leading-tight tracking-[-0.035em]"
        >
          {isSet ? copy.packageNote : copy.editorialNote}
        </p>
        {isSet ? (
          <CollectionPlannerClient
            collection={collection}
            items={items.map(({ tour, recommendedDay, editorialNote }) => ({
              tour,
              recommendedDay,
              editorialNote,
            }))}
          />
        ) : (
          <>
            <TourSpread className="mt-10" tours={items.map((i) => i.tour)} />
            <DemoNote locale={lang} className="mt-9" />
          </>
        )}
      </section>

      <section className="bg-linen py-9 sm:py-14">
        <div className="page-shell grid gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.6fr]">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.moreTitle} />
          </h2>
          <ul className="border-t border-ink/15">
            {others.map((other) => (
              <li key={other.id} className="border-b border-ink/15">
                <LocaleLink
                  href={`/collections/${other.slug}`}
                  className="group grid items-baseline gap-x-6 gap-y-1 py-5 sm:grid-cols-[1fr_1.2fr_auto]"
                >
                  <span className="text-xl font-extrabold tracking-[-0.03em] group-hover:text-accent">
                    {other.title}
                  </span>
                  <span>{other.subtitle}</span>
                  <ArrowRight className="hidden h-5 w-5 self-center transition-transform group-hover:translate-x-1 sm:block" />
                </LocaleLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

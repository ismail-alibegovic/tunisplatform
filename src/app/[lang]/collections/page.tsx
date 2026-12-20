import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import { formatToursCount } from "@/lib/i18n/formatting";
import { getPlacesCopy } from "@/lib/i18n/places";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
} from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Params = Promise<{ lang: string }>;

const SEASONAL = ["summer-in-tunisia", "tunisia-beyond-summer"];

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang } = await params;
  const copy = getPlacesCopy(isActiveLocale(lang) ? lang : "en").collections;
  return {
    alternates: localeAlternates(lang, "/collections"),
    title: copy.metaTitle,
    description: copy.body,
    robots: { index: false, follow: false },
  };
}

export default async function CollectionsPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isActiveLocale(lang)) notFound();
  const copy = getPlacesCopy(lang).collections;
  const [collections, catalog, photo] = await Promise.all([
    getLocalizedCollections(lang),
    getLocalizedCatalogService(lang),
    getPhotoLookup(lang),
  ]);
  type Collection = (typeof collections)[number];
  const seasonal = SEASONAL.flatMap(
    (slug) => collections.find((c) => c.slug === slug) ?? [],
  );
  const rest = collections.filter((c) => !SEASONAL.includes(c.slug));
  const toursOf = (collection: Collection) =>
    collection.items.flatMap(
      ({ tourSlug }) => catalog.getTourBySlug(tourSlug) ?? [],
    );

  const list = (title: string, body: string, items: Collection[]) => (
    <section className="page-shell grid gap-x-14 gap-y-8 py-16 sm:py-24 lg:grid-cols-[1fr_2.6fr]">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h2 className="text-[clamp(1.9rem,2.7vw,2.6rem)] leading-[1.02]">
          {title}
        </h2>
        <p className="mt-3 max-w-xs text-lg text-slate">{body}</p>
      </div>
      <ul className="border-t border-ink/15">
        {items.map((collection) => {
          const tours = toursOf(collection);
          const covers = [
            ...new Set(
              tours.map(
                (t) =>
                  (t.images.find((image) => image.isPrimary) ?? t.images[0])
                    .src,
              ),
            ),
          ].slice(0, 3);
          return (
            <li key={collection.id} className="border-b border-ink/10">
              <LocaleLink
                href={`/collections/${collection.slug}`}
                data-testid={`collection-card-${collection.slug}`}
                className="group grid gap-x-8 gap-y-5 py-7 sm:grid-cols-[1fr_1.1fr] sm:items-center"
              >
                <span className="min-w-0">
                  <span className="block text-[clamp(1.7rem,2.7vw,2.5rem)] font-extrabold leading-[1.02] tracking-[-0.05em] group-hover:text-accent">
                    {collection.title}
                  </span>
                  <span className="mt-2 block max-w-sm text-lg leading-snug text-slate">
                    {collection.subtitle}
                  </span>
                  <span className="mt-3 block font-bold">
                    {formatToursCount(tours.length, lang)}
                    <span className="font-medium text-slate">
                      {" · "}
                      {collection.durationBadge}
                    </span>
                  </span>
                </span>
                <span className="grid h-40 grid-cols-[1.7fr_1fr_1fr] gap-1.5 sm:h-48">
                  {covers.map((src, i) => (
                    <span
                      key={src}
                      className={cn(
                        "relative overflow-hidden bg-linen",
                        i === 0 && "rounded-l-[1.25rem]",
                        i === covers.length - 1 && "rounded-r-[1.25rem]",
                      )}
                    >
                      <Image
                        src={src}
                        alt=""
                        fill
                        sizes="(max-width: 639px) 45vw, 18vw"
                        className="object-cover"
                      />
                    </span>
                  ))}
                </span>
              </LocaleLink>
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <>
      <header className="page-shell grid items-end gap-x-12 gap-y-5 pb-10 pt-10 sm:pb-14 sm:pt-16 lg:grid-cols-[1.7fr_1fr]">
        <h1 className="type-display-page">
          <SplitTitle parts={copy.title} />
        </h1>
        <p className="max-w-md text-lg leading-relaxed text-slate">
          {copy.body}
        </p>
      </header>

      <section
        data-testid="seasonal-collections-spotlight"
        className="page-shell"
        aria-label={copy.seasonTitle.join(" ")}
      >
        <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          {seasonal.map((collection, i) => (
            <LocaleLink
              key={collection.id}
              href={
                collection.slug === "summer-in-tunisia"
                  ? "/summer"
                  : `/collections/${collection.slug}`
              }
              data-testid={`seasonal-collection-${collection.slug}`}
              className="on-dark group relative isolate flex min-h-[24rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-petrol p-7 text-ivory sm:min-h-[32rem] sm:p-10"
            >
              <Image
                src={photo(collection.heroImageId).src}
                alt=""
                fill
                priority
                sizes="(max-width: 1023px) 100vw, 55vw"
                className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-petrol-deep/90 via-petrol-deep/25 to-transparent" />
              <h2
                className={cn(
                  "tracking-[-0.05em]",
                  i === 0
                    ? "text-[clamp(2.4rem,5vw,5rem)] leading-[0.96]"
                    : "text-[clamp(2.1rem,3.4vw,3.4rem)] leading-[0.98]",
                )}
              >
                {collection.title}
              </h2>
              <p className="mt-3 max-w-md text-lg leading-snug">
                {collection.subtitle}
              </p>
              <span className="mt-4 inline-flex items-center gap-2 font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]">
                {formatToursCount(toursOf(collection).length, lang)}
                <ArrowRight className="h-5 w-5" />
              </span>
            </LocaleLink>
          ))}
        </div>
      </section>

      {list(
        copy.sets,
        copy.setsBody,
        rest.filter((c) => c.collectionKind === "package"),
      )}
      <div className="bg-linen">
        {list(
          copy.ideas,
          copy.ideasBody,
          rest.filter((c) => c.collectionKind !== "package"),
        )}
      </div>
    </>
  );
}

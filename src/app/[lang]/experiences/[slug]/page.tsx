import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ExcursionFinder } from "@/components/tours/ExcursionFinder";
import { Crumbs } from "@/components/ui/Crumbs";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { PlaceStrip } from "@/components/ui/PlaceStrip";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { isActiveLocale, localeAlternates } from "@/config/locales";
import {
  EXPERIENCE_CATEGORIES,
  getCategoryMeta,
  getLocalizedExperienceCategories,
} from "@/config/navigation";
import { getAttractions } from "@/lib/data";
import { getPlacesCopy } from "@/lib/i18n/places";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { getPhotoLookup } from "@/lib/photos";
import { pickLocalized } from "@/lib/i18n/catalog";

type Params = Promise<{ lang: string; slug: string }>;

export async function generateStaticParams() {
  return EXPERIENCE_CATEGORIES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = isActiveLocale(lang) ? lang : "en";
  const theme = getCategoryMeta(slug, locale);
  return {
    alternates: localeAlternates(lang, `/experiences/${slug}`),
    title: theme?.name,
    description: theme?.description,
    robots: { index: false, follow: false },
  };
}

export default async function ExperienceThemePage({
  params,
}: {
  params: Params;
}) {
  const { lang, slug } = await params;
  if (!isActiveLocale(lang)) notFound();
  const theme = getCategoryMeta(slug, lang);
  if (!theme) notFound();
  const all = getPlacesCopy(lang);
  const copy = all.theme;
  const text = copy.items[theme.slug];
  const [catalog, attractions, photo] = await Promise.all([
    getLocalizedCatalogService(lang),
    getAttractions(),
    getPhotoLookup(lang),
  ]);
  const tours = catalog
    .getAllTours()
    .filter(
      (t) =>
        t.category === theme.slug || t.secondaryCategories.includes(theme.slug),
    );
  const places = text.places.flatMap((id) => {
    const place = attractions.find((a) => a.id === id);
    return place
      ? [{ id, ...pickLocalized(place, lang), image: photo(place.coverImageId) }]
      : [];
  });
  const hero = photo(text.photo);

  return (
    <>
      <header className="page-shell pt-6 sm:pt-9">
        <Crumbs
          locale={lang}
          items={[
            { label: all.town.home, href: "/" },
            { label: copy.parent, href: "/experiences" },
          ]}
          current={theme.name}
        />
        <div className="mt-6 grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 className="type-display-page">
              <SplitTitle parts={text.title} />
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate sm:text-xl">
              {text.body}
            </p>
          </div>
          <div className="relative aspect-[5/4] overflow-hidden rounded-[1.75rem] bg-linen">
            <Image
              src={hero.src}
              alt={hero.alt}
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 48vw"
              className="object-cover"
            />
          </div>
        </div>
      </header>

      <section className="page-shell py-16 sm:py-24">
        <h2 className="type-display-section mb-8">
          <SplitTitle parts={copy.listTitle} />
        </h2>
        <ExcursionFinder
          testId="theme"
          tours={tours}
          seasons
          moreHref={`/tours?category=${theme.slug}`}
        />
      </section>

      <section className="bg-aqua py-16 sm:py-24">
        <div className="page-shell">
          <h2 className="type-display-section">
            <SplitTitle parts={copy.placesTitle} />
          </h2>
          <PlaceStrip places={places} />
        </div>
      </section>

      <nav
        aria-label={copy.otherTitle}
        className="page-shell flex flex-wrap items-baseline gap-x-9 gap-y-1 py-14 sm:py-20"
      >
        {getLocalizedExperienceCategories(lang)
          .filter((other) => other.slug !== theme.slug)
          .map((other) => (
            <LocaleLink
              key={other.slug}
              href={`/experiences/${other.slug}`}
              className="inline-flex min-h-11 items-center text-[clamp(1.5rem,2.7vw,2.4rem)] font-extrabold leading-tight tracking-[-0.05em] hover:text-accent"
            >
              {other.name}
            </LocaleLink>
          ))}
      </nav>
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Info, Layers, MapPin, Sun } from "lucide-react";
import {
  CollectionPlannerClient,
  type CollectionResolvedItem,
} from "@/components/collections/CollectionPlannerClient";
import { EditorialReveal } from "@/components/motion";
import { Badge } from "@/components/ui/Badge";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SaveButton } from "@/components/ui/SaveButton";
import { brandConfig } from "@/config/brand";
import { isActiveLocale, type ActiveLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import { getSeasonLabel, getSeasonShortLabel } from "@/lib/availability";
import { getExtendedCollections, getMediaManifest } from "@/lib/data";
import { getMessages } from "@/lib/i18n";
import { pluralizePl } from "@/lib/i18n/formatting";
import {
  getLocalizedCatalogService,
  getLocalizedCollections,
  getLocalizedMediaMap,
} from "@/lib/localizeData";

export async function generateStaticParams() {
  const collections = await getExtendedCollections();
  return collections.map((collection) => ({ slug: collection.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const collections = await getLocalizedCollections(locale);
  const collection = collections.find((c) => c.slug === slug);

  if (!collection) {
    return {
      title:
        locale === "pl" ? "Nie znaleziono kolekcji" : "Collection Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title:
      locale === "pl"
        ? `${collection.title} — Kolekcja wycieczek w Tunezji`
        : `${collection.title} — Curated Tunisia Collection`,
    description: collection.subtitle,
    robots: { index: false, follow: false },
  };
}

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale: ActiveLocale = isActiveLocale(lang) ? lang : "en";
  const isPl = locale === "pl";
  const messages = getMessages(locale);

  const [collections, catalog, mediaManifest, localizedMedia] =
    await Promise.all([
      getLocalizedCollections(locale),
      getLocalizedCatalogService(locale),
      getMediaManifest(),
      getLocalizedMediaMap(locale),
    ]);

  const collection = collections.find((c) => c.slug === slug);
  if (!collection) {
    notFound();
  }

  const baseHeroAsset = mediaManifest.find(
    (m) => m.id === collection.heroImageId,
  );
  const heroOverlay = localizedMedia[collection.heroImageId];
  const heroAlt = heroOverlay?.alt || baseHeroAsset?.alt || collection.title;

  const resolvedItems: CollectionResolvedItem[] = collection.items
    .map((item) => {
      const tour = catalog.getTourBySlug(item.tourSlug);
      if (!tour) return null;
      return {
        tour,
        recommendedDay: item.recommendedDay,
        editorialNote: item.editorialNote,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const isPackage = collection.collectionKind === "package";
  const seasonFocus = collection.seasonFocus ?? [];
  const hasSeasonFocus = seasonFocus.length > 0;
  const recommendedHubMeta = getDepartureHubMeta(
    collection.recommendedHub,
    locale,
  );
  const relatedCollections = collections
    .filter((c) => c.slug !== collection.slug)
    .slice(0, 3);

  return (
    <div className="bg-ivory text-ink pb-24 lg:pb-0">
      {/* Deep Petrol Editorial Hero */}
      <section className="border-b border-aqua/20 bg-petrol text-ivory surface-paper-grain">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <nav
            aria-label={isPl ? "Nawigacja okruszkowa" : "Breadcrumb"}
            className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ivory/70"
          >
            <LocaleLink href="/" className="hover:text-aqua">
              {isPl ? "Strona główna" : "Home"}
            </LocaleLink>
            <span aria-hidden="true">/</span>
            <LocaleLink href="/collections" className="hover:text-aqua">
              {messages.nav.collections}
            </LocaleLink>
            <span aria-hidden="true">/</span>
            <span className="text-ivory">{collection.title}</span>
          </nav>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={isPackage ? "terracotta" : "aqua"}
                  className={
                    isPackage
                      ? "bg-terracotta text-ivory border-none"
                      : "bg-aqua/15 text-aqua border-aqua/35"
                  }
                >
                  {isPackage ? (
                    <>
                      <Layers className="h-3 w-3" />
                      {isPl
                        ? "Konfigurowalny pakiet kilkudniowy"
                        : "Compatible Multi-Excursion Package"}
                    </>
                  ) : hasSeasonFocus ? (
                    <>
                      <Sun className="h-3 w-3" />
                      {isPl
                        ? "Kolekcja sezonowa"
                        : "Seasonal Editorial Collection"}
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3 w-3" />
                      {isPl
                        ? "Wyselekcjonowany przewodnik"
                        : "Editorial Curation Guide"}
                    </>
                  )}
                </Badge>
                <Badge
                  tone="petrol"
                  className="bg-petrol-deep text-ivory/90 border-aqua/25"
                >
                  {collection.durationBadge}
                </Badge>
              </div>

              <h1 className="type-display-hero text-ivory">
                {collection.title}
              </h1>

              <p className="text-base sm:text-lg text-ivory/90 leading-relaxed">
                {collection.subtitle}
              </p>

              <p className="text-[15px] sm:text-base text-ivory/78 leading-[1.68]">
                {collection.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <SaveButton
                  slug={collection.slug}
                  itemType="collection"
                  itemTitle={collection.title}
                  showLabel
                  variant="outline"
                  className="border-aqua/40 text-ivory hover:bg-petrol-deep hover:text-ivory"
                />
                <span className="inline-flex items-center gap-1.5 text-xs text-ivory/80">
                  <MapPin className="h-3.5 w-3.5 text-aqua" />
                  {messages.collections.recommendedHubLabel}:{" "}
                  <LocaleLink
                    href={`/destinations/${collection.recommendedHub}`}
                    className="font-semibold text-aqua underline decoration-aqua/45 underline-offset-4 hover:text-ivory"
                  >
                    {recommendedHubMeta?.name ?? collection.recommendedHub}
                  </LocaleLink>
                </span>
              </div>

              {/* Seasonal Editorial Context & Filtered /tours?season= Links */}
              {hasSeasonFocus && (
                <div
                  className="rounded-[2px] border border-aqua/25 bg-petrol-deep/75 p-4 space-y-3 text-xs text-ivory/85 leading-relaxed"
                  data-testid="collection-seasonal-context"
                >
                  <div className="flex items-start gap-2.5">
                    <Sun
                      className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
                      strokeWidth={1.75}
                    />
                    <div className="space-y-1">
                      <p>
                        <strong className="text-ivory">
                          {isPl ? "Kontekst sezonowy" : "Seasonal Editorial Focus"} (
                          {seasonFocus
                            .map((s) => getSeasonLabel(s, locale))
                            .join(" · ")}
                          ):
                        </strong>{" "}
                        {isPl
                          ? "Ta kolekcja zestawia propozycje najlepiej dopasowane do wskazanych pór roku. Nie stanowi gwarancji kursowania w każdym dniu — część wycieczek całorocznych działa również poza tym oknem. Sprawdź dostępność wybranego terminu na karcie wycieczki lub u organizatora."
                          : "This collection groups editorial suggestions suited to these months. It is not proof of operating availability on every specific date, and many year-round excursions also operate outside these suggested seasons — check each excursion's date availability or confirm with our local operator."}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-aqua">
                      {isPl ? "Filtruj pełny katalog:" : "Filter full catalogue:"}
                    </span>
                    {seasonFocus.map((seasonKey) => (
                      <LocaleLink
                        key={seasonKey}
                        href={`/tours?season=${seasonKey}`}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-[2px] border border-aqua/35 bg-petrol px-3 py-1.5 text-xs font-semibold text-ivory transition-colors hover:border-terracotta hover:bg-terracotta"
                      >
                        <span>
                          {isPl
                            ? `Wycieczki: ${getSeasonShortLabel(seasonKey, locale)}`
                            : `View all ${getSeasonShortLabel(seasonKey, locale)} tours`}
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                      </LocaleLink>
                    ))}
                  </div>
                </div>
              )}

              {/* Explicit Editorial vs Package Distinction Callout */}
              <div
                className="rounded-[2px] border border-aqua/25 bg-petrol-deep/75 p-4 text-xs text-ivory/85 leading-relaxed"
                data-testid="collection-kind-callout"
              >
                <div className="flex items-start gap-2.5">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-aqua"
                    strokeWidth={1.75}
                  />
                  <div>
                    {isPackage ? (
                      isPl ? (
                        <>
                          <strong className="text-ivory">
                            Informacja o pakiecie kilkudniowym:
                          </strong>{" "}
                          Ta kolekcja proponuje kolejność kompatybilnych wycieczek
                          na kilka dni. Poniżej możesz włączać i wyłączać wybrane
                          pozycje, sprawdzić zgodność z miastem wyjazdu oraz
                          przesłać zestaw do{" "}
                          <LocaleLink
                            href={`/build-your-trip?collection=${collection.slug}`}
                            className="font-semibold text-aqua underline"
                          >
                            Planera podróży
                          </LocaleLink>
                          , aby dobrać daty i przygotować zapytanie o wycenę{" "}
                          {brandConfig.name}.
                        </>
                      ) : (
                        <>
                          <strong className="text-ivory">
                            Compatible Package Notice:
                          </strong>{" "}
                          This collection proposes a suggested multi-excursion
                          sequence. Toggle individual excursions below, check
                          departure city compatibility, and send them into{" "}
                          <LocaleLink
                            href={`/build-your-trip?collection=${collection.slug}`}
                            className="font-semibold text-aqua underline"
                          >
                            Build Your Trip
                          </LocaleLink>{" "}
                          to schedule dates and prepare a custom{" "}
                          {brandConfig.name} booking or quote.
                        </>
                      )
                    ) : isPl ? (
                      <>
                        <strong className="text-ivory">
                          Informacja o kolekcji tematycznej:
                        </strong>{" "}
                        Jest to zestawienie inspiracji tematycznych, a nie
                        sztywny pakiet. Porównaj poniższe wycieczki, otwórz
                        szczegóły wybranego programu lub połącz wybrane trasy w
                        Planerze podróży.
                      </>
                    ) : (
                      <>
                        <strong className="text-ivory">
                          Editorial Collection Notice:
                        </strong>{" "}
                        This is a thematic showcase rather than a fixed bundle.
                        Compare the excursions below, explore any single tour in
                        detail, or pick the ones you want to combine in Build
                        Your Trip.
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] sm:aspect-[16/11] w-full overflow-hidden rounded-[2px] bg-petrol-deep">
                {baseHeroAsset && (
                  <Image
                    src={baseHeroAsset.path}
                    alt={heroAlt}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ivory/75">
                <span>
                  <strong className="text-ivory">
                    {messages.collections.idealForLabel}:
                  </strong>{" "}
                  {collection.idealFor}
                </span>
                <span className="font-mono text-[11px] text-aqua">
                  {isPl
                    ? `${resolvedItems.length} ${pluralizePl(resolvedItems.length, "wyselekcjonowana wycieczka", "wyselekcjonowane wycieczki", "wyselekcjonowanych wycieczek")}`
                    : `${resolvedItems.length} curated excursions`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Collection Selector & Trip Builder Hand-off */}
      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal>
            <CollectionPlannerClient
              collection={collection}
              items={resolvedItems}
            />
          </EditorialReveal>
        </div>
      </section>

      {/* Sibling Collections */}
      <section className="border-t border-sand bg-linen/50 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-2">
            <h2 className="type-display-section text-ink">
              {isPl
                ? "Pozostałe wyselekcjonowane kolekcje"
                : "More Curated Collections"}
            </h2>
            <LocaleLink
              href="/collections"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-petrol hover:text-terracotta"
            >
              {isPl
                ? `Zobacz wszystkie ${collections.length} kolekcji →`
                : `View all ${collections.length} collections →`}
            </LocaleLink>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {relatedCollections.map((rel) => (
              <LocaleLink
                key={rel.id}
                href={`/collections/${rel.slug}`}
                className="group flex flex-col justify-between rounded-[2px] border border-sand bg-ivory p-6 transition-colors hover:border-petrol/50"
              >
                <div>
                  <Badge
                    tone={
                      rel.collectionKind === "package"
                        ? "terracotta"
                        : "petrol"
                    }
                  >
                    {rel.collectionKind === "package"
                      ? isPl
                        ? "Pakiet kilkudniowy"
                        : "Compatible Package"
                      : rel.seasonFocus?.length
                        ? isPl
                          ? "Przewodnik sezonowy"
                          : "Seasonal Guide"
                        : isPl
                          ? "Przewodnik tematyczny"
                          : "Editorial Guide"}
                  </Badge>
                  <h3 className="mt-3 font-serif text-2xl font-normal text-ink group-hover:text-terracotta transition-colors">
                    {rel.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate line-clamp-2 leading-relaxed">
                    {rel.subtitle}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-petrol">
                  {messages.collections.viewCollectionCta}{" "}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </LocaleLink>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

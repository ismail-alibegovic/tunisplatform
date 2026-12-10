import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Info, Layers, MapPin, Sun } from "lucide-react";
import {
  CollectionPlannerClient,
  type CollectionResolvedItem,
} from "@/components/collections/CollectionPlannerClient";
import { Badge } from "@/components/ui/Badge";
import { SaveButton } from "@/components/ui/SaveButton";
import { brandConfig } from "@/config/brand";
import { getDepartureHubMeta } from "@/config/navigation";
import { getSeasonLabel, getSeasonShortLabel } from "@/lib/availability";
import {
  getExtendedCollections,
  getMediaAssetById,
  getServerCatalogService,
} from "@/lib/data";

export async function generateStaticParams() {
  const collections = await getExtendedCollections();
  return collections.map((collection) => ({ slug: collection.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collections = await getExtendedCollections();
  const collection = collections.find((c) => c.slug === slug);

  if (!collection) {
    return {
      title: "Collection Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${collection.title} — Curated Tunisia Collection`,
    description: collection.subtitle,
    robots: { index: false, follow: false },
  };
}

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [collections, catalog] = await Promise.all([
    getExtendedCollections(),
    getServerCatalogService(),
  ]);

  const collection = collections.find((c) => c.slug === slug);
  if (!collection) {
    notFound();
  }

  const heroAsset = await getMediaAssetById(collection.heroImageId);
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
  const recommendedHubMeta = getDepartureHubMeta(collection.recommendedHub);
  const relatedCollections = collections
    .filter((c) => c.slug !== collection.slug)
    .slice(0, 3);

  return (
    <div className="bg-ivory pb-24 lg:pb-0">
      {/* Breadcrumb & Hero */}
      <section className="border-b border-sand bg-linen/50">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-slate"
          >
            <Link href="/" className="hover:text-terracotta">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/collections" className="hover:text-terracotta">
              Collections
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-charcoal">
              {collection.title}
            </span>
          </nav>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={isPackage ? "terracotta" : "mediterranean"}>
                  {isPackage ? (
                    <>
                      <Layers className="h-3 w-3" />
                      Customizable Package Blueprint
                    </>
                  ) : hasSeasonFocus ? (
                    <>
                      <Sun className="h-3 w-3" />
                      Seasonal Editorial Collection
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3 w-3" />
                      Editorial Curation Guide
                    </>
                  )}
                </Badge>
                <Badge tone="linen">{collection.durationBadge}</Badge>
              </div>

              <h1 className="font-serif text-[clamp(1.85rem,7vw,3rem)] font-medium leading-[1.12] tracking-tight text-charcoal">
                {collection.title}
              </h1>

              <p className="text-base sm:text-lg text-charcoal/90 leading-relaxed">
                {collection.subtitle}
              </p>

              <p className="text-[15px] sm:text-base text-slate leading-[1.68]">
                {collection.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <SaveButton
                  slug={collection.slug}
                  itemType="collection"
                  itemTitle={collection.title}
                  showLabel
                  variant="outline"
                />
                <span className="inline-flex items-center gap-1.5 text-xs text-slate">
                  <MapPin className="h-3.5 w-3.5 text-mediterranean" />
                  Recommended departure city:{" "}
                  <Link
                    href={`/destinations/${collection.recommendedHub}`}
                    className="font-semibold text-charcoal underline decoration-sand underline-offset-4 hover:text-terracotta"
                  >
                    {recommendedHubMeta?.name ?? collection.recommendedHub}
                  </Link>
                </span>
              </div>

              {/* Seasonal Editorial Context & Filtered /tours?season= Links */}
              {hasSeasonFocus && (
                <div
                  className="rounded-[4px] border border-terracotta/30 bg-ivory p-4 space-y-3 text-xs text-charcoal/85 leading-relaxed"
                  data-testid="collection-seasonal-context"
                >
                  <div className="flex items-start gap-2.5">
                    <Sun
                      className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
                      strokeWidth={1.75}
                    />
                    <div className="space-y-1">
                      <p>
                        <strong className="text-charcoal">
                          Seasonal Editorial Focus (
                          {seasonFocus
                            .map((s) => getSeasonLabel(s))
                            .join(" · ")}
                          ):
                        </strong>{" "}
                        This collection groups editorial suggestions suited to
                        these months. It is not proof of operating availability
                        on every specific date, and many year-round excursions
                        also operate outside these suggested seasons — check
                        each excursion&apos;s date availability or confirm with
                        our local operator.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                      Filter full catalogue:
                    </span>
                    {seasonFocus.map((seasonKey) => (
                      <Link
                        key={seasonKey}
                        href={`/tours?season=${seasonKey}`}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-[3px] border border-mediterranean/35 bg-linen/70 px-3 py-1.5 text-xs font-semibold text-mediterranean transition-colors hover:border-terracotta hover:bg-linen hover:text-terracotta"
                      >
                        <span>
                          View all {getSeasonShortLabel(seasonKey)} tours
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Explicit Editorial vs Package Distinction Callout */}
              <div
                className="rounded-[4px] border border-sand bg-ivory p-4 text-xs text-charcoal/85 leading-relaxed"
                data-testid="collection-kind-callout"
              >
                <div className="flex items-start gap-2.5">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-mediterranean"
                    strokeWidth={1.75}
                  />
                  <div>
                    {isPackage ? (
                      <>
                        <strong className="text-charcoal">
                          Package Framework Notice:
                        </strong>{" "}
                        This collection proposes a suggested multi-day excursion
                        sequence. You can toggle individual excursions below,
                        check departure city compatibility, and transfer them
                        into{" "}
                        <Link
                          href={`/build-your-trip?collection=${collection.slug}`}
                          className="font-semibold text-mediterranean underline"
                        >
                          Build Your Trip
                        </Link>{" "}
                        to schedule dates and prepare a custom{" "}
                        {brandConfig.name} trip quote request.
                      </>
                    ) : (
                      <>
                        <strong className="text-charcoal">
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
              <div className="relative aspect-[4/3] sm:aspect-[16/11] w-full overflow-hidden rounded-[4px] border border-sand bg-linen">
                {heroAsset && (
                  <Image
                    src={heroAsset.path}
                    alt={heroAsset.alt}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate">
                <span>
                  <strong className="text-charcoal">Ideal for:</strong>{" "}
                  {collection.idealFor}
                </span>
                <span className="font-mono text-[11px]">
                  {resolvedItems.length} curated excursions
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Collection Selector & Trip Builder Hand-off */}
      <section className="py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <CollectionPlannerClient
            collection={collection}
            items={resolvedItems}
          />
        </div>
      </section>

      {/* Sibling Collections */}
      <section className="border-t border-sand bg-linen/50 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-medium text-charcoal">
              More Curated Collections
            </h2>
            <Link
              href="/collections"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-mediterranean hover:text-terracotta"
            >
              View all {collections.length} collections →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {relatedCollections.map((rel) => (
              <Link
                key={rel.id}
                href={`/collections/${rel.slug}`}
                className="group rounded-[4px] border border-sand bg-ivory p-5 transition-colors hover:border-charcoal/40"
              >
                <Badge
                  tone={
                    rel.collectionKind === "package"
                      ? "terracotta"
                      : "mediterranean"
                  }
                >
                  {rel.collectionKind === "package"
                    ? "Package Blueprint"
                    : rel.seasonFocus?.length
                      ? "Seasonal Guide"
                      : "Editorial Guide"}
                </Badge>
                <h3 className="mt-3 font-serif text-xl font-medium text-charcoal group-hover:text-terracotta">
                  {rel.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate line-clamp-2">
                  {rel.subtitle}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean">
                  Explore <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

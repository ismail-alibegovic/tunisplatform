import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Info, Layers, MapPin } from "lucide-react";
import {
  CollectionPlannerClient,
  type CollectionResolvedItem,
} from "@/components/collections/CollectionPlannerClient";
import { Badge } from "@/components/ui/Badge";
import { SaveButton } from "@/components/ui/SaveButton";
import { brandConfig } from "@/config/brand";
import { getDepartureHubMeta } from "@/config/navigation";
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
                  Recommended base:{" "}
                  <Link
                    href={`/destinations/${collection.recommendedHub}`}
                    className="font-semibold text-charcoal underline decoration-sand underline-offset-4 hover:text-terracotta"
                  >
                    {recommendedHubMeta?.name ?? collection.recommendedHub}
                  </Link>
                </span>
              </div>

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
                        verify departure compatibility, and transfer them into
                        the{" "}
                        <Link
                          href={`/build-your-trip?collection=${collection.slug}`}
                          className="font-semibold text-mediterranean underline"
                        >
                          Custom Trip Builder
                        </Link>{" "}
                        to schedule exact dates and request a consolidated{" "}
                        {brandConfig.name} operator quote.
                      </>
                    ) : (
                      <>
                        <strong className="text-charcoal">
                          Editorial Collection Notice:
                        </strong>{" "}
                        This is a thematic editorial showcase rather than a
                        pre-bundled itinerary. Compare the excursions below,
                        book any single day trip directly, or check the ones you
                        want to combine in the Trip Builder.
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
              View all 9 collections →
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

import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";
import {
  CollectionsIndexClient,
  type CollectionCardEntry,
} from "@/components/collections/CollectionsIndexClient";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { brandConfig } from "@/config/brand";
import {
  getExtendedCollections,
  getMediaManifest,
  getServerCatalogService,
} from "@/lib/data";

export const metadata: Metadata = {
  title: "Curated Collections & Seasonal Guides",
  description: `Browse ${brandConfig.name}'s curated Tunisia collections — including Summer in Tunisia, Tunisia Beyond Summer, 2-day Sahara circuits, and coastal blueprints.`,
  robots: { index: false, follow: false },
};

export default async function CollectionsPage() {
  const [collections, catalog, mediaManifest] = await Promise.all([
    getExtendedCollections(),
    getServerCatalogService(),
    getMediaManifest(),
  ]);

  const entries: CollectionCardEntry[] = collections.map((collection) => {
    const heroAsset = mediaManifest.find(
      (m) => m.id === collection.heroImageId,
    );
    const tourTitles = collection.items
      .map((item) => catalog.getTourBySlug(item.tourSlug)?.title)
      .filter((title): title is string => Boolean(title));

    return {
      collection,
      heroImageSrc: heroAsset?.path ?? null,
      heroImageAlt: heroAsset?.alt ?? collection.title,
      tourTitles,
    };
  });

  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terracotta">
                  {collections.length} Curated Collections
                </Badge>
                <Badge tone="mediterranean">
                  Seasonal, Editorial &amp; Package Formats
                </Badge>
              </div>
              <h1 className="mt-4 font-serif text-[clamp(1.85rem,7vw,3rem)] font-medium leading-[1.12] tracking-tight text-charcoal">
                Curated Tunisia Collections
              </h1>
              <p className="mt-3.5 text-[15px] sm:text-lg text-charcoal/85 leading-[1.68]">
                Start with our seasonal guides —{" "}
                <strong className="font-semibold text-charcoal">
                  Summer in Tunisia
                </strong>{" "}
                and{" "}
                <strong className="font-semibold text-charcoal">
                  Tunisia Beyond Summer
                </strong>{" "}
                — or explore thematic collections and ready-to-customize
                multi-excursion blueprints. Pick any combination of excursions
                inside a collection to check departure city compatibility and
                send them straight to Build Your Trip.
              </p>
            </div>

            <Link
              href="/build-your-trip"
              className={buttonVariants({
                variant: "mediterranean",
                size: "lg",
                className: "min-h-[44px] w-full sm:w-auto",
              })}
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span>Open Trip Builder</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-9 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <CollectionsIndexClient entries={entries} />
        </div>
      </section>
    </div>
  );
}

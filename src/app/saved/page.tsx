import type { Metadata } from "next";
import { SavedWishlistClient } from "@/components/saved/SavedWishlistClient";
import { Badge } from "@/components/ui/Badge";
import { brandConfig } from "@/config/brand";
import {
  getExtendedCollections,
  getMediaManifest,
  getServerCatalogService,
} from "@/lib/data";

export const metadata: Metadata = {
  title: "Saved Excursions & Collections",
  description: `Review your saved Tunisia excursions and curated collections on ${brandConfig.name}, and send your shortlist to the Custom Trip Builder.`,
  robots: { index: false, follow: false },
};

export default async function SavedPage() {
  const [catalog, collections, mediaManifest] = await Promise.all([
    getServerCatalogService(),
    getExtendedCollections(),
    getMediaManifest(),
  ]);

  return (
    <div className="bg-ivory">
      <section className="border-b border-sand bg-linen/65 py-8 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge tone="terracotta">Saved Wishlist</Badge>
          <h1 className="mt-4 font-serif text-[clamp(1.875rem,6vw,3rem)] leading-[1.12] sm:text-5xl font-medium tracking-tight text-charcoal">
            Your Saved Excursions &amp; Collections
          </h1>
          <p className="mt-3 max-w-[65ch] text-base sm:text-[17px] text-charcoal/80 leading-[1.65]">
            Items saved across {brandConfig.name} are stored locally in your
            browser. Compare routes, open checkout for any single tour, or send
            your shortlisted excursions directly into the Custom Trip Builder.
          </p>
        </div>
      </section>

      <section className="py-8 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SavedWishlistClient
            tours={catalog.getAllTours()}
            collections={collections}
            mediaManifest={mediaManifest}
          />
        </div>
      </section>
    </div>
  );
}

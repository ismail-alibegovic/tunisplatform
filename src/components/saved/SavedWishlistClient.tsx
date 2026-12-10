"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookmarkCheck,
  Compass,
  Heart,
  Trash2,
} from "lucide-react";
import { TourCard } from "@/components/tours/TourCard";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { ExtendedCollection, MediaAsset } from "@/lib/data";
import type { Tour } from "@/types/domain";

export interface SavedWishlistClientProps {
  tours: Tour[];
  collections: ExtendedCollection[];
  mediaManifest: MediaAsset[];
}

export function SavedWishlistClient({
  tours,
  collections,
  mediaManifest,
}: SavedWishlistClientProps) {
  const {
    savedTourSlugs,
    toggleSaveTour,
    savedCollectionSlugs,
    toggleSaveCollection,
    preferredDepartureCity,
    isHydrated,
  } = useTravelPreferences();

  const savedTours = useMemo(
    () =>
      isHydrated
        ? tours.filter((tour) => savedTourSlugs.includes(tour.slug))
        : [],
    [isHydrated, tours, savedTourSlugs],
  );

  const savedCollections = useMemo(
    () =>
      isHydrated
        ? collections.filter((col) => savedCollectionSlugs.includes(col.slug))
        : [],
    [isHydrated, collections, savedCollectionSlugs],
  );

  const totalSaved = savedTours.length + savedCollections.length;

  const clearAll = () => {
    for (const slug of savedTourSlugs) {
      toggleSaveTour(slug);
    }
    for (const slug of savedCollectionSlugs) {
      toggleSaveCollection(slug);
    }
  };

  const tripBuilderHref = useMemo(() => {
    if (savedTours.length === 0) return "/build-your-trip";
    const params = new URLSearchParams();
    params.set("tours", savedTours.map((t) => t.slug).join(","));
    params.set("city", preferredDepartureCity);
    return `/build-your-trip?${params.toString()}`;
  }, [savedTours, preferredDepartureCity]);

  if (!isHydrated) {
    return (
      <div className="rounded-[4px] border border-sand bg-linen/60 p-8 text-center font-mono text-xs uppercase tracking-[0.1em] text-slate">
        Loading your saved excursions and collections…
      </div>
    );
  }

  if (totalSaved === 0) {
    return (
      <EmptyState
        icon={<Heart className="h-5 w-5" strokeWidth={1.5} />}
        title="Your Saved Wishlist Is Empty"
        description="Save excursions or curated collections as you browse Tunisia. Your wishlist stays stored locally in your browser so you can compare routes or send them straight into the Trip Builder."
        actionLabel="Explore All Excursions"
        actionHref="/tours"
        secondaryAction={
          <Link
            href="/collections"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            Browse Collections
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-12">
      {/* Action Toolbar */}
      <div className="flex flex-col gap-4 rounded-[4px] border border-sand bg-linen/70 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-mediterranean">
            Browser Wishlist Summary
          </p>
          <p className="mt-1 font-serif text-xl font-medium text-charcoal">
            {savedTours.length} Excursion{savedTours.length === 1 ? "" : "s"} ·{" "}
            {savedCollections.length} Collection
            {savedCollections.length === 1 ? "" : "s"} Saved
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {savedTours.length > 0 && (
            <Link
              href={tripBuilderHref}
              data-testid="saved-send-to-builder"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              <Compass className="h-4 w-4" />
              <span>Send Saved Tours to Trip Builder</span>
            </Link>
          )}
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={clearAll}
            data-testid="saved-clear-all"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear All</span>
          </Button>
        </div>
      </div>

      {/* Saved Excursions */}
      {savedTours.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-sand pb-3">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
              Saved Excursions ({savedTours.length})
            </h2>
            <Link
              href="/tours"
              className="text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
            >
              Add more tours →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedTours.map((tour) => (
              <div key={tour.id} className="flex flex-col gap-2">
                <TourCard tour={tour} className="flex-1" />
                <div className="flex items-center justify-between gap-2 rounded-[3px] border border-sand bg-linen/60 px-3 py-2">
                  <Link
                    href={`/tours/${tour.slug}`}
                    className="text-xs font-semibold text-mediterranean hover:text-terracotta"
                  >
                    Book Excursion →
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleSaveTour(tour.slug)}
                    className="inline-flex items-center gap-1 text-xs text-slate hover:text-terracotta cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Saved Collections */}
      {savedCollections.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-sand pb-3">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
              Saved Collections ({savedCollections.length})
            </h2>
            <Link
              href="/collections"
              className="text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
            >
              Browse collections →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {savedCollections.map((col) => {
              const asset = mediaManifest.find((m) => m.id === col.heroImageId);
              return (
                <article
                  key={col.id}
                  className="flex flex-col sm:flex-row overflow-hidden rounded-[4px] border border-sand bg-ivory"
                >
                  <div className="relative aspect-[16/10] sm:aspect-auto sm:w-48 sm:shrink-0 bg-linen">
                    {asset && (
                      <Image
                        src={asset.path}
                        alt={asset.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, 192px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge
                          tone={
                            col.collectionKind === "package"
                              ? "terracotta"
                              : "mediterranean"
                          }
                        >
                          <BookmarkCheck className="h-3 w-3" />
                          {col.collectionKind === "package"
                            ? "Package Blueprint"
                            : "Editorial Guide"}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => toggleSaveCollection(col.slug)}
                          aria-label={`Remove ${col.title} from saved collections`}
                          className="inline-flex items-center gap-1 text-xs text-slate hover:text-terracotta cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                      <Link
                        href={`/collections/${col.slug}`}
                        className="mt-2 block"
                      >
                        <h3 className="font-serif text-xl font-medium text-charcoal hover:text-terracotta">
                          {col.title}
                        </h3>
                      </Link>
                      <p className="mt-1 text-sm text-slate line-clamp-2">
                        {col.subtitle}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-sand pt-3">
                      <Link
                        href={`/collections/${col.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
                      >
                        <span>Open Collection</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/build-your-trip?collection=${col.slug}`}
                        className="text-xs font-semibold text-terracotta hover:text-terracotta-hover"
                      >
                        Load in Trip Builder →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

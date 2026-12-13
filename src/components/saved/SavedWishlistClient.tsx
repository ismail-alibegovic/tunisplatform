"use client";

import { useMemo } from "react";
import Image from "next/image";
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
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { ExtendedCollection, MediaAsset } from "@/lib/data";
import { formatToursCount, pluralizePl } from "@/lib/i18n/formatting";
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
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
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
        {messages.common.loading}
      </div>
    );
  }

  if (totalSaved === 0) {
    return (
      <EmptyState
        icon={<Heart className="h-5 w-5" strokeWidth={1.5} />}
        title={messages.saved.emptyTitle}
        description={messages.saved.emptyBody}
        actionLabel={messages.saved.browseToursBtn}
        actionHref={`/${locale}/tours`}
        secondaryAction={
          <LocaleLink
            href="/collections"
            className={buttonVariants({
              variant: "outline",
              size: "md",
              className: "min-h-[44px] w-full sm:w-auto",
            })}
          >
            {messages.nav.collections}
          </LocaleLink>
        }
      />
    );
  }

  const savedCollectionsSummary = isPl
    ? `${savedCollections.length} ${pluralizePl(savedCollections.length, "zapisana kolekcja", "zapisane kolekcje", "zapisanych kolekcji")}`
    : `${savedCollections.length} Collection${savedCollections.length === 1 ? "" : "s"} Saved`;

  return (
    <div className="space-y-12">
      {/* Action Toolbar */}
      <div className="flex flex-col gap-4 rounded-[4px] border border-sand bg-linen/70 p-4 sm:p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-mediterranean">
            {isPl
              ? "Zapisane w przeglądarce"
              : "Browser Wishlist Summary"}
          </p>
          <p className="mt-1 font-serif text-xl font-medium text-charcoal">
            {formatToursCount(savedTours.length, locale)} ·{" "}
            {savedCollectionsSummary}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          {savedTours.length > 0 && (
            <LocaleLink
              href={tripBuilderHref}
              data-testid="saved-send-to-builder"
              className={buttonVariants({
                variant: "primary",
                size: "md",
                className:
                  "min-h-[44px] w-full sm:w-auto whitespace-normal text-center",
              })}
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span>
                {isPl
                  ? "Prześlij zapisane do Planera podróży"
                  : "Send Saved Tours to Trip Builder"}
              </span>
            </LocaleLink>
          )}
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={clearAll}
            data-testid="saved-clear-all"
            className="min-h-[44px] w-full sm:w-auto"
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            <span>{messages.saved.clearAllBtn}</span>
          </Button>
        </div>
      </div>

      {/* Saved Excursions */}
      {savedTours.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-sand pb-3">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
              {messages.saved.savedToursTitle} ({savedTours.length})
            </h2>
            <LocaleLink
              href="/tours"
              className="inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
            >
              {isPl ? "Dodaj więcej wycieczek →" : "Add more tours →"}
            </LocaleLink>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedTours.map((tour) => (
              <div key={tour.id} className="flex flex-col gap-2">
                <TourCard tour={tour} className="flex-1" />
                <div className="flex items-center justify-between gap-2 rounded-[3px] border border-sand bg-linen/60 px-3 py-1">
                  <LocaleLink
                    href={`/tours/${tour.slug}`}
                    className="inline-flex min-h-[44px] items-center text-sm sm:text-xs font-semibold text-mediterranean hover:text-terracotta"
                  >
                    {messages.common.bookNow} →
                  </LocaleLink>
                  <button
                    type="button"
                    onClick={() => toggleSaveTour(tour.slug)}
                    aria-label={
                      isPl
                        ? `Usuń ${tour.title} z zapisanych`
                        : `Remove ${tour.title} from saved excursions`
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 px-2 -mr-2 text-sm sm:text-xs text-slate hover:text-terracotta cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>{messages.saved.removeBtn}</span>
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
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-sand pb-3">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
              {messages.saved.savedCollectionsTitle} ({savedCollections.length})
            </h2>
            <LocaleLink
              href="/collections"
              className="inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
            >
              {isPl ? "Zobacz wszystkie kolekcje →" : "Browse collections →"}
            </LocaleLink>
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
                        loading="lazy"
                        sizes="(max-width: 640px) calc(100vw - 2rem), 192px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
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
                            ? isPl
                              ? "Plan kilkudniowy"
                              : "Package Blueprint"
                            : isPl
                              ? "Przewodnik tematyczny"
                              : "Editorial Guide"}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => toggleSaveCollection(col.slug)}
                          aria-label={
                            isPl
                              ? `Usuń ${col.title} z zapisanych kolekcji`
                              : `Remove ${col.title} from saved collections`
                          }
                          className="inline-flex min-h-[44px] items-center gap-1.5 px-2 -mr-2 text-sm sm:text-xs text-slate hover:text-terracotta cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                          <span>{messages.saved.removeBtn}</span>
                        </button>
                      </div>
                      <LocaleLink
                        href={`/collections/${col.slug}`}
                        className="mt-1 inline-flex min-h-[44px] items-center"
                      >
                        <h3 className="font-serif text-xl font-medium text-charcoal hover:text-terracotta">
                          {col.title}
                        </h3>
                      </LocaleLink>
                      <p className="mt-1.5 text-base sm:text-sm text-slate leading-relaxed line-clamp-3 sm:line-clamp-2">
                        {col.subtitle}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-sand pt-2">
                      <LocaleLink
                        href={`/collections/${col.slug}`}
                        className="inline-flex min-h-[44px] items-center gap-1 text-sm sm:text-xs font-semibold uppercase tracking-[0.08em] text-mediterranean hover:text-terracotta"
                      >
                        <span>{messages.collections.viewCollectionCta}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </LocaleLink>
                      <LocaleLink
                        href={`/build-your-trip?collection=${col.slug}`}
                        className="inline-flex min-h-[44px] items-center text-sm sm:text-xs font-semibold text-terracotta hover:text-terracotta-hover"
                      >
                        {isPl
                          ? "Wczytaj w Planerze podróży →"
                          : "Load in Trip Builder →"}
                      </LocaleLink>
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

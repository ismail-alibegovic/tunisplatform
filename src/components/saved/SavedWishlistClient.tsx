"use client";

import { useMemo } from "react";
import Image from "next/image";
import { ArrowRight, Compass, Heart, Trash2 } from "lucide-react";
import {
  CircuitCard,
  type CircuitSummary,
} from "@/components/journeys/CircuitCard";
import { TourCard } from "@/components/tours/TourCard";
import { Button, buttonVariants } from "@/components/ui/Button";
import { DemoNote } from "@/components/ui/DemoNote";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { ExtendedCollection, MediaAsset } from "@/lib/data";
import { formatToursCount, pluralizePl } from "@/lib/i18n/formatting";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import type { Tour } from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export interface SavedWishlistClientProps {
  tours: Tour[];
  collections: ExtendedCollection[];
  mediaManifest: MediaAsset[];
  /** Circuits of three days and more; saved beside the excursions. */
  circuits?: CircuitSummary[];
}

export function SavedWishlistClient({
  tours,
  collections,
  mediaManifest,
  circuits = [],
}: SavedWishlistClientProps) {
  const { locale, messages } = useLocale();
  const copy = getPageCopy(locale).saved;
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

  const savedCircuits = useMemo(
    () =>
      isHydrated
        ? circuits.filter((circuit) => savedTourSlugs.includes(circuit.slug))
        : [],
    [isHydrated, circuits, savedTourSlugs],
  );
  const journeys = getJourneysCopy(locale).saved;

  const totalSaved =
    savedTours.length + savedCollections.length + savedCircuits.length;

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
      // Holds the height of the empty list, so the page does not jump when
      // this browser's saved items are read.
      <div className="grid min-h-[30rem] place-items-center rounded-[1.75rem] bg-linen p-10 text-center tabular-nums text-sm text-slate sm:min-h-[27rem]">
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
        className="rounded-[1.75rem] border-transparent bg-linen py-16"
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

  const savedCollectionsSummary =
    locale === "pl"
      ? `${savedCollections.length} ${pluralizePl(savedCollections.length, "zapisana kolekcja", "zapisane kolekcje", "zapisanych kolekcji")}`
      : tx(locale, "{0, plural, one {# collection} other {# collections}}", undefined, savedCollections.length);

  return (
    <div className="space-y-16">
      {/* Editorial Summary & Actions */}
      <div className="flex flex-col gap-5 border-y border-ink/15 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-petrol">
            {copy.summaryLabel}
          </p>
          <p className="mt-1 text-2xl font-extrabold tracking-[-0.03em] text-ink">
            {formatToursCount(savedTours.length, locale)}
            {savedCircuits.length > 0 && (
              <span data-testid="saved-circuits-count">
                {" · "}
                {savedCircuits.length === 1
                  ? journeys.one
                  : fill(journeys.count, { count: savedCircuits.length })}
              </span>
            )}
            <span className="font-normal text-slate">
              {" · "}
              {savedCollectionsSummary}
            </span>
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
              <span>{copy.sendToBuilder}</span>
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
        <section className="space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className="type-display-section text-ink">
              {messages.saved.savedToursTitle}{" "}
              <span className="font-serif italic font-normal text-slate">
                ({savedTours.length})
              </span>
            </h2>
            <LocaleLink
              href="/tours"
              className={buttonVariants({ variant: "editorial" })}
            >
              <span>{copy.addMoreTours}</span>
              <ArrowRight className="h-4 w-4" />
            </LocaleLink>
          </div>

          <div className="grid grid-cols-1 gap-x-7 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {savedTours.map((tour) => (
              <div key={tour.id} className="flex flex-col gap-3">
                <TourCard tour={tour} className="flex-1" action={false} />
                <div className="flex items-center justify-between gap-2 border-t border-ink/10 pt-2">
                  <LocaleLink
                    href={`/tours/${tour.slug}`}
                    className={buttonVariants({ className: "min-h-11" })}
                  >
                    <span>{messages.common.bookNow}</span>
                    <ArrowRight className="h-4 w-4" />
                  </LocaleLink>
                  <button
                    type="button"
                    onClick={() => toggleSaveTour(tour.slug)}
                    aria-label={fill(copy.removeTourAria, {
                      title: tour.title,
                    })}
                    className="inline-flex min-h-[44px] items-center gap-1.5 px-2 -mr-2 text-sm text-slate hover:text-accent cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{messages.saved.removeBtn}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
          <DemoNote locale={locale} />
        </section>
      )}

      {/* Saved circuits: whole journeys, kept apart from the day trips. */}
      {savedCircuits.length > 0 && (
        <section data-testid="saved-circuits" className="space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className="type-display-section text-ink">
              {journeys.title}{" "}
              <span className="font-serif italic font-normal text-slate">
                ({savedCircuits.length})
              </span>
            </h2>
            <LocaleLink
              href="/circuits#routes"
              className={buttonVariants({ variant: "editorial" })}
            >
              <span>{journeys.browse}</span>
              <ArrowRight className="h-4 w-4" />
            </LocaleLink>
          </div>
          <ul className="grid grid-cols-1 gap-x-7 gap-y-10 md:grid-cols-2">
            {savedCircuits.map((circuit) => (
              <li
                key={circuit.slug}
                data-testid={`saved-circuit-${circuit.slug}`}
                className="flex min-w-0 flex-col gap-3"
              >
                <CircuitCard circuit={circuit} locale={locale} />
                <div className="flex items-center justify-between gap-2 border-t border-ink/10 pt-2">
                  <span className="text-sm font-bold text-petrol">
                    {journeys.kind}
                  </span>
                  <button
                    type="button"
                    data-testid={`saved-circuit-remove-${circuit.slug}`}
                    onClick={() => toggleSaveTour(circuit.slug)}
                    aria-label={fill(copy.removeTourAria, {
                      title: circuit.title,
                    })}
                    className="inline-flex min-h-[44px] items-center gap-1.5 px-2 -mr-2 text-sm text-slate hover:text-accent cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{messages.saved.removeBtn}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <DemoNote locale={locale} />
        </section>
      )}

      {/* Saved Collections */}
      {savedCollections.length > 0 && (
        <section className="space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className="type-display-section text-ink">
              {messages.saved.savedCollectionsTitle}{" "}
              <span className="font-serif italic font-normal text-slate">
                ({savedCollections.length})
              </span>
            </h2>
            <LocaleLink
              href="/collections"
              className={buttonVariants({ variant: "editorial" })}
            >
              <span>{copy.browseCollections}</span>
              <ArrowRight className="h-4 w-4" />
            </LocaleLink>
          </div>

          <ul className="border-t border-ink/15">
            {savedCollections.map((col) => {
              const asset = mediaManifest.find((m) => m.id === col.heroImageId);
              return (
                <li
                  key={col.id}
                  className="grid gap-6 border-b border-ink/10 py-7 sm:grid-cols-[14rem_1fr] sm:items-center"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem] bg-linen sm:aspect-[4/3]">
                    {asset && (
                      <Image
                        src={asset.path}
                        alt={asset.alt}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) calc(100vw - 2.5rem), 224px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-petrol">
                          {col.collectionKind === "package"
                            ? copy.packageKind
                            : copy.editorialKind}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSaveCollection(col.slug)}
                          aria-label={fill(copy.removeCollectionAria, {
                            title: col.title,
                          })}
                          className="inline-flex min-h-[44px] items-center gap-1.5 px-2 -mr-2 text-sm text-slate hover:text-accent cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>{messages.saved.removeBtn}</span>
                        </button>
                      </div>
                      <LocaleLink
                        href={`/collections/${col.slug}`}
                        className="group inline-block"
                      >
                        <h3 className="text-2xl font-extrabold leading-tight tracking-[-0.035em] text-ink group-hover:text-accent">
                          {col.title}
                        </h3>
                      </LocaleLink>
                      <p className="mt-1.5 max-w-xl text-base leading-relaxed text-slate line-clamp-3 sm:line-clamp-2">
                        {col.subtitle}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
                      <LocaleLink
                        href={`/collections/${col.slug}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-petrol hover:text-accent"
                      >
                        <span>{messages.collections.viewCollectionCta}</span>
                        <ArrowRight className="h-4 w-4" />
                      </LocaleLink>
                      <LocaleLink
                        href={`/build-your-trip?collection=${col.slug}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-accent hover:underline"
                      >
                        <span>{copy.loadInBuilder}</span>
                        <ArrowRight className="h-4 w-4" />
                      </LocaleLink>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

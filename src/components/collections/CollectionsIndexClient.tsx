"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Layers,
  MapPin,
  Sun,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { SaveButton } from "@/components/ui/SaveButton";
import { getDepartureHubMeta } from "@/config/navigation";
import { getSeasonShortLabel } from "@/lib/availability";
import type { CollectionKind, ExtendedCollection } from "@/lib/data";
import { cn } from "@/lib/utils";

export interface CollectionCardEntry {
  collection: ExtendedCollection;
  heroImageSrc: string | null;
  heroImageAlt: string;
  tourTitles: string[];
}

type CollectionTab = "all" | "seasonal" | CollectionKind;

export function CollectionsIndexClient({
  entries,
}: {
  entries: CollectionCardEntry[];
}) {
  const [tabFilter, setTabFilter] = useState<CollectionTab>("all");

  const seasonalEntries = useMemo(
    () =>
      entries.filter(
        (entry) =>
          Array.isArray(entry.collection.seasonFocus) &&
          entry.collection.seasonFocus.length > 0,
      ),
    [entries],
  );

  const nonSeasonalEntries = useMemo(
    () =>
      entries.filter(
        (entry) =>
          !entry.collection.seasonFocus ||
          entry.collection.seasonFocus.length === 0,
      ),
    [entries],
  );

  const gridEntries = useMemo(() => {
    if (tabFilter === "all") return nonSeasonalEntries;
    if (tabFilter === "seasonal") return [];
    return entries.filter(
      (entry) => entry.collection.collectionKind === tabFilter,
    );
  }, [entries, nonSeasonalEntries, tabFilter]);

  const showSeasonalSpotlight =
    seasonalEntries.length > 0 &&
    (tabFilter === "all" || tabFilter === "seasonal");

  const packageCount = entries.filter(
    (e) => e.collection.collectionKind === "package",
  ).length;
  const editorialCount = entries.filter(
    (e) => e.collection.collectionKind === "editorial",
  ).length;

  return (
    <div className="space-y-10">
      {/* Kind & Seasonal Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand pb-5">
        <div
          role="tablist"
          aria-label="Filter collections by format"
          className="inline-flex flex-wrap gap-2"
        >
          {(
            [
              { id: "all", label: `All Collections (${entries.length})` },
              {
                id: "seasonal",
                label: `Seasonal Guides (${seasonalEntries.length})`,
              },
              {
                id: "package",
                label: `Multi-Excursion Packages (${packageCount})`,
              },
              {
                id: "editorial",
                label: `Editorial Guides (${editorialCount})`,
              },
            ] as const
          ).map((tab) => {
            const active = tabFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTabFilter(tab.id)}
                className={cn(
                  "min-h-[44px] rounded-[3px] border px-3.5 py-2 text-xs font-semibold tracking-[0.04em] transition-colors cursor-pointer",
                  active
                    ? "border-terracotta bg-terracotta text-ivory"
                    : "border-sand bg-linen/70 text-charcoal hover:bg-linen",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate max-w-md">
          <strong>Seasonal &amp; Editorial Guides</strong> highlight ideas by
          theme or time of year; <strong>Package Blueprints</strong> propose a
          day-by-day sequence you can open in the Trip Builder.
        </p>
      </div>

      {/* Seasonal Collections Spotlight (Integrated at Top of Collections) */}
      {showSeasonalSpotlight && (
        <section
          aria-label="Seasonal collections"
          data-testid="seasonal-collections-spotlight"
          className="space-y-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-terracotta">
                <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Tunisia Through the Seasons</span>
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                Seasonal Collections
              </h2>
            </div>
            <p className="max-w-xl text-xs text-slate leading-relaxed">
              Editorial seasonal suggestions to match your travel dates —
              illustrative seasonal schedules remain subject to operator
              confirmation.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {seasonalEntries.map(
              ({ collection, heroImageSrc, heroImageAlt }) => {
                const seasons = collection.seasonFocus ?? [];
                const isSummer =
                  seasons.length === 1 && seasons[0] === "summer";

                return (
                  <article
                    key={collection.id}
                    data-testid={`seasonal-collection-${collection.slug}`}
                    className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory transition-colors hover:border-charcoal/40"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-linen">
                      <Link
                        href={`/collections/${collection.slug}`}
                        className="block h-full w-full"
                      >
                        {heroImageSrc && (
                          <Image
                            src={heroImageSrc}
                            alt={heroImageAlt}
                            fill
                            priority
                            sizes="(max-width: 1024px) 100vw, 50vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        )}
                      </Link>
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/70 via-charcoal/20 to-transparent p-4 sm:p-5">
                        <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-ivory/90">
                          {collection.durationBadge}
                        </span>
                      </div>
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 pointer-events-none">
                        <Badge
                          tone={isSummer ? "terracotta" : "mediterranean"}
                          className="bg-ivory/95"
                        >
                          <Sun className="h-3 w-3" />
                          Seasonal Collection
                        </Badge>
                      </div>
                      <div className="absolute right-3 top-3 z-10">
                        <SaveButton
                          slug={collection.slug}
                          itemType="collection"
                          itemTitle={collection.title}
                          variant="overlay"
                        />
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5 sm:p-6 space-y-4">
                      <div>
                        <Link
                          href={`/collections/${collection.slug}`}
                          className="block"
                        >
                          <h3 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal transition-colors group-hover:text-terracotta">
                            {collection.title}
                          </h3>
                        </Link>
                        <p className="mt-2 text-sm sm:text-[15px] text-charcoal/85 leading-relaxed">
                          {collection.subtitle}
                        </p>
                        <p className="mt-2 text-xs text-slate leading-relaxed">
                          {collection.description}
                        </p>
                      </div>

                      <div className="space-y-3 border-t border-sand pt-4">
                        {/* Direct filtered season links into /tours?season=... */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                            Browse filtered tours:
                          </span>
                          {seasons.map((seasonKey) => (
                            <Link
                              key={seasonKey}
                              href={`/tours?season=${seasonKey}`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-[3px] border border-mediterranean/35 bg-linen/70 px-3 py-1.5 text-xs font-semibold text-mediterranean transition-colors hover:border-terracotta hover:bg-ivory hover:text-terracotta"
                            >
                              <span>
                                {getSeasonShortLabel(seasonKey)} tours
                              </span>
                              <ArrowRight className="h-3 w-3 shrink-0" />
                            </Link>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <Link
                            href={`/collections/${collection.slug}`}
                            className={buttonVariants({
                              variant: "primary",
                              size: "md",
                              className: "min-h-[44px] flex-1",
                            })}
                          >
                            <span>Explore Collection</span>
                            <ArrowRight className="h-4 w-4 shrink-0" />
                          </Link>
                          <Link
                            href={`/build-your-trip?collection=${collection.slug}`}
                            className={buttonVariants({
                              variant: "outline",
                              size: "md",
                              className: "min-h-[44px]",
                            })}
                          >
                            <Compass className="h-4 w-4 shrink-0" />
                            <span>Trip Builder</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              },
            )}
          </div>
        </section>
      )}

      {/* Thematic & Package Collections Grid */}
      {gridEntries.length > 0 && (
        <section
          aria-label="Curated thematic and package collections"
          className="space-y-5"
        >
          {tabFilter === "all" && (
            <div className="border-t border-sand pt-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-mediterranean">
                By Theme &amp; Itinerary Style
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                Thematic Guides &amp; Multi-Excursion Blueprints
              </h2>
            </div>
          )}

          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {gridEntries.map(
              ({ collection, heroImageSrc, heroImageAlt, tourTitles }) => {
                const isPackage = collection.collectionKind === "package";
                const hubMeta = getDepartureHubMeta(collection.recommendedHub);
                const hasSeasons =
                  Array.isArray(collection.seasonFocus) &&
                  collection.seasonFocus.length > 0;

                return (
                  <article
                    key={collection.id}
                    className="group flex flex-col overflow-hidden rounded-[4px] border border-sand bg-ivory transition-colors hover:border-charcoal/35"
                  >
                    <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-linen">
                      <Link
                        href={`/collections/${collection.slug}`}
                        className="block h-full w-full"
                      >
                        {heroImageSrc && (
                          <Image
                            src={heroImageSrc}
                            alt={heroImageAlt}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        )}
                      </Link>
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 pointer-events-none">
                        <Badge
                          tone={isPackage ? "terracotta" : "mediterranean"}
                          className="bg-ivory/95"
                        >
                          {isPackage ? (
                            <>
                              <Layers className="h-3 w-3" />
                              Package Blueprint
                            </>
                          ) : hasSeasons ? (
                            <>
                              <Sun className="h-3 w-3" />
                              Seasonal Guide
                            </>
                          ) : (
                            <>
                              <BookOpen className="h-3 w-3" />
                              Editorial Guide
                            </>
                          )}
                        </Badge>
                      </div>
                      <div className="absolute right-3 top-3 z-10">
                        <SaveButton
                          slug={collection.slug}
                          itemType="collection"
                          itemTitle={collection.title}
                          variant="overlay"
                        />
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate">
                          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-charcoal/80">
                            {collection.items.length} excursions
                          </span>
                          <span className="text-sand">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-mediterranean" />
                            Best from{" "}
                            {hubMeta?.name ?? collection.recommendedHub}
                          </span>
                        </div>

                        <Link
                          href={`/collections/${collection.slug}`}
                          className="mt-2 block"
                        >
                          <h3 className="font-serif text-2xl font-medium text-charcoal group-hover:text-terracotta transition-colors">
                            {collection.title}
                          </h3>
                        </Link>
                        <p className="mt-1.5 text-sm text-charcoal/85 leading-relaxed">
                          {collection.subtitle}
                        </p>
                        <p className="mt-2 text-xs text-slate">
                          <strong className="text-charcoal">Ideal for:</strong>{" "}
                          {collection.idealFor}
                        </p>

                        {tourTitles.length > 0 && (
                          <ul className="mt-3 space-y-1 border-t border-sand/70 pt-3 text-xs text-slate">
                            {tourTitles.slice(0, 3).map((title) => (
                              <li key={title} className="truncate">
                                · {title}
                              </li>
                            ))}
                            {tourTitles.length > 3 && (
                              <li className="text-mediterranean font-medium">
                                + {tourTitles.length - 3} more inside
                              </li>
                            )}
                          </ul>
                        )}
                      </div>

                      <div className="mt-5 space-y-2.5 border-t border-sand pt-4">
                        {hasSeasons && collection.seasonFocus && (
                          <div className="flex flex-wrap gap-1.5">
                            {collection.seasonFocus.map((s) => (
                              <Link
                                key={s}
                                href={`/tours?season=${s}`}
                                className="inline-flex items-center gap-1 rounded-[2px] border border-sand bg-linen/70 px-2 py-1 text-[11px] font-semibold text-mediterranean hover:text-terracotta"
                              >
                                {getSeasonShortLabel(s)} tours →
                              </Link>
                            ))}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/collections/${collection.slug}`}
                            className={buttonVariants({
                              variant: "primary",
                              size: "sm",
                              className: "min-h-[44px] flex-1",
                            })}
                          >
                            <span>Explore Collection</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                          <Link
                            href={`/build-your-trip?collection=${collection.slug}`}
                            className={buttonVariants({
                              variant: "outline",
                              size: "sm",
                              className: "min-h-[44px]",
                            })}
                            title="Open in Trip Builder"
                          >
                            <Compass className="h-3.5 w-3.5 shrink-0" />
                            <span>Build</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              },
            )}
          </div>
        </section>
      )}
    </div>
  );
}

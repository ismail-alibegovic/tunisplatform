"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Layers, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { SaveButton } from "@/components/ui/SaveButton";
import { getDepartureHubMeta } from "@/config/navigation";
import type { CollectionKind, ExtendedCollection } from "@/lib/data";
import { cn } from "@/lib/utils";

export interface CollectionCardEntry {
  collection: ExtendedCollection;
  heroImageSrc: string | null;
  heroImageAlt: string;
  tourTitles: string[];
}

export function CollectionsIndexClient({
  entries,
}: {
  entries: CollectionCardEntry[];
}) {
  const [kindFilter, setKindFilter] = useState<"all" | CollectionKind>("all");

  const filtered = useMemo(() => {
    if (kindFilter === "all") return entries;
    return entries.filter(
      (entry) => entry.collection.collectionKind === kindFilter,
    );
  }, [entries, kindFilter]);

  const packageCount = entries.filter(
    (e) => e.collection.collectionKind === "package",
  ).length;
  const editorialCount = entries.filter(
    (e) => e.collection.collectionKind === "editorial",
  ).length;

  return (
    <div className="space-y-8">
      {/* Kind Filter Tabs */}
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
                id: "package",
                label: `Multi-Excursion Packages (${packageCount})`,
              },
              {
                id: "editorial",
                label: `Editorial Guides (${editorialCount})`,
              },
            ] as const
          ).map((tab) => {
            const active = kindFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setKindFilter(tab.id)}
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
          <strong>Package Blueprints</strong> propose a day-by-day sequence you
          can load straight into the Trip Builder;{" "}
          <strong>Editorial Guides</strong> curate themes to compare options.
        </p>
      </div>

      {/* Collections Grid */}
      <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map(({ collection, heroImageSrc, heroImageAlt, tourTitles }) => {
          const isPackage = collection.collectionKind === "package";
          const hubMeta = getDepartureHubMeta(collection.recommendedHub);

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
                      Best from {hubMeta?.name ?? collection.recommendedHub}
                    </span>
                  </div>

                  <Link
                    href={`/collections/${collection.slug}`}
                    className="mt-2 block"
                  >
                    <h2 className="font-serif text-2xl font-medium text-charcoal group-hover:text-terracotta transition-colors">
                      {collection.title}
                    </h2>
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

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-sand pt-4">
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
                    title="Open in Custom Trip Builder"
                  >
                    <Compass className="h-3.5 w-3.5 shrink-0" />
                    <span>Build</span>
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

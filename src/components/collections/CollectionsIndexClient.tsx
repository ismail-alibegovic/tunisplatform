"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  Hotel,
  Layers,
  MapPin,
  Sun,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SaveButton } from "@/components/ui/SaveButton";
import { getDepartureHubMeta } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { getSeasonShortLabel } from "@/lib/availability";
import type { CollectionKind, ExtendedCollection } from "@/lib/data";
import { pluralizePl } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";

export interface CollectionCardEntry {
  collection: ExtendedCollection;
  heroImageSrc: string | null;
  heroImageAlt: string;
  tourTitles: string[];
}

type CollectionTab = "all" | "seasonal" | CollectionKind;

const FEATURED_PILLAR_ORDER: Record<string, number> = {
  "perfect-for-your-hotel-holiday": 0,
  "short-experiences": 1,
  "the-vip-collection": 2,
  "best-of-monastir": 3,
};

export function CollectionsIndexClient({
  entries,
}: {
  entries: CollectionCardEntry[];
}) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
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

  const nonSeasonalEntries = useMemo(() => {
    const list = entries.filter(
      (entry) =>
        !entry.collection.seasonFocus ||
        entry.collection.seasonFocus.length === 0,
    );
    return [...list].sort((a, b) => {
      const rankA = FEATURED_PILLAR_ORDER[a.collection.slug] ?? 99;
      const rankB = FEATURED_PILLAR_ORDER[b.collection.slug] ?? 99;
      return rankA - rankB;
    });
  }, [entries]);

  const gridEntries = useMemo(() => {
    if (tabFilter === "all") return nonSeasonalEntries;
    if (tabFilter === "seasonal") return [];
    const list = entries.filter(
      (entry) => entry.collection.collectionKind === tabFilter,
    );
    return [...list].sort((a, b) => {
      const rankA = FEATURED_PILLAR_ORDER[a.collection.slug] ?? 99;
      const rankB = FEATURED_PILLAR_ORDER[b.collection.slug] ?? 99;
      return rankA - rankB;
    });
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

  const formatExcursionCount = (count: number) =>
    isPl
      ? `${count} ${pluralizePl(count, "wycieczka", "wycieczki", "wycieczek")}`
      : `${count} excursions`;

  return (
    <div className="space-y-12">
      {/* Format Filter Tabs + Editorial vs Compatible Package Distinction */}
      <div className="flex flex-col gap-5 border-b border-sand pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div
          role="tablist"
          aria-label={
            isPl
              ? "Filtruj kolekcje według formatu"
              : "Filter collections by format"
          }
          className="inline-flex flex-wrap gap-2"
        >
          {(
            [
              {
                id: "all",
                label: `${messages.collections.filterAll} (${entries.length})`,
              },
              {
                id: "seasonal",
                label: `${isPl ? "Przewodniki sezonowe" : "Seasonal Guides"} (${seasonalEntries.length})`,
              },
              {
                id: "package",
                label: `${messages.collections.filterPackage} (${packageCount})`,
              },
              {
                id: "editorial",
                label: `${messages.collections.filterEditorial} (${editorialCount})`,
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
                  "min-h-[44px] rounded-[2px] border px-4 py-2 text-xs font-semibold tracking-[0.04em] transition-colors cursor-pointer",
                  active
                    ? "border-petrol bg-petrol text-ivory"
                    : "border-sand bg-ivory text-ink hover:bg-linen",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-w-xl text-xs text-slate">
          <div className="border-l-2 border-petrol pl-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-petrol font-semibold">
              {messages.collections.filterEditorial}
            </p>
            <p className="mt-0.5 leading-relaxed">
              {isPl
                ? "Inspiracje według pory roku, tematu i krótkich wypadów hotelowych."
                : "Curated thematic & seasonal reading — pick any excursion individually."}
            </p>
          </div>
          <div className="border-l-2 border-terracotta pl-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-terracotta font-semibold">
              {messages.collections.filterPackage}
            </p>
            <p className="mt-0.5 leading-relaxed">
              {isPl
                ? "Kompatybilne zestawy wycieczek gotowe do przesłania do Planera."
                : "Compatible multi-excursion plans ready to send to Build Your Trip."}
            </p>
          </div>
        </div>
      </div>

      {/* Seasonal Collections Spotlight (Summer in Tunisia & Tunisia Beyond Summer) */}
      {showSeasonalSpotlight && (
        <section
          aria-label={isPl ? "Kolekcje sezonowe" : "Seasonal collections"}
          data-testid="seasonal-collections-spotlight"
          className="space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-terracotta">
                <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{messages.home.seasonal.title}</span>
              </p>
              <h2 className="mt-1.5 type-display-section text-ink">
                {isPl ? "Kolekcje sezonowe" : "Seasonal Collections"}
              </h2>
            </div>
            <p className="max-w-xl text-xs text-slate leading-relaxed">
              {isPl
                ? "Sezonowe wskazówki dopasowane do terminu urlopu — orientacyjny harmonogram wymaga potwierdzenia przez organizatora."
                : "Editorial seasonal suggestions to match your travel dates — illustrative seasonal schedules remain subject to operator confirmation."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {seasonalEntries.map(
              ({ collection, heroImageSrc, heroImageAlt }) => {
                const seasons = collection.seasonFocus ?? [];
                const isSummer =
                  seasons.length === 1 && seasons[0] === "summer";

                return (
                  <article
                    key={collection.id}
                    data-testid={`seasonal-collection-${collection.slug}`}
                    className="group flex flex-col border-b border-sand pb-6 transition-colors"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-linen">
                      <LocaleLink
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
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        )}
                      </LocaleLink>
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-petrol-deep/80 via-petrol-deep/20 to-transparent p-4 sm:p-5">
                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-aqua">
                          {collection.durationBadge}
                        </span>
                      </div>
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 pointer-events-none">
                        <Badge
                          tone={isSummer ? "terracotta" : "petrol"}
                          className={isSummer ? "bg-ivory/95 border-none" : "border-none"}
                        >
                          <Sun className="h-3 w-3" />
                          {isPl ? "Kolekcja sezonowa" : "Seasonal Collection"}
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

                    <div className="flex flex-1 flex-col justify-between pt-5 space-y-4">
                      <div>
                        <LocaleLink
                          href={`/collections/${collection.slug}`}
                          className="block"
                        >
                          <h3 className="font-serif text-2xl sm:text-3xl font-normal text-ink transition-colors group-hover:text-terracotta">
                            {collection.title}
                          </h3>
                        </LocaleLink>
                        <p className="mt-2 text-sm sm:text-[15px] text-ink/85 leading-relaxed">
                          {collection.subtitle}
                        </p>
                        <p className="mt-2 text-xs text-slate leading-relaxed">
                          {collection.description}
                        </p>
                      </div>

                      <div className="space-y-3 border-t border-sand pt-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate">
                            {isPl
                              ? "Filtruj wycieczki:"
                              : "Browse filtered tours:"}
                          </span>
                          {seasons.map((seasonKey) => (
                            <LocaleLink
                              key={seasonKey}
                              href={`/tours?season=${seasonKey}`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-[2px] border border-petrol/25 bg-linen/70 px-3 py-1.5 text-xs font-semibold text-petrol transition-colors hover:border-terracotta hover:bg-ivory hover:text-terracotta"
                            >
                              <span>
                                {isPl
                                  ? getSeasonShortLabel(seasonKey, locale)
                                  : `${getSeasonShortLabel(seasonKey, locale)} tours`}
                              </span>
                              <ArrowRight className="h-3 w-3 shrink-0" />
                            </LocaleLink>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <LocaleLink
                            href={`/collections/${collection.slug}`}
                            className={buttonVariants({
                              variant: "primary",
                              size: "md",
                              className: "min-h-[44px] flex-1",
                            })}
                          >
                            <span>{messages.collections.viewCollectionCta}</span>
                            <ArrowRight className="h-4 w-4 shrink-0" />
                          </LocaleLink>
                          <LocaleLink
                            href={`/build-your-trip?collection=${collection.slug}`}
                            className={buttonVariants({
                              variant: "outline",
                              size: "md",
                              className: "min-h-[44px]",
                            })}
                          >
                            <Compass className="h-4 w-4 shrink-0" />
                            <span>
                              {isPl ? "Planer podróży" : "Trip Builder"}
                            </span>
                          </LocaleLink>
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

      {/* Thematic, Hotel Holiday, VIP & Compatible Multi-Excursion Collections Grid */}
      {gridEntries.length > 0 && (
        <section
          aria-label={
            isPl
              ? "Kolekcje tematyczne, VIP i zestawy kilkudniowe"
              : "Curated thematic and package collections"
          }
          className="space-y-7"
        >
          {tabFilter === "all" && (
            <div className="border-t border-sand pt-10">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-petrol">
                {isPl
                  ? "Wypoczynek w hotelu, VIP i tematy"
                  : "Hotel Holidays, VIP & Editorial Themes"}
              </p>
              <h2 className="mt-1.5 type-display-section text-ink">
                {isPl
                  ? "Krótkie wypady, Kolekcja VIP i zestawy kilkudniowe"
                  : "Hotel-Friendly Edits, VIP & Compatible Packages"}
              </h2>
            </div>
          )}

          <div className="grid grid-cols-1 gap-x-8 gap-y-11 md:grid-cols-2 lg:grid-cols-3">
            {gridEntries.map(
              ({ collection, heroImageSrc, heroImageAlt, tourTitles }) => {
                const isPackage = collection.collectionKind === "package";
                const isVipCollection = collection.slug === "the-vip-collection";
                const isHotelHoliday =
                  collection.slug === "perfect-for-your-hotel-holiday";
                const isShortExperiences =
                  collection.slug === "short-experiences";
                const hubMeta = getDepartureHubMeta(
                  collection.recommendedHub,
                  locale,
                );
                const hasSeasons =
                  Array.isArray(collection.seasonFocus) &&
                  collection.seasonFocus.length > 0;

                return (
                  <article
                    key={collection.id}
                    data-testid={`collection-card-${collection.slug}`}
                    className={cn(
                      "group flex flex-col border-b pb-6 transition-colors",
                      isVipCollection || isHotelHoliday || isShortExperiences
                        ? "border-petrol/45"
                        : "border-sand",
                    )}
                  >
                    <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-linen">
                      <LocaleLink
                        href={`/collections/${collection.slug}`}
                        className="block h-full w-full"
                      >
                        {heroImageSrc && (
                          <Image
                            src={heroImageSrc}
                            alt={heroImageAlt}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        )}
                      </LocaleLink>
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 pointer-events-none">
                        <Badge
                          tone={
                            isVipCollection
                              ? "petrol"
                              : isPackage
                                ? "terracotta"
                                : "ivory"
                          }
                          className={
                            isVipCollection
                              ? "border-none"
                              : "bg-ivory/95 border-none"
                          }
                        >
                          {isVipCollection ? (
                            <>
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-aqua"
                              />
                              {messages.terminology.vipExperience}
                            </>
                          ) : isHotelHoliday ? (
                            <>
                              <Hotel className="h-3 w-3 text-petrol" />
                              {isPl ? "2–5 godz. · Hotel" : "2.5–5h · Hotel Stay"}
                            </>
                          ) : isShortExperiences ? (
                            <>
                              <Clock className="h-3 w-3 text-terracotta" />
                              {isPl ? "1–3,5 godz." : "1–3.5 Hours"}
                            </>
                          ) : isPackage ? (
                            <>
                              <Layers className="h-3 w-3 text-terracotta" />
                              {isPl ? "Pakiet kilkudniowy" : "Compatible Package"}
                            </>
                          ) : hasSeasons ? (
                            <>
                              <Sun className="h-3 w-3 text-terracotta" />
                              {isPl ? "Przewodnik sezonowy" : "Seasonal Guide"}
                            </>
                          ) : (
                            <>
                              <BookOpen className="h-3 w-3 text-petrol" />
                              {isPl ? "Przewodnik tematyczny" : "Editorial Guide"}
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

                    <div className="flex flex-1 flex-col justify-between pt-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate">
                          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink/80">
                            {formatExcursionCount(collection.items.length)}
                          </span>
                          <span className="text-sand">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-petrol" />
                            {isPl ? "Najlepiej z:" : "Best from"}{" "}
                            {hubMeta?.name ?? collection.recommendedHub}
                          </span>
                        </div>

                        <LocaleLink
                          href={`/collections/${collection.slug}`}
                          className="mt-2 block"
                        >
                          <h3 className="font-serif text-2xl sm:text-[1.65rem] font-normal text-ink group-hover:text-terracotta transition-colors">
                            {collection.title}
                          </h3>
                        </LocaleLink>
                        <p className="mt-1.5 text-sm text-ink/85 leading-relaxed">
                          {collection.subtitle}
                        </p>
                        <p className="mt-2 text-xs text-slate">
                          <strong className="text-ink">
                            {messages.collections.idealForLabel}:
                          </strong>{" "}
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
                              <li className="text-petrol font-medium">
                                {isPl
                                  ? `+ ${tourTitles.length - 3} więcej w środku`
                                  : `+ ${tourTitles.length - 3} more inside`}
                              </li>
                            )}
                          </ul>
                        )}
                      </div>

                      <div className="mt-5 space-y-2.5 border-t border-sand pt-4">
                        {hasSeasons && collection.seasonFocus && (
                          <div className="flex flex-wrap gap-1.5">
                            {collection.seasonFocus.map((s) => (
                              <LocaleLink
                                key={s}
                                href={`/tours?season=${s}`}
                                className="inline-flex items-center gap-1 rounded-[2px] border border-sand bg-linen/70 px-2.5 py-1 text-[11px] font-semibold text-petrol hover:text-terracotta"
                              >
                                {isPl
                                  ? `${getSeasonShortLabel(s, locale)} →`
                                  : `${getSeasonShortLabel(s, locale)} tours →`}
                              </LocaleLink>
                            ))}
                          </div>
                        )}
                        {collection.filteredToursHref && !hasSeasons && (
                          <div className="flex flex-wrap gap-1.5">
                            <LocaleLink
                              href={collection.filteredToursHref}
                              className="inline-flex items-center gap-1 rounded-[2px] border border-sand bg-linen/70 px-2.5 py-1 text-[11px] font-semibold text-petrol hover:text-terracotta"
                            >
                              {isVipCollection
                                ? isPl
                                  ? "Filtruj wycieczki VIP w katalogu →"
                                  : "Filter VIP options in catalogue →"
                                : isPl
                                  ? "Filtruj krótkie wycieczki w katalogu →"
                                  : "Filter short outings in catalogue →"}
                            </LocaleLink>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <LocaleLink
                            href={`/collections/${collection.slug}`}
                            className={buttonVariants({
                              variant: "petrol",
                              size: "sm",
                              className: "min-h-[44px] flex-1",
                            })}
                          >
                            <span>{messages.collections.viewCollectionCta}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </LocaleLink>
                          <LocaleLink
                            href={`/build-your-trip?collection=${collection.slug}`}
                            className={buttonVariants({
                              variant: "outline",
                              size: "sm",
                              className: "min-h-[44px]",
                            })}
                            title={
                              isPl
                                ? "Otwórz w Planerze podróży"
                                : "Open in Trip Builder"
                            }
                          >
                            <Compass className="h-3.5 w-3.5 shrink-0" />
                            <span>{isPl ? "Planuj" : "Build"}</span>
                          </LocaleLink>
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

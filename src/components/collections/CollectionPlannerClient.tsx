"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getDepartureHubMeta, getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { getSeasonShortLabel } from "@/lib/availability";
import type { ExtendedCollection } from "@/lib/data";
import { formatPriceEur, pluralizePl } from "@/lib/i18n/formatting";
import { getStartingPriceForTour } from "@/lib/pricing";
import type { DepartureHubSlug, Tour } from "@/types/domain";
import { cn } from "@/lib/utils";

export interface CollectionResolvedItem {
  tour: Tour;
  recommendedDay?: number;
  editorialNote?: string;
}

export interface CollectionPlannerClientProps {
  collection: ExtendedCollection;
  items: CollectionResolvedItem[];
}

export function CollectionPlannerClient({
  collection,
  items,
}: CollectionPlannerClientProps) {
  const { locale, messages } = useLocale();
  const isPl = locale === "pl";
  const hubs = useMemo(() => getLocalizedDepartureHubs(locale), [locale]);

  const { preferredDepartureCity, setPreferredDepartureCity, isHydrated } =
    useTravelPreferences();

  const [cityOverride, setCityOverride] = useState<DepartureHubSlug | null>(
    null,
  );

  const selectedCity: DepartureHubSlug =
    cityOverride ??
    (isHydrated ? preferredDepartureCity : collection.recommendedHub);

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    items
      .filter((item) =>
        item.tour.departureCitySlugs.includes(
          isHydrated ? preferredDepartureCity : collection.recommendedHub,
        ),
      )
      .map((item) => item.tour.slug),
  );

  const selectedCityMeta = getDepartureHubMeta(selectedCity, locale);
  const recommendedHubMeta = getDepartureHubMeta(
    collection.recommendedHub,
    locale,
  );

  const toggleSlug = (slug: string) => {
    setSelectedSlugs((current) =>
      current.includes(slug)
        ? current.filter((item) => item !== slug)
        : [...current, slug],
    );
  };

  const selectAllCompatible = () => {
    setSelectedSlugs(
      items
        .filter((item) => item.tour.departureCitySlugs.includes(selectedCity))
        .map((item) => item.tour.slug),
    );
  };

  const clearSelection = () => {
    setSelectedSlugs([]);
  };

  const selectionAnalysis = useMemo(() => {
    const selectedItems = items.filter((item) =>
      selectedSlugs.includes(item.tour.slug),
    );

    const incompatibleItems = selectedItems.filter(
      (item) => !item.tour.departureCitySlugs.includes(selectedCity),
    );

    let perPersonSum = 0;
    let flatCharterCount = 0;
    let flatCharterSum = 0;
    let onRequestCount = 0;

    for (const item of selectedItems) {
      const start = getStartingPriceForTour(item.tour, selectedCity, locale);

      if (start.isOnRequest || start.amount === null) {
        onRequestCount += 1;
      } else if (start.basis === "per-person") {
        perPersonSum += start.amount;
      } else {
        flatCharterCount += 1;
        flatCharterSum += start.amount;
      }
    }

    return {
      selectedItems,
      incompatibleItems,
      perPersonSum,
      flatCharterCount,
      flatCharterSum,
      onRequestCount,
    };
  }, [items, selectedSlugs, selectedCity, locale]);

  const tripBuilderHref = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedSlugs.length > 0) {
      params.set("tours", selectedSlugs.join(","));
    }
    params.set("collection", collection.slug);
    params.set("city", selectedCity);
    return `/${locale}/build-your-trip?${params.toString()}`;
  }, [selectedSlugs, collection.slug, selectedCity, locale]);

  const selectedCount = selectionAnalysis.selectedItems.length;
  const hasPartialPricing =
    selectionAnalysis.onRequestCount > 0 ||
    (selectionAnalysis.perPersonSum > 0 &&
      selectionAnalysis.flatCharterCount > 0);

  const collectionSeasons = collection.seasonFocus ?? [];

  const getSeasonBadgeForTour = (tour: Tour) => {
    const seasons = tour.availableSeasons ?? [];
    if (seasons.length === 0 || seasons.length >= 4) {
      return messages.tourCard.allYearBadge;
    }
    return seasons
      .map((s) => getSeasonShortLabel(s, locale))
      .join(" · ");
  };

  const isTourSeasonallyAligned = (tour: Tour) => {
    if (collectionSeasons.length === 0) return true;
    const seasons = tour.availableSeasons ?? [];
    if (seasons.length === 0 || seasons.length >= 4) return true;
    return collectionSeasons.some((s) => seasons.includes(s));
  };

  return (
    <div className="space-y-8">
      {/* Departure City Compatibility Toolbar */}
      <div className="border-y border-sand bg-linen/75 px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-petrol">
              {isPl
                ? "Sprawdzenie miasta wyjazdu"
                : "Departure City Compatibility"}
            </p>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-normal text-ink">
              {isPl
                ? "Wybierz miasto wyjazdu i zaznacz wycieczki"
                : "Select Your Departure City & Pick Excursions"}
            </h2>
            <p className="mt-1 text-xs sm:text-[13px] text-slate leading-relaxed">
              {isPl ? (
                <>
                  Polecana baza wyjazdowa dla tej kolekcji:{" "}
                  <strong className="text-ink">
                    {recommendedHubMeta?.name ?? collection.recommendedHub}
                  </strong>
                  . Ceny początkowe odzwierciedlają wybrane miasto, gdy wyjazd
                  jest z niego dostępny, lub pokazują najniższą stawkę z
                  pozostałych miast.
                </>
              ) : (
                <>
                  Recommended departure city for this collection:{" "}
                  <strong className="text-ink">
                    {recommendedHubMeta?.name ?? collection.recommendedHub}
                  </strong>
                  . Starting prices reflect your selected city when supported,
                  or clearly show the lowest starting rate across departure
                  cities.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
            <label
              htmlFor="collection-hub-select"
              className="font-mono text-[10px] uppercase tracking-[0.1em] text-slate"
            >
              {messages.nav.activeDepartureCity}:
            </label>
            <select
              id="collection-hub-select"
              value={selectedCity}
              onChange={(e) => {
                const next = e.target.value as DepartureHubSlug;
                setCityOverride(next);
                setPreferredDepartureCity(next);
              }}
              data-testid="collection-hub-select"
              className="min-h-[44px] w-full sm:w-auto rounded-[2px] border border-sand bg-ivory px-3 py-2 text-base sm:text-sm font-medium text-ink focus:border-petrol"
            >
              {hubs.map((city) => (
                <option key={city.slug} value={city.slug}>
                  {city.name}
                  {city.slug === collection.recommendedHub
                    ? isPl
                      ? " (Polecana)"
                      : " (Recommended)"
                    : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sand pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={selectAllCompatible}
              className="inline-flex min-h-[44px] items-center font-semibold text-petrol hover:text-terracotta cursor-pointer"
            >
              {isPl
                ? `Zaznacz wszystkie z miasta: ${selectedCityMeta?.name}`
                : `Select all departing from ${selectedCityMeta?.name}`}
            </button>
            <span className="text-sand" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={clearSelection}
              className="inline-flex min-h-[44px] items-center text-slate hover:text-ink cursor-pointer"
            >
              {isPl ? "Wyczyść zaznaczenie" : "Clear selection"}
            </button>
          </div>
          <span className="font-mono text-ink">
            {isPl
              ? `Wybrano ${selectedSlugs.length} z ${items.length}`
              : `${selectedSlugs.length} of ${items.length} selected`}
          </span>
        </div>
      </div>

      {/* Excursion Selection List — whole card tappable with 44px checkbox */}
      <div className="space-y-5">
        {items.map(({ tour, recommendedDay, editorialNote }, index) => {
          const isChecked = selectedSlugs.includes(tour.slug);
          const isCompatible = tour.departureCitySlugs.includes(selectedCity);
          const seasonAligned = isTourSeasonallyAligned(tour);
          const cover =
            tour.images.find((i) => i.isPrimary) ?? tour.images[0] ?? null;
          const start = getStartingPriceForTour(tour, selectedCity, locale);
          const compatibleCityNames = tour.departureCitySlugs
            .map((s) => getDepartureHubMeta(s, locale)?.name ?? s)
            .join(", ");

          return (
            <div
              key={tour.id}
              onClick={() => toggleSlug(tour.slug)}
              className={cn(
                "rounded-[2px] border bg-ivory transition-colors overflow-hidden cursor-pointer",
                isChecked
                  ? isCompatible
                    ? "border-terracotta ring-1 ring-terracotta/25"
                    : "border-petrol ring-1 ring-petrol/25"
                  : "border-sand hover:border-petrol/45",
              )}
            >
              <div className="flex flex-col md:flex-row">
                {/* Borderless Photo */}
                <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full md:aspect-auto md:w-64 md:shrink-0 bg-linen">
                  <LocaleLink
                    href={`/tours/${tour.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    className="block h-full w-full"
                  >
                    {cover && (
                      <Image
                        src={cover.src}
                        alt={cover.alt}
                        fill
                        sizes="(max-width: 768px) 100vw, 256px"
                        className="object-cover"
                      />
                    )}
                  </LocaleLink>
                  <div className="absolute left-3 top-3 pointer-events-none">
                    <Badge tone="ivory" className="bg-ivory/95 border-none">
                      {recommendedDay
                        ? isPl
                          ? `Proponowany Dzień ${recommendedDay}`
                          : `Suggested Day ${recommendedDay}`
                        : isPl
                          ? `Propozycja 0${index + 1}`
                          : `Option 0${index + 1}`}
                    </Badge>
                  </div>
                </div>

                {/* Details + 44px Checkbox */}
                <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {/* 44x44px dedicated checkbox tap area */}
                        <label
                          onClick={(e) => e.stopPropagation()}
                          className="-ml-2 -mt-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] cursor-pointer hover:bg-linen/70"
                          aria-label={
                            isPl
                              ? `Wybierz ${tour.title}`
                              : `Select ${tour.title}`
                          }
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSlug(tour.slug)}
                            data-testid={`collection-select-${tour.slug}`}
                            className="h-5 w-5 rounded-[2px] border-sand accent-terracotta cursor-pointer"
                          />
                        </label>
                        <div className="min-w-0">
                          <span className="block font-serif text-xl sm:text-2xl font-normal leading-snug text-ink">
                            {tour.title}
                          </span>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate">
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Clock className="h-3.5 w-3.5 shrink-0 text-terracotta" />
                              {tour.durationLabel}
                            </span>
                            <span className="text-sand" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-petrol" />
                              {tour.destinationRegion}
                            </span>
                            <span className="text-sand" aria-hidden="true">
                              ·
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 font-mono text-[11px]",
                                seasonAligned
                                  ? "text-olive"
                                  : "text-terracotta-hover",
                              )}
                            >
                              <Calendar className="h-3 w-3 shrink-0" />
                              {getSeasonBadgeForTour(tour)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="pl-11 sm:pl-0 sm:text-right shrink-0">
                        {!start.isOnRequest && start.amount !== null ? (
                          <div className="flex flex-wrap items-baseline gap-x-1.5 sm:block">
                            <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-slate sm:block">
                              {messages.pricing.from}
                            </span>
                            <span className="font-serif text-2xl font-normal text-ink">
                              {formatPriceEur(start.amount, locale)}
                            </span>
                            <span className="text-[11px] text-slate sm:block">
                              {start.basis === "per-person"
                                ? messages.pricing.perPerson
                                : start.basis === "per-vehicle"
                                  ? messages.pricing.perVehicle
                                  : messages.pricing.perGroup}
                            </span>
                            <span
                              className={cn(
                                "block text-[10px] font-mono mt-0.5",
                                start.matchesRequestedCity
                                  ? "text-olive"
                                  : "text-petrol",
                              )}
                            >
                              {start.priceScopeLabel}
                            </span>
                          </div>
                        ) : (
                          <div>
                            <span className="font-serif text-lg font-normal text-petrol">
                              {messages.terminology.priceOnRequest}
                            </span>
                            <span className="block text-[10px] font-mono text-slate mt-0.5">
                              {start.priceScopeLabel}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {editorialNote && (
                      <p className="mt-3 text-sm text-ink/85 leading-relaxed">
                        {editorialNote}
                      </p>
                    )}
                  </div>

                  {/* Compatibility Status & Link */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sand/80 pt-3">
                    {isCompatible ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-olive">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        {isPl
                          ? `Wyjazd z miasta: ${selectedCityMeta?.name}`
                          : `Departs from ${selectedCityMeta?.name}`}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-terracotta-hover">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        {isPl
                          ? `Brak wyjazdu z: ${selectedCityMeta?.name} (dostępne z: ${compatibleCityNames})`
                          : `Does not depart from ${selectedCityMeta?.name} (available from: ${compatibleCityNames})`}
                      </span>
                    )}

                    <LocaleLink
                      href={`/tours/${tour.slug}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex min-h-[44px] items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-petrol hover:text-terracotta"
                    >
                      <span>{messages.tourCard.viewDetails}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </LocaleLink>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Combined Starting Estimate & Direct "Send to Build Your Trip" Handoff */}
      <div className="rounded-[2px] bg-petrol text-ivory p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-aqua">
              {isPl
                ? "Podsumowanie wybranych wycieczek"
                : "Collection Selection Summary"}
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-ivory">
              {selectedCount === 0
                ? isPl
                  ? "Wybierz co najmniej jedną wycieczkę powyżej"
                  : "Select at least one excursion above"
                : isPl
                  ? `Wybrano ${selectedCount} ${pluralizePl(selectedCount, "wycieczkę", "wycieczki", "wycieczek")} dla miasta: ${selectedCityMeta?.name}`
                  : `${selectedCount} excursion${selectedCount > 1 ? "s" : ""} selected for ${selectedCityMeta?.name}`}
            </h3>

            {selectedCount > 0 && (
              <div className="space-y-1.5 text-sm text-ivory/85">
                {selectionAnalysis.perPersonSum > 0 && (
                  <p>
                    {hasPartialPricing
                      ? isPl
                        ? "Częściowa wycena startowa (tylko wycieczki liczone za osobę): "
                        : "Partial starting estimate (per-person items only): "
                      : isPl
                        ? "Orientacyjna cena wyjściowa (wspólna, za osobę): "
                        : "Illustrative starting base (shared per-person): "}
                    <strong className="font-serif text-xl text-ivory">
                      {messages.pricing.from}{" "}
                      {formatPriceEur(selectionAnalysis.perPersonSum, locale)}
                    </strong>{" "}
                    <span className="text-xs text-aqua">
                      / {isPl ? "os. dorosła" : "adult"}
                    </span>
                  </p>
                )}
                {selectionAnalysis.flatCharterCount > 0 && (
                  <p className="text-xs text-ivory/75">
                    {isPl
                      ? `Obejmuje ${selectionAnalysis.flatCharterCount} ${pluralizePl(selectionAnalysis.flatCharterCount, "wycieczkę VIP ze stałą stawką za pojazd/łódź", "wycieczki VIP ze stałą stawką za pojazd/łódź", "wycieczek VIP ze stałą stawką za pojazd/łódź")} od ${formatPriceEur(selectionAnalysis.flatCharterSum, locale)} łącznie za grupę lub pojazd.`
                      : `Includes ${selectionAnalysis.flatCharterCount} flat-rate VIP vehicle/boat excursion${selectionAnalysis.flatCharterCount > 1 ? "s" : ""} starting from ${formatPriceEur(selectionAnalysis.flatCharterSum, locale)} total per group/vehicle.`}
                  </p>
                )}
                {selectionAnalysis.onRequestCount > 0 && (
                  <p className="text-xs font-medium text-aqua">
                    {isPl
                      ? `Obejmuje ${selectionAnalysis.onRequestCount} ${pluralizePl(selectionAnalysis.onRequestCount, "pozycję na zapytanie", "pozycje na zapytanie", "pozycji na zapytanie")} — łączna wycena wymaga potwierdzenia organizatora.`
                      : `Includes ${selectionAnalysis.onRequestCount} on-request excursion${selectionAnalysis.onRequestCount > 1 ? "s" : ""} — final combined price requires an operator quote.`}
                  </p>
                )}
                {selectionAnalysis.incompatibleItems.length > 0 && (
                  <p className="text-xs font-medium text-terracotta">
                    {isPl
                      ? `Uwaga: ${selectionAnalysis.incompatibleItems.length} z wybranych wycieczek nie wyrusza z miasta ${selectedCityMeta?.name}. Planer podróży wskaże niezgodność i zaproponuje kompatybilne opcje.`
                      : `Note: ${selectionAnalysis.incompatibleItems.length} selected excursion${selectionAnalysis.incompatibleItems.length > 1 ? "s do" : " does"} not depart from ${selectedCityMeta?.name}. The Trip Builder will flag departure city mismatches and suggest compatible alternatives.`}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 shrink-0">
            <LocaleLink
              href={tripBuilderHref}
              data-testid="send-collection-to-builder"
              className={buttonVariants({
                variant: "primary",
                size: "lg",
                className: cn(
                  "min-h-[44px] w-full sm:w-auto",
                  selectedCount === 0 && "pointer-events-none opacity-50",
                ),
              })}
              aria-disabled={selectedCount === 0}
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span>
                {isPl
                  ? "Wyślij do Planera podróży"
                  : "Send to Build Your Trip"}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </LocaleLink>
            <LocaleLink
              href={`/build-your-trip?collection=${collection.slug}`}
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className:
                  "min-h-[44px] w-full sm:w-auto border-aqua/40 text-ivory hover:bg-petrol-deep hover:border-aqua hover:text-ivory",
              })}
            >
              <Check className="h-4 w-4 shrink-0" />
              <span>
                {isPl ? "Wczytaj całą kolekcję" : "Load Full Collection"}
              </span>
            </LocaleLink>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Selection Bar (<lg) with safe-area padding */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-aqua/25 bg-petrol px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-ivory shadow-[0_-6px_22px_rgba(4,42,48,0.28)] lg:hidden"
        data-testid="mobile-collection-sticky-bar"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-ivory truncate">
              {isPl
                ? `Wybrano: ${selectedCount}`
                : `${selectedCount} selected`}
              {selectionAnalysis.perPersonSum > 0 && (
                <span className="font-normal text-aqua">
                  {" "}
                  · {messages.pricing.from}{" "}
                  {formatPriceEur(selectionAnalysis.perPersonSum, locale)}
                  {selectionAnalysis.onRequestCount > 0
                    ? isPl
                      ? " + wycena"
                      : " + quote"
                    : ""}
                </span>
              )}
              {selectionAnalysis.perPersonSum === 0 &&
                selectionAnalysis.onRequestCount > 0 && (
                  <span className="font-normal text-aqua">
                    {" "}
                    · {messages.terminology.priceOnRequest}
                  </span>
                )}
            </p>
            <p className="text-[11px] text-ivory/75 truncate">
              {selectedCount === 0
                ? isPl
                  ? "Dotknij wycieczki powyżej, aby wybrać"
                  : "Tap excursions above to pick"
                : isPl
                  ? `Wyjazd: ${selectedCityMeta?.name ?? selectedCity}`
                  : `From ${selectedCityMeta?.name ?? selectedCity}`}
            </p>
          </div>

          <LocaleLink
            href={tripBuilderHref}
            data-testid="mobile-send-collection-to-builder"
            aria-disabled={selectedCount === 0}
            className={buttonVariants({
              variant: "primary",
              size: "sm",
              className: cn(
                "min-h-[44px] shrink-0 px-3.5 text-xs sm:text-sm",
                selectedCount === 0 && "pointer-events-none opacity-50",
              ),
            })}
          >
            <span>{isPl ? "Do Planera" : "Send to Build Your Trip"}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </LocaleLink>
        </div>
      </div>
    </div>
  );
}

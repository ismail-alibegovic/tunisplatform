"use client";

import { getSiteCopy } from "@/lib/i18n/site";
import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getDepartureHubMeta, getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import type { ExtendedCollection } from "@/lib/data";
import { formatPriceEur } from "@/lib/i18n/formatting";
import { fill } from "@/lib/i18n/pages";
import { getPlacesCopy } from "@/lib/i18n/places";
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
  const copy = getPlacesCopy(locale).collections;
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

  const selectionAnalysis = useMemo(() => {
    const selectedItems = items.filter((item) =>
      selectedSlugs.includes(item.tour.slug),
    );

    const incompatibleItems = selectedItems.filter(
      (item) => !item.tour.departureCitySlugs.includes(selectedCity),
    );

    let perPersonSum = 0;
    let onRequestCount = 0;

    for (const item of selectedItems) {
      const start = getStartingPriceForTour(item.tour, selectedCity, locale);

      if (start.isOnRequest || start.amount === null) {
        onRequestCount += 1;
      } else {
        perPersonSum += start.amount;
      }
    }

    return {
      selectedItems,
      incompatibleItems,
      perPersonSum,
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


  const { selectedItems, incompatibleItems, perPersonSum, onRequestCount } =
    selectionAnalysis;
  const cityName = selectedCityMeta?.name ?? selectedCity;
  const total =
    perPersonSum > 0
      ? `${messages.pricing.from} ${formatPriceEur(perPersonSum, locale)}`
      : onRequestCount > 0
        ? messages.terminology.priceOnRequest
        : "–";
  const quoteNote =
    perPersonSum > 0 && onRequestCount > 0
      ? fill(copy.plusQuote, { count: onRequestCount })
      : null;
  const countText = `${selectedItems.length} / ${items.length} ${copy.selected}`;

  return (
    <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[1.9fr_1fr] lg:items-start">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t-2 border-ink pt-5">
          <label className="w-full text-sm text-slate sm:w-72">
            {copy.from}
            <select
              value={selectedCity}
              onChange={(event) => {
                const next = event.target.value as DepartureHubSlug;
                setCityOverride(next);
                setPreferredDepartureCity(next);
              }}
              data-testid="collection-hub-select"
              className="h-12 w-full cursor-pointer border-0 border-b-2 border-ink/25 bg-transparent text-base font-semibold text-ink transition-colors hover:border-ink focus:border-petrol"
            >
              {hubs.map((city) => (
                <option key={city.slug} value={city.slug}>
                  {city.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-x-6 text-[15px] font-semibold">
            <button
              type="button"
              onClick={selectAllCompatible}
              className="min-h-11 cursor-pointer underline decoration-terracotta decoration-2 underline-offset-4"
            >
              {copy.all}
            </button>
            <button
              type="button"
              onClick={() => setSelectedSlugs([])}
              className="min-h-11 cursor-pointer text-slate underline underline-offset-4 hover:text-ink"
            >
              {copy.clear}
            </button>
          </div>
        </div>

        <ul className="mt-4">
          {items.map(({ tour, editorialNote }) => {
            const isChecked = selectedSlugs.includes(tour.slug);
            const isCompatible = tour.departureCitySlugs.includes(selectedCity);
            const cover =
              tour.images.find((image) => image.isPrimary) ?? tour.images[0];
            const start = getStartingPriceForTour(tour, selectedCity, locale);
            return (
              <li
                key={tour.id}
                className="grid grid-cols-[6.5rem_1fr] gap-x-5 border-b border-sand py-6 sm:grid-cols-[11rem_1fr_auto] sm:gap-x-7"
              >
                <div
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-[1.25rem] transition-opacity sm:aspect-[4/3]",
                    !isChecked && "opacity-55",
                  )}
                >
                  <Image
                    src={cover.src}
                    alt={cover.alt}
                    fill
                    sizes="176px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl leading-tight sm:text-2xl">
                    <LocaleLink
                      href={`/tours/${tour.slug}`}
                      className="hover:text-accent"
                    >
                      {tour.title}
                    </LocaleLink>
                  </h3>
                  {editorialNote && (
                    <p className="mt-1.5 leading-snug text-slate">
                      {editorialNote}
                    </p>
                  )}
                  {!isCompatible && (
                    <p className="mt-2 text-[15px] font-bold text-accent">
                      {fill(copy.notFrom, { city: cityName })}
                    </p>
                  )}
                </div>
                <div className="col-span-2 mt-3 flex items-center justify-between gap-5 sm:col-span-1 sm:mt-0 sm:flex-col sm:items-end sm:justify-start">
                  <p className="text-xl font-extrabold tracking-[-0.04em] sm:text-right">
                    {start.isOnRequest || start.amount === null
                      ? messages.terminology.priceOnRequest
                      : formatPriceEur(start.amount, locale)}
                    {!start.isOnRequest && start.amount !== null && (
                      <span className="block text-sm font-medium tracking-normal text-slate">
                        {messages.pricing.perPerson} · {getSiteCopy(locale).demo.rates}
                      </span>
                    )}
                  </p>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
                    {copy.include}
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSlug(tour.slug)}
                      aria-label={`${copy.include}: ${tour.title}`}
                      data-testid={`collection-select-${tour.slug}`}
                      className="h-6 w-6 cursor-pointer accent-petrol"
                    />
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <aside className="rounded-[1.75rem] bg-aqua p-7 sm:p-9 lg:sticky lg:top-28">
        <p className="font-bold" aria-live="polite">
          {countText}
        </p>
        <p className="mt-3 text-[clamp(2.2rem,3.4vw,3.2rem)] font-extrabold leading-none tracking-[-0.055em]">
          {total}
        </p>
        {perPersonSum > 0 && (
          <p className="mt-2">
            {copy.perPerson} · {getSiteCopy(locale).demo.rates}
            {quoteNote && `, ${quoteNote}`}
          </p>
        )}
        {incompatibleItems.length > 0 && (
          <p className="mt-4 border-t border-ink/20 pt-4 text-[15px] font-semibold">
            {fill(copy.mismatch, { city: cityName })}
          </p>
        )}
        <LocaleLink
          href={tripBuilderHref}
          data-testid="send-collection-to-builder"
          aria-disabled={selectedItems.length === 0}
          className={buttonVariants({
            variant: "petrol",
            size: "lg",
            className: cn(
              "mt-6 w-full",
              selectedItems.length === 0 && "pointer-events-none opacity-50",
            ),
          })}
        >
          {copy.send} <ArrowRight className="h-5 w-5" />
        </LocaleLink>
      </aside>

      <div
        data-action-bar
        className="on-dark fixed inset-x-0 bottom-[var(--bar-bottom)] z-30 bg-petrol-deep px-4 pt-3 pb-[max(0.75rem,var(--bar-safe))] text-ivory lg:hidden"
        data-testid="mobile-collection-sticky-bar"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-xl font-extrabold tracking-[-0.04em]">
              {total}
            </p>
            <p className="truncate text-sm text-ivory/80">
              {quoteNote ?? countText}
            </p>
          </div>
          <LocaleLink
            href={tripBuilderHref}
            data-testid="mobile-send-collection-to-builder"
            aria-disabled={selectedItems.length === 0}
            className={buttonVariants({
              className: cn(
                "shrink-0",
                selectedItems.length === 0 && "pointer-events-none opacity-50",
              ),
            })}
          >
            {copy.send}
          </LocaleLink>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  catalogueSeasonLabel,
  durationLabel,
} from "@/components/tours/CatalogueFilterFields";
import {
  evaluateCatalogue,
  type CatalogueFilters,
} from "@/components/tours/catalogueEngine";
import {
  parseInitialCatalogueFilters,
  type CatalogueSeasonFilter,
  type DurationFilter,
} from "@/components/tours/catalogueFilters";
import { TourSpread } from "@/components/tours/TourSpread";
import { Button } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatToursCount } from "@/lib/i18n/formatting";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import { getPlacesCopy } from "@/lib/i18n/places";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug, Tour, TourType } from "@/types/domain";

const EMPTY: CatalogueFilters = parseInitialCatalogueFilters({});
const DURATIONS: DurationFilter[] = [
  "all",
  "short",
  "half-day",
  "full-day",
  "two-day",
  "multi-day",
];
const SEASONS: CatalogueSeasonFilter[] = [
  "all",
  "spring",
  "summer",
  "peak-summer",
  "autumn",
  "winter",
];

/**
 * A short list of excursions with the filters a landing page needs. Only
 * choices that can change the list are offered.
 */
export function ExcursionFinder({
  tours,
  city: lockedCity,
  photos,
  seasons = false,
  option = true,
  testId = "finder",
  moreHref = "/tours",
}: {
  tours: Tour[];
  /** Set when the page is about one town. */
  city?: DepartureHubSlug;
  photos?: Record<string, { src: string; alt: string }>;
  seasons?: boolean;
  option?: boolean;
  testId?: string;
  moreHref?: string;
}) {
  const { locale, messages } = useLocale();
  const { setPreferredDepartureCity } = useTravelPreferences();
  const copy = getPlacesCopy(locale).finder;
  const catalogue = getPageCopy(locale).catalogue;
  const [state, setState] = useState<CatalogueFilters>({
    ...EMPTY,
    city: lockedCity ?? "all",
  });
  const [all, setAll] = useState(false);
  const patch = (next: Partial<CatalogueFilters>) =>
    setState((prev) => ({ ...prev, ...next }));
  const reset = () => setState({ ...EMPTY, city: lockedCity ?? "all" });

  const run = (filters: CatalogueFilters) =>
    evaluateCatalogue(tours, filters, "recommended", locale).availableTours.map(
      ({ tour }) => tour,
    );
  const shown = run(state);
  const listed = all || shown.length <= 10 ? shown : shown.slice(0, 7);
  const durations = DURATIONS.filter(
    (duration) =>
      duration === "all" ||
      run({ ...EMPTY, city: lockedCity ?? "all", duration }).length > 0,
  );
  const cities = getLocalizedDepartureHubs(locale).filter((hub) =>
    tours.some((tour) => tour.departureCitySlugs.includes(hub.slug)),
  );
  const changed =
    JSON.stringify(state) !==
    JSON.stringify({ ...EMPTY, city: lockedCity ?? "all" });

  const select = <T extends string>(
    name: string,
    label: string,
    value: T,
    options: [T, string][],
    onChange: (value: T) => void,
  ) => (
    <label className="min-w-0 text-sm text-slate">
      {label}
      <select
        data-testid={`${testId}-${name}`}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-12 w-full cursor-pointer border-0 border-b-2 border-ink/25 bg-transparent pr-6 text-base font-semibold text-ink transition-colors hover:border-ink focus:border-petrol"
      >
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div>
      {seasons && (
        <div
          role="group"
          aria-label={messages.catalogue.seasonLabel}
          className="mb-5 flex flex-wrap gap-x-7"
        >
          {SEASONS.map((season) => (
            <button
              key={season}
              type="button"
              data-testid={`${testId}-season-${season}`}
              aria-pressed={state.season === season}
              onClick={() => patch({ season })}
              className={cn(
                "min-h-11 cursor-pointer text-[clamp(1.1rem,1.6vw,1.4rem)] tracking-[-0.03em]",
                state.season === season
                  ? "font-extrabold underline decoration-terracotta decoration-[3px] underline-offset-[7px]"
                  : "font-semibold text-slate hover:text-ink",
              )}
            >
              {season === "all"
                ? copy.allSeasons
                : catalogueSeasonLabel(season, messages, locale)}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t-2 border-ink pt-5 lg:grid-cols-4">
        {!lockedCity &&
          select<DepartureHubSlug | "all">(
            "city",
            copy.from,
            state.city,
            [
              ["all", catalogue.anyCity],
              ...cities.map((hub): [DepartureHubSlug, string] => [
                hub.slug,
                hub.name,
              ]),
            ],
            (city) => {
              patch({ city });
              if (city !== "all") setPreferredDepartureCity(city);
            },
          )}
        {durations.length > 2 &&
          select(
            "duration",
            copy.duration,
            state.duration,
            durations.map((d): [DurationFilter, string] => [
              d,
              durationLabel(d, messages, locale),
            ]),
            (duration) => patch({ duration }),
          )}
        {option &&
          select<TourType | "all">(
            "option",
            copy.option,
            state.tourType,
            [
              ["all", catalogue.anyOption],
              ["group", messages.catalogue.standardOption],
              ["private", messages.catalogue.vipOption],
            ],
            (tourType) => patch({ tourType }),
          )}
        {select(
          "price",
          copy.price,
          state.maxPrice,
          [
            ["", messages.catalogue.anyPrice],
            ...["50", "100", "180", "300"].map((p): [string, string] => [
              p,
              locale === "pl" ? `Do ${p} €` : `Up to €${p}`,
            ]),
          ],
          (maxPrice) => patch({ maxPrice }),
        )}
      </div>
      <p
        data-testid={`${testId}-tours-count`}
        aria-live="polite"
        className="mt-5 flex min-h-11 flex-wrap items-center gap-x-5 text-lg"
      >
        <span className="font-extrabold">
          {formatToursCount(shown.length, locale)}
        </span>
        {changed && (
          <button
            type="button"
            onClick={reset}
            className="min-h-11 cursor-pointer text-[15px] font-semibold text-slate underline underline-offset-4 hover:text-ink"
          >
            {copy.reset}
          </button>
        )}
      </p>
      {shown.length > 0 ? (
        <TourSpread
          data-testid={`${testId}-results`}
          className="mt-4"
          tours={listed}
          photos={photos}
          city={state.city === "all" ? undefined : state.city}
        />
      ) : (
        <div className="py-12">
          <p className="text-2xl font-extrabold tracking-[-0.03em]">
            {copy.none}
          </p>
          <p className="mt-2 text-slate">{copy.noneBody}</p>
          <Button onClick={reset} className="mt-5">
            {copy.reset}
          </Button>
        </div>
      )}
      <div className="mt-12 flex flex-wrap items-center gap-x-9 gap-y-3">
        {listed.length < shown.length && (
          <Button
            variant="petrol"
            size="lg"
            data-testid={`${testId}-show-all`}
            onClick={() => setAll(true)}
          >
            {fill(copy.showAll, { count: shown.length })}
          </Button>
        )}
      <LocaleLink
        href={moreHref}
        className="inline-flex min-h-11 items-center gap-2 text-lg font-bold underline decoration-terracotta decoration-2 underline-offset-[6px]"
      >
        {copy.whole} <ArrowRight className="h-5 w-5" />
      </LocaleLink>
      </div>
    </div>
  );
}

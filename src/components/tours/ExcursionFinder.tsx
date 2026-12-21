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
  DURATION_FILTERS,
  parseInitialCatalogueFilters,
  type CatalogueSeasonFilter,
  type DurationFilter,
} from "@/components/tours/catalogueFilters";
import { filterOwnedCards, type DestinationSupplierCards } from "@/lib/ownedOfferPresentation";
import { TourSpread } from "@/components/tours/TourSpread";
import { Button } from "@/components/ui/Button";
import { DemoNote } from "@/components/ui/DemoNote";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { formatToursCount } from "@/lib/i18n/formatting";
import { fill, getPageCopy } from "@/lib/i18n/pages";
import { getPlacesCopy } from "@/lib/i18n/places";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug, Tour, TourType } from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

const EMPTY: CatalogueFilters = parseInitialCatalogueFilters({});
/** Cards shown in each group before "Show all". */
const GROUP_LIMIT = 6;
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
  groups,
  supplierCards,
}: {
  tours: Tour[];
  /** Set when the page is about one town. */
  city?: DepartureHubSlug;
  photos?: Record<string, { src: string; alt: string }>;
  seasons?: boolean;
  option?: boolean;
  testId?: string;
  moreHref?: string;
  /** Splits the list under headings, in this order. Empty groups are left out. */
  groups?: { id: string; title: string; body: string; slugs: string[] }[];
  supplierCards?: DestinationSupplierCards;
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
  const [opened, setOpened] = useState<string[]>([]);
  const patch = (next: Partial<CatalogueFilters>) =>
    setState((prev) => ({ ...prev, ...next }));
  const reset = () => setState({ ...EMPTY, city: lockedCity ?? "all" });

  const run = (filters: CatalogueFilters) =>
    evaluateCatalogue(tours, filters, "recommended", locale).availableTours.map(
      ({ tour }) => tour,
    );
  const references = filterOwnedCards(supplierCards?.extra ?? [], state);
  const mapped = new Set(references.map((card) => card.legacySlug));
  const shown = run(state).filter((tour) => !mapped.has(tour.slug));
  const listed = all || shown.length <= 10 ? shown : shown.slice(0, 7);
  const changed =
    JSON.stringify(state) !==
    JSON.stringify({ ...EMPTY, city: lockedCity ?? "all" });
  const sections = (groups ?? []).flatMap((group) => {
    const members = shown.filter((tour) => group.slugs.includes(tour.slug));
    const extra = references.filter((card) => card.group === group.id);
    if (members.length + extra.length === 0) return [];
    const open = Boolean(supplierCards) || opened.includes(group.id) || members.length <= GROUP_LIMIT + 1;
    return [{ ...group, members, extra, listed: open ? members : members.slice(0, GROUP_LIMIT) }];
  });
  const durations = DURATION_FILTERS.filter(
    (duration) =>
      duration === "all" ||
      run({ ...EMPTY, city: lockedCity ?? "all", duration }).length > 0 ||
      filterOwnedCards(supplierCards?.extra ?? [], { ...EMPTY, city: lockedCity ?? "all", duration }).length > 0,
  );
  const cities = getLocalizedDepartureHubs(locale).filter((hub) =>
    tours.some((tour) => tour.departureCitySlugs.includes(hub.slug)),
  );


  const select = <T extends string>(
    name: string,
    label: string,
    value: T,
    options: [T, string][],
    onChange: (value: T) => void,
  ) => (
    <label className="block min-w-0 text-[13px] font-medium leading-tight text-slate">
      {label}
      <select
        data-testid={`${testId}-${name}`}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="field"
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
          className="rail-bleed mb-4 flex gap-x-7 overflow-x-auto sm:flex-wrap sm:overflow-visible"
        >
          {SEASONS.map((season) => (
            <button
              key={season}
              type="button"
              data-testid={`${testId}-season-${season}`}
              aria-pressed={state.season === season}
              onClick={() => patch({ season })}
              className={cn(
                "min-h-11 shrink-0 cursor-pointer whitespace-nowrap text-[clamp(1.1rem,1.6vw,1.4rem)] tracking-[-0.03em]",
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
      <div className="search-bar grid grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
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
              durationLabel(d, messages),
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
              tx(locale, "Up to €{0}", "Do {0} €", p),
            ]),
          ],
          (maxPrice) => patch({ maxPrice }),
        )}
      </div>
      <p
        data-testid={`${testId}-tours-count`}
        aria-live="polite"
        className="mt-4 flex min-h-11 flex-wrap items-center gap-x-5 text-lg"
      >
        <span className="font-extrabold">
          {formatToursCount(shown.length + references.length, locale)}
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
      {sections.length > 0 ? (
        <div data-testid={`${testId}-results`}>
          {sections.map((section) => (
            <section
              key={section.id}
              id={`${testId}-${section.id}`}
              data-testid={`${testId}-group-${section.id}`}
              className="scroll-mt-24 pt-10 first:pt-4 sm:pt-16"
            >
              <h3 className="text-[clamp(1.6rem,3vw,2.4rem)] font-extrabold leading-tight tracking-[-0.04em]">
                {section.title}{" "}
                <span data-testid={`${testId}-group-count-${section.id}`} className="font-semibold tabular-nums text-slate">
                  {section.members.length + section.extra.length}
                </span>
              </h3>
              <p className="mt-1.5 max-w-2xl text-slate">{section.body}</p>
              <TourSpread
                className="mt-6"
                tours={section.listed}
                supplierReferences={section.extra}
                photos={photos}
                city={state.city === "all" ? undefined : state.city}
              />
              {section.listed.length < section.members.length && (
                <Button
                  variant="petrol"
                  size="lg"
                  className="mt-9"
                  data-testid={`${testId}-show-all-${section.id}`}
                  onClick={() => setOpened((prev) => [...prev, section.id])}
                >
                  {fill(copy.showAll, { count: section.members.length })}
                </Button>
              )}
            </section>
          ))}
        </div>
      ) : shown.length + references.length > 0 ? (
        <TourSpread
          data-testid={`${testId}-results`}
          className="mt-4"
          tours={listed}
          supplierReferences={references}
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
      <DemoNote locale={locale} className="mt-9" />
      <div className="mt-5 flex flex-wrap items-center gap-x-9 gap-y-3">
        {!groups && listed.length < shown.length && (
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

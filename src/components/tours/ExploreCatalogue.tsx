"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronDown, MapPin, SlidersHorizontal, X } from "lucide-react";
import {
  catalogueSeasonLabel,
  durationLabel,
  guideLanguageLabel,
  MainFields,
  MoreFields,
  SEASON_CHOICES,
} from "@/components/tours/CatalogueFilterFields";
import {
  evaluateCatalogue,
  getFilterSuitability,
  type CatalogueFilters,
} from "@/components/tours/catalogueEngine";
import {
  getTourQuery,
  parseInitialCatalogueFilters,
  serializeCatalogueFilters,
  type InitialCatalogueFilters,
  type SortOption,
} from "@/components/tours/catalogueFilters";
import { ReturnByPills } from "@/components/discover/ReturnByPills";
import { TourCard } from "@/components/tours/TourCard";
import { getSpreadFrames } from "@/components/tours/TourSpread";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SplitTitle } from "@/components/ui/SplitTitle";
import { getCategoryMeta, getDepartureHubMeta, getLocalizedDepartureHubs } from "@/config/navigation";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import {
  checkDateSeasonContradiction,
  getSeasonForDate,
  getSeasonLabel,
  getSeasonShortLabel,
} from "@/lib/availability";
import {
  formatDateLocalized,
  formatPartySummary,
  formatToursCount,
  pluralizePl,
} from "@/lib/i18n/formatting";
import { getDiscoverCopy } from "@/lib/i18n/discover";
import { getPageCopy } from "@/lib/i18n/pages";
import { PUBLIC_DURATIONS } from "@/lib/publicCatalogue";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug, SeasonFilter, Tour } from "@/types/domain";

export interface ExploreCatalogueProps {
  tours: Tour[];
  initialFilters: InitialCatalogueFilters;
}

const EMPTY = parseInitialCatalogueFilters({});

const toRecord = (params: URLSearchParams) =>
  Object.fromEntries(params.entries());

export function ExploreCatalogue({
  tours,
  initialFilters,
}: ExploreCatalogueProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, messages } = useLocale();
  const { setPreferredDepartureCity } = useTravelPreferences();
  const copy = getPageCopy(locale).catalogue;
  const discover = getDiscoverCopy(locale);
  const pl = locale === "pl";

  const [state, setState] = useState<InitialCatalogueFilters>(initialFilters);
  const [draft, setDraft] = useState<CatalogueFilters>(initialFilters);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [unavailableOpen, setUnavailableOpen] = useState(false);

  // Links elsewhere on the site change the query string while this component
  // stays mounted. Our own router.replace calls are recognised and skipped.
  const urlQuery = searchParams.toString();
  const [seenQuery, setSeenQuery] = useState(urlQuery);
  const [ownQueries, setOwnQueries] = useState<string[]>([]);
  if (urlQuery !== seenQuery) {
    setSeenQuery(urlQuery);
    if (ownQueries.includes(urlQuery)) {
      setOwnQueries((prev) => prev.filter((q) => q !== urlQuery));
    } else {
      setState(parseInitialCatalogueFilters(toRecord(searchParams)));
    }
  }

  useEffect(() => {
    const onPopState = () => {
      setOwnQueries([]);
      setState(
        parseInitialCatalogueFilters(
          toRecord(new URLSearchParams(window.location.search)),
        ),
      );
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const commit = (next: InitialCatalogueFilters) => {
    setState(next);
    if (next.city !== "all" && next.city !== state.city) {
      setPreferredDepartureCity(next.city);
    }
    const qs = serializeCatalogueFilters(next).toString();
    setOwnQueries((prev) => [...prev.slice(-8), qs]);
    router.replace(qs ? `/${locale}/tours?${qs}` : `/${locale}/tours`, {
      scroll: false,
    });
  };
  const update = (patch: Partial<InitialCatalogueFilters>) =>
    commit({ ...state, ...patch });
  const clearAll = () => commit({ ...EMPTY, view: state.view });

  const { availableTours, unavailableOnDate, hiddenOnRequestCount } = useMemo(
    () => evaluateCatalogue(tours, state, state.sort, locale),
    [tours, state, locale],
  );
  const draftCount = useMemo(
    () =>
      sheetOpen
        ? evaluateCatalogue(tours, draft, "recommended", locale).availableTours
            .length
        : 0,
    [tours, draft, sheetOpen, locale],
  );

  const contradiction = useMemo(() => {
    const none = { dateSeason: null, message: "" };
    if (!state.date || state.season === "all" || state.season === "year-round")
      return none;
    const dateSeason = getSeasonForDate(state.date);
    if (state.season === "off-season") {
      if (dateSeason !== "summer") return none;
      return {
        dateSeason,
        message: pl
          ? `Wybrana data (${formatDateLocalized(state.date, locale)}) wypada latem, a filtr pokazuje wyjazdy poza sezonem letnim.`
          : `${formatDateLocalized(state.date, locale)} falls in summer, while the filter shows off-season excursions.`,
      };
    }
    const check = checkDateSeasonContradiction(
      state.date,
      state.season as SeasonFilter,
    );
    if (!check.hasContradiction || !dateSeason) return none;
    return {
      dateSeason,
      message: pl
        ? `Wybrana data (${formatDateLocalized(state.date, locale)}) wypada w sezonie: ${getSeasonLabel(dateSeason, locale)}, a filtr jest ustawiony na: ${getSeasonShortLabel(state.season as SeasonFilter, locale)}.`
        : `${formatDateLocalized(state.date, locale)} falls in ${getSeasonLabel(dateSeason, locale).toLowerCase()}, while the filter is set to ${getSeasonShortLabel(state.season as SeasonFilter, locale).toLowerCase()}.`,
    };
  }, [state.date, state.season, locale, pl]);

  const cityName =
    state.city === "all" ? null : getDepartureHubMeta(state.city, locale)?.name;

  const chips = (
    [
      cityName && [`${copy.from}: ${cityName}`, { city: "all" }],
      state.date && [formatDateLocalized(state.date, locale), { date: "" }],
      state.duration !== "all" && [
        durationLabel(state.duration, messages),
        { duration: "all" },
      ],
      state.returnBy !== "any" && [
        discover.returnBy.chip[state.returnBy],
        { returnBy: "any" },
      ],
      state.pick !== "all" && [
        discover.themes.chips[state.pick],
        { pick: "all" },
      ],
      state.season !== "all" && [
        catalogueSeasonLabel(state.season, messages, locale),
        { season: "all" },
      ],
      state.category !== "all" && [
        getCategoryMeta(state.category, locale)?.name ?? state.category,
        { category: "all" },
      ],
      state.maxPrice && [
        pl ? `Do ${state.maxPrice} €` : `Up to €${state.maxPrice}`,
        { maxPrice: "", includeOnRequest: false },
      ],
      state.tourType !== "all" && [
        state.tourType === "private"
          ? messages.catalogue.vipOption
          : messages.catalogue.standardOption,
        { tourType: "all" },
      ],
      state.difficulty !== "all" && [
        copy.levels[state.difficulty],
        { difficulty: "all" },
      ],
      state.language !== "all" && [
        guideLanguageLabel(state.language, locale),
        { language: "all" },
      ],
      state.family && [messages.catalogue.familyFriendlyOnly, { family: false }],
      state.travellers && [
        state.adults
          ? formatPartySummary(
              Number(state.adults),
              Number(state.children),
              0,
              locale,
            )
          : pl
            ? `Osoby: ${state.travellers}+`
            : `${state.travellers}+ travellers`,
        { travellers: "", adults: "", children: "" },
      ],
      state.q.trim() && [`“${state.q.trim()}”`, { q: "" }],
    ] as (false | "" | null | undefined | [string, Partial<InitialCatalogueFilters>])[]
  ).filter((c): c is [string, Partial<InitialCatalogueFilters>] => Boolean(c));

  const showUnavailable =
    unavailableOnDate.length > 0 &&
    (unavailableOpen || availableTours.length === 0);
  const list = state.view === "list";
  const tourQuery = getTourQuery(state);
  const frames = getSpreadFrames(availableTours.length);

  return (
    <div className="page-shell pb-20 sm:pb-28">
      <div className="space-y-3 border-t-2 border-ink pt-4 max-sm:rounded-[1.3rem] max-sm:border max-sm:border-sand/90 max-sm:bg-[#fffcf7] max-sm:p-3 lg:hidden">
        <label className="flex items-center gap-3 text-sm font-semibold text-slate">
          <span className="flex shrink-0 items-center gap-1.5">
            <MapPin className="h-4 w-4 text-accent sm:hidden" aria-hidden="true" />
            {copy.from}
          </span>
          <select
            data-testid="catalogue-quick-city"
            value={state.city}
            onChange={(event) =>
              update({ city: event.target.value as DepartureHubSlug | "all" })
            }
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-sand bg-white px-3 text-base font-semibold text-ink max-sm:bg-linen/45"
          >
            <option value="all">{copy.anyCity}</option>
            {getLocalizedDepartureHubs(locale).map(({ slug, name }) => (
              <option key={slug} value={slug}>{name}</option>
            ))}
          </select>
        </label>
        <div
          role="group"
          aria-label={messages.catalogue.durationLabel}
          data-testid="public-duration-categories"
          className="grid grid-cols-3 gap-2 max-sm:gap-1 max-sm:rounded-xl max-sm:bg-linen/70 max-sm:p-1"
        >
          {PUBLIC_DURATIONS.map((duration) => {
            const active = state.duration === duration;
            return (
              <button
                key={duration}
                type="button"
                data-testid={`catalogue-duration-${duration}`}
                aria-pressed={active}
                onClick={() => update({ duration: active ? "all" : duration })}
                className={cn(
                  "min-h-11 cursor-pointer rounded-xl border px-2 py-2 text-sm font-bold leading-tight transition-colors",
                  active
                    ? "border-petrol bg-petrol text-ivory"
                    : "border-sand bg-ivory text-petrol-deep hover:border-petrol max-sm:border-transparent max-sm:bg-transparent",
                )}
              >
                {copy.durationShort[duration]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter bar */}
      <div
        role="search"
        aria-label={messages.catalogue.filtersTitle}
        className="hidden border-t-2 border-ink pt-5 lg:block"
      >
        <div className="grid grid-cols-5 gap-6">
          <MainFields tours={tours} filters={state} onChange={update} />
        </div>
        <div
          id="more-filters"
          hidden={!moreOpen}
          className="mt-5 grid grid-cols-4 gap-x-6 gap-y-5"
        >
          <MoreFields tours={tours} filters={state} onChange={update} />
        </div>
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="more-filters"
          onClick={() => setMoreOpen((open) => !open)}
          className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 font-bold text-accent"
        >
          {moreOpen ? copy.fewer : copy.more}
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform",
              moreOpen && "rotate-180",
            )}
          />
        </button>
      </div>

      <ReturnByPills
        value={state.returnBy}
        onChange={(returnBy) => update({ returnBy })}
        className="mt-4 lg:mt-5"
      />

      {/* Seasons, as tabs */}
      <div
        role="group"
        aria-label={messages.catalogue.seasonLabel}
        className="-mx-5 mt-2 flex gap-6 overflow-x-auto px-5 [scrollbar-width:none] max-sm:mt-3 max-sm:gap-1.5 sm:mx-0 sm:flex-wrap sm:gap-x-8 sm:overflow-visible sm:px-0 lg:mt-6 [&::-webkit-scrollbar]:hidden"
      >
        {SEASON_CHOICES.map((value) => {
          const active = state.season === value;
          return (
            <button
              key={value}
              type="button"
              data-testid={`season-filter-${value}`}
              aria-pressed={active}
              onClick={() => update({ season: value })}
              className={cn(
                "min-h-11 shrink-0 cursor-pointer whitespace-nowrap text-[clamp(1.15rem,1.7vw,1.5rem)] tracking-[-0.03em] transition-colors max-sm:rounded-full max-sm:border max-sm:px-3 max-sm:text-sm max-sm:tracking-normal max-sm:no-underline",
                active
                  ? "font-extrabold text-ink underline decoration-terracotta decoration-[3px] underline-offset-[7px] max-sm:border-petrol/30 max-sm:bg-aqua/35 max-sm:text-petrol-deep"
                  : "font-semibold text-slate hover:text-ink max-sm:border-sand/80",
              )}
            >
              {catalogueSeasonLabel(value, messages, locale)}
            </button>
          );
        })}
      </div>

      {contradiction.dateSeason && (
        <div
          role="status"
          data-testid="date-season-contradiction"
          className="mt-6 border-l-4 border-terracotta bg-linen p-5 sm:p-6"
        >
          <p className="text-lg font-bold">
            {messages.catalogue.contradictionNoticeTitle}
          </p>
          <p className="mt-1 max-w-3xl text-slate">{contradiction.message}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              size="sm"
              data-testid="contradiction-switch-season"
              onClick={() => update({ season: contradiction.dateSeason! })}
            >
              {pl ? "Pokaż sezon:" : "Switch to"}{" "}
              {getSeasonShortLabel(contradiction.dateSeason, locale)}
            </Button>
            <Button
              size="sm"
              variant="outline"
              data-testid="contradiction-all-seasons"
              onClick={() => update({ season: "all" })}
            >
              {messages.catalogue.allSeasons}
            </Button>
            <Button
              size="sm"
              variant="outline"
              data-testid="contradiction-clear-date"
              onClick={() => update({ date: "" })}
            >
              {pl ? "Wyczyść datę" : "Clear the date"}
            </Button>
          </div>
        </div>
      )}

      {/* Count, sort, view */}
      <div className="sticky top-14 z-30 -mx-5 mt-3 border-b border-sand bg-ivory px-5 py-3 max-sm:top-[calc(4.25rem+env(safe-area-inset-top,0px))] max-sm:bg-ivory/95 max-sm:py-2 max-sm:backdrop-blur sm:top-[72px] sm:mx-0 sm:px-0 lg:static lg:mt-8 lg:border-t-2 lg:border-ink lg:py-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] max-sm:gap-x-3">
          <p
            data-testid="catalogue-results-count"
            aria-live="polite"
            className="order-last flex-1 text-[15px] text-slate max-sm:col-start-1 max-sm:row-start-1 max-sm:text-sm max-sm:leading-snug lg:order-none lg:flex-none lg:text-lg"
          >
            <span className="font-extrabold text-ink">
              {availableTours.length}
            </span>{" "}
            {pl
              ? pluralizePl(
                  availableTours.length,
                  "wycieczka",
                  "wycieczki",
                  "wycieczek",
                )
              : `excursion${availableTours.length === 1 ? "" : "s"}`}
            {cityName && (
              <>
                {" "}
                {pl ? "· wyjazd:" : "from"} {cityName}
              </>
            )}
            {state.date && <> · {formatDateLocalized(state.date, locale)}</>}
          </p>
          <Button
            variant="outline"
            size="sm"
            data-testid="mobile-filters-open"
            aria-expanded={sheetOpen}
            onClick={() => {
              setDraft(state);
              setSheetOpen(true);
            }}
            className="min-h-11 max-sm:col-start-2 max-sm:row-start-1 max-sm:justify-self-end max-sm:bg-[#fffcf7] lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            {messages.catalogue.showFilters}
            {chips.length > 0 && ` (${chips.length})`}
          </Button>
          <div className="ml-auto flex items-center gap-4 max-lg:basis-[45%] max-lg:justify-end max-sm:col-start-1 max-sm:row-start-2 max-sm:ml-0 max-sm:justify-start">
            <div
              role="group"
              aria-label={pl ? "Widok katalogu" : "Catalogue view"}
              className="flex max-sm:min-w-0 max-sm:rounded-full max-sm:bg-linen/80 max-sm:p-0.5"
            >
              {(["grid", "list"] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  data-testid={`view-${view}-btn`}
                  aria-pressed={state.view === view}
                  onClick={() => update({ view })}
                  className={cn(
                    "min-h-11 cursor-pointer px-2 text-[15px] transition-colors max-sm:flex-1 max-sm:rounded-full max-sm:px-2.5 max-sm:text-sm",
                    state.view === view
                      ? "font-bold text-ink underline decoration-terracotta decoration-2 underline-offset-[6px] max-sm:bg-[#fffcf7] max-sm:text-petrol-deep max-sm:no-underline max-sm:shadow-sm"
                      : "font-medium text-slate hover:text-ink",
                  )}
                >
                  {view === "grid" ? copy.photos : copy.timetable}
                </button>
              ))}
            </div>
          </div>
          <label htmlFor="sort-select" className="sr-only">
            {messages.catalogue.sortLabel}
          </label>
          <select
            id="sort-select"
            data-testid="sort-select"
            value={state.sort}
            onChange={(e) => update({ sort: e.target.value as SortOption })}
            className="order-last h-11 max-w-[55%] cursor-pointer bg-transparent text-[15px] font-semibold max-sm:col-start-2 max-sm:row-start-2 max-sm:max-w-full max-sm:justify-self-end max-sm:text-sm lg:order-none lg:max-w-none"
          >
            <option value="recommended">
              {messages.catalogue.sortOptions.featured}
            </option>
            <option value="price-asc">
              {messages.catalogue.sortOptions.priceAsc}
            </option>
            <option value="price-desc">
              {messages.catalogue.sortOptions.priceDesc}
            </option>
            <option value="duration">
              {messages.catalogue.sortOptions.durationAsc}
            </option>
          </select>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-0 max-sm:gap-x-2 max-sm:gap-y-1">
          {chips.map(([label, patch]) => (
            <button
              key={label}
              type="button"
              onClick={() => update(patch)}
              aria-label={`${pl ? "Usuń filtr" : "Remove filter"}: ${label}`}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-[15px] font-semibold hover:text-accent max-sm:rounded-full max-sm:bg-linen/60 max-sm:px-3 max-sm:text-sm",
                ("city" in patch || "duration" in patch) && "max-lg:hidden",
              )}
            >
              {label}
              <X className="h-4 w-4 text-accent" strokeWidth={2.5} />
            </button>
          ))}
          <button
            type="button"
            data-testid="clear-filters-btn"
            onClick={clearAll}
            className="min-h-11 cursor-pointer text-[15px] font-semibold text-slate underline underline-offset-4 hover:text-ink"
          >
            {messages.catalogue.clearFilters}
          </button>
        </div>
      )}

      {state.pick !== "all" && (
        <p
          data-testid="pick-rule"
          className="mt-3 max-w-3xl border-l-4 border-aqua pl-4 text-[15px] text-slate"
        >
          {discover.themes.rules[state.pick]}
        </p>
      )}

      {hiddenOnRequestCount > 0 && !state.includeOnRequest && (
        <p data-testid="on-request-price-note" className="mt-4 text-slate">
          {pl
            ? `Poza tym limitem: ${formatToursCount(hiddenOnRequestCount, "pl")} z ceną na zapytanie.`
            : `${formatToursCount(hiddenOnRequestCount, "en")} with a price on request ${hiddenOnRequestCount === 1 ? "is" : "are"} hidden.`}{" "}
          <button
            type="button"
            onClick={() => update({ includeOnRequest: true })}
            className="min-h-11 cursor-pointer font-bold text-accent"
          >
            {pl ? "Pokaż je" : "Show them"}
          </button>
        </p>
      )}

      {availableTours.length === 0 ? (
        <div className="py-16 sm:py-24">
          <h2 className="type-display-section max-w-2xl">
            {messages.catalogue.noResultsTitle}
          </h2>
          <p className="mt-4 max-w-xl text-lg text-slate">
            {messages.catalogue.noResultsBody}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={clearAll}>{messages.catalogue.clearFilters}</Button>
            {state.date && (
              <Button variant="outline" onClick={() => update({ date: "" })}>
                {pl ? "Wyczyść datę" : "Clear the date"}
              </Button>
            )}
            {state.city !== "all" && (
              <Button variant="outline" onClick={() => update({ city: "all" })}>
                {messages.catalogue.allCities}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div
          data-testid="catalogue-results-grid"
          className={
            list
              ? "mt-2"
              : "mt-8 grid gap-x-6 gap-y-14 max-sm:mt-4 max-sm:gap-y-5 sm:grid-cols-2 lg:grid-cols-12"
          }
        >
          {availableTours.map(({ tour, dateAvailability }, i) => {
            const frame = frames[i];
            return (
              <TourCard
                key={tour.id}
                tour={tour}
                variant={list ? "compact" : "editorial"}
                size={!list && frame.large ? "lg" : "md"}
                className={list ? undefined : frame.item}
                photoClassName={list ? undefined : frame.photo}
                priority={i < 2}
                query={tourQuery}
                pinCity={state.returnBy !== "any"}
                suitability={getFilterSuitability(tour, state) ?? undefined}
                childrenInParty={Number(state.children) > 0}
                party={Number(state.adults) > 0
                  ? { adults: Number(state.adults), children: Number(state.children) }
                  : undefined}
                preferredCitySlug={
                  state.city !== "all" ? state.city : undefined
                }
                availabilityBadge={
                  state.date && dateAvailability
                    ? {
                        status: dateAvailability.status,
                        message: `${dateAvailability.statusLabel} · ${formatDateLocalized(state.date, locale)}`,
                      }
                    : undefined
                }
              />
            );
          })}
        </div>
      )}

      <p className="mt-10 text-[15px] text-slate">{copy.seasonsNote}</p>

      {state.date && unavailableOnDate.length > 0 && (
        <section
          data-testid="unavailable-on-date-section"
          className="mt-12 border-t-2 border-ink pt-5"
        >
          <button
            type="button"
            aria-expanded={showUnavailable}
            onClick={() => setUnavailableOpen((open) => !open)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-left"
          >
            <h2 className="text-2xl">
              {pl
                ? `Nie odbywają się ${formatDateLocalized(state.date, locale)} (${unavailableOnDate.length})`
                : `Not running on ${formatDateLocalized(state.date, locale)} (${unavailableOnDate.length})`}
            </h2>
            <ChevronDown
              className={cn(
                "h-5 w-5 shrink-0 transition-transform",
                showUnavailable && "rotate-180",
              )}
            />
          </button>
          {showUnavailable && (
            <ul className="mt-3 divide-y divide-sand">
              {unavailableOnDate.map(
                ({ tour, dateAvailability, nextAvailableDate }) => (
                  <li
                    key={tour.id}
                    className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
                  >
                    <div>
                      <LocaleLink
                        href={`/tours/${tour.slug}`}
                        className="text-lg font-bold hover:text-accent"
                      >
                        {tour.title}
                      </LocaleLink>
                      <p className="text-[15px] text-slate">
                        <span className="font-semibold text-accent">
                          {dateAvailability.statusLabel}
                        </span>
                        {dateAvailability.reason &&
                          `. ${dateAvailability.reason}`}
                      </p>
                    </div>
                    {nextAvailableDate && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => update({ date: nextAvailableDate })}
                        className="self-start"
                      >
                        {pl ? "Sprawdź" : "Try"}{" "}
                        {formatDateLocalized(nextAvailableDate, locale)}
                      </Button>
                    )}
                  </li>
                ),
              )}
            </ul>
          )}
        </section>
      )}

      <div className="mt-20 grid gap-6 rounded-[1.75rem] bg-aqua p-7 sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <h2 className="type-display-section">
          <SplitTitle parts={copy.planTitle} />
        </h2>
        <div>
          <p className="text-lg leading-relaxed">{copy.planBody}</p>
          <LocaleLink
            href="/build-your-trip"
            className="mt-3 inline-flex min-h-11 items-center gap-2 text-lg font-bold underline decoration-2 underline-offset-[6px]"
          >
            {copy.planCta} <ArrowRight className="h-5 w-5" />
          </LocaleLink>
        </div>
      </div>

      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={messages.catalogue.filtersTitle}
        closeLabel={messages.common.close}
        dataTestId="mobile-filters-sheet"
        footer={
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              data-testid="mobile-filters-clear"
              onClick={() => setDraft(EMPTY)}
            >
              {pl ? "Wyczyść" : "Clear"}
            </Button>
            <Button
              data-testid="mobile-filters-apply"
              onClick={() => {
                update(draft);
                setSheetOpen(false);
              }}
              className="flex-1"
            >
              {messages.catalogue.applyFilters} ({draftCount})
            </Button>
          </div>
        }
      >
        <div className="grid gap-5">
          <MainFields
            prefix="mobile-"
            tours={tours}
            filters={draft}
            onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
          />
          <MoreFields
            prefix="mobile-"
            tours={tours}
            filters={draft}
            onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
          />
        </div>
      </BottomSheet>
    </div>
  );
}

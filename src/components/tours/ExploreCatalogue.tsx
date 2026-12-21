"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronDown, LayoutGrid, MapPin, Rows3, SlidersHorizontal, X } from "lucide-react";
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
  getHolidayDays,
  getTourQuery,
  parseInitialCatalogueFilters,
  serializeCatalogueFilters,
  validHolidayEnd,
  type InitialCatalogueFilters,
  type SortOption,
} from "@/components/tours/catalogueFilters";
import { ReturnByPills } from "@/components/discover/ReturnByPills";
import { SupplierReferenceCard } from "@/components/tours/SupplierReferenceCard";
import { filterOwnedCards, type SupplierReferenceCardData } from "@/lib/ownedOfferPresentation";
import { TourCard } from "@/components/tours/TourCard";
import { getSpreadFrames } from "@/components/tours/TourSpread";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { DemoNote } from "@/components/ui/DemoNote";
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
import { setTravelDates } from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { DepartureHubSlug, SeasonFilter, Tour } from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export interface ExploreCatalogueProps {
  tours: Tour[];
  ownedCards?: SupplierReferenceCardData[];
  initialFilters: InitialCatalogueFilters;
}

const EMPTY = parseInitialCatalogueFilters({});

const toRecord = (params: URLSearchParams) =>
  Object.fromEntries(params.entries());

export function ExploreCatalogue({
  tours,
  ownedCards = [],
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

  const { availableTours: nativeAvailable, unavailableOnDate, hiddenOnRequestCount } = useMemo(
    () => evaluateCatalogue(tours, state, state.sort, locale),
    [tours, state, locale],
  );
  const extra = filterOwnedCards(ownedCards, state);
  const mapped = new Set(extra.map((card) => card.legacySlug));
  const availableTours = nativeAvailable.filter(({ tour }) => !mapped.has(tour.slug));
  const resultCount = availableTours.length + extra.length;
  const draftCount = useMemo(
    () => {
      if (!sheetOpen) return 0;
      const matching = filterOwnedCards(ownedCards, draft);
      const replaced = new Set(matching.map((card) => card.legacySlug));
      return matching.length + evaluateCatalogue(tours, draft, "recommended", locale).availableTours
        .filter(({ tour }) => !replaced.has(tour.slug)).length;
    },
    [tours, draft, sheetOpen, locale, ownedCards],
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
        message: tx(locale, "{0} falls in summer, while the filter shows off-season excursions.", "Wybrana data ({0}) wypada latem, a filtr pokazuje wyjazdy poza sezonem letnim.", formatDateLocalized(state.date, locale)),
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
        : tx(
            locale,
            "{0} falls in {1}, while the filter is set to {2}.",
            undefined,
            formatDateLocalized(state.date, locale),
            locale === "de" ? getSeasonLabel(dateSeason, locale) : getSeasonLabel(dateSeason, locale).toLowerCase(),
            locale === "de"
              ? getSeasonShortLabel(state.season as SeasonFilter, locale)
              : getSeasonShortLabel(state.season as SeasonFilter, locale).toLowerCase(),
          ),
    };
  }, [state.date, state.season, locale, pl]);

  const stayEnd = validHolidayEnd(state.date, state.until);
  // The homepage follows the season of the dates searched here.
  useEffect(() => {
    if (state.date) setTravelDates({ from: state.date, until: stayEnd });
  }, [state.date, stayEnd]);
  const stayLength = getHolidayDays(state.date, state.until).length;
  const dateLabel = stayEnd
    ? `${formatDateLocalized(state.date, locale)} – ${formatDateLocalized(stayEnd, locale)}`
    : state.date
      ? formatDateLocalized(state.date, locale)
      : "";

  const cityName =
    state.city === "all" ? null : getDepartureHubMeta(state.city, locale)?.name;

  const chips = (
    [
      cityName && [`${copy.from}: ${cityName}`, { city: "all" }],
      state.date && [dateLabel, { date: "", until: "" }],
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
        tx(locale, "Up to €{0}", "Do {0} €", state.maxPrice),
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
          : tx(locale, "{0}+ travellers", "Osoby: {0}+", state.travellers),
        { travellers: "", adults: "", children: "" },
      ],
      state.q.trim() && [`“${state.q.trim()}”`, { q: "" }],
    ] as (false | "" | null | undefined | [string, Partial<InitialCatalogueFilters>])[]
  ).filter((c): c is [string, Partial<InitialCatalogueFilters>] => Boolean(c));

  const showUnavailable =
    unavailableOnDate.length > 0 &&
    (unavailableOpen || resultCount === 0);
  const list = state.view === "list";
  const tourQuery = getTourQuery(state);
  const frames = getSpreadFrames(resultCount);

  return (
    <div className="page-shell pb-20 sm:pb-28">
      {/* Phones and tablets: town and filters in one bar, then the length of the day */}
      <div className="lg:hidden">
        <div className="flex items-center gap-1 rounded-full bg-paper p-1.5 pl-5">
          <MapPin className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <label className="min-w-0 flex-1">
            <span className="sr-only">{copy.from}</span>
            <select
              data-testid="catalogue-quick-city"
              value={state.city}
              onChange={(event) =>
                update({ city: event.target.value as DepartureHubSlug | "all" })
              }
              className="field field-bare pl-1.5"
            >
              <option value="all">{copy.anyCity}</option>
              {getLocalizedDepartureHubs(locale).map(({ slug, name }) => (
                <option key={slug} value={slug}>{name}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            data-testid="mobile-filters-open"
            aria-expanded={sheetOpen}
            onClick={() => {
              setDraft(state);
              setSheetOpen(true);
            }}
            className="relative ml-2 grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-petrol text-ivory"
          >
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">{messages.catalogue.showFilters}</span>
            {chips.length > 0 && (
              <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-terracotta px-1 text-center text-[11px] font-bold leading-5 text-petrol-deep">
                {chips.length}
              </span>
            )}
          </button>
        </div>
        <div
          role="group"
          aria-label={messages.catalogue.durationLabel}
          data-testid="public-duration-categories"
          className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-linen p-1"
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
                  "min-h-11 cursor-pointer rounded-full px-2 text-sm font-bold leading-tight transition-colors",
                  active
                    ? "bg-petrol text-ivory"
                    : "text-petrol-deep hover:bg-linen-deep",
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
        className="hidden lg:block"
      >
        <div
          className={cn(
            "search-bar grid",
            state.date ? "grid-cols-6" : "grid-cols-5",
          )}
        >
          <MainFields tours={tours} filters={state} onChange={update} />
        </div>
        <div
          id="more-filters"
          hidden={!moreOpen}
          className="search-bar mt-2 grid grid-cols-4 [&[hidden]]:hidden"
        >
          <MoreFields tours={tours} filters={state} onChange={update} />
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-6">
        <ReturnByPills
          value={state.returnBy}
          onChange={(returnBy) => update({ returnBy })}
          className="min-w-0"
        />
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="more-filters"
          onClick={() => setMoreOpen((open) => !open)}
          className="hidden min-h-11 shrink-0 cursor-pointer items-center gap-2 font-bold text-accent lg:inline-flex"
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

      {/* Seasons, as tabs */}
      <div
        role="group"
        aria-label={messages.catalogue.seasonLabel}
        className="mt-3 hidden flex-wrap gap-x-8 sm:flex lg:mt-6"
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
                "min-h-11 shrink-0 cursor-pointer whitespace-nowrap text-[clamp(1.15rem,1.7vw,1.5rem)] tracking-[-0.03em] transition-colors",
                active
                  ? "font-extrabold text-ink underline decoration-terracotta decoration-[3px] underline-offset-[7px]"
                  : "font-semibold text-slate hover:text-ink",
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
              {tx(locale, "Switch to", "Pokaż sezon:")}{" "}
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
              {tx(locale, "Clear the date", "Wyczyść datę")}
            </Button>
          </div>
        </div>
      )}

      {/* Count, view, sort */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top,0px))] z-30 -mx-5 mt-4 flex items-center gap-x-3 border-b border-ink/15 bg-ivory px-5 py-1.5 sm:top-16 sm:mx-0 sm:gap-x-5 sm:px-0 lg:static lg:mt-7 lg:py-3">
        <p
          data-testid="catalogue-results-count"
          aria-live="polite"
          className="min-w-0 flex-1 text-sm leading-snug text-slate sm:text-lg"
        >
          <span className="font-extrabold text-ink">
            {resultCount}
          </span>{" "}
          {pl
            ? pluralizePl(
                resultCount,
                "wycieczka",
                "wycieczki",
                "wycieczek",
              )
            : tx(locale, "{0, plural, one {excursion} other {excursions}}", undefined, resultCount)}
          {cityName && (
            <span className="max-sm:hidden">
              {" "}
              {tx(locale, "from", "· wyjazd:")} {cityName}
            </span>
          )}
          {state.date && (
            // A whole stay is long on a phone; the chip below still shows it.
            <span className={stayEnd ? "max-sm:hidden" : undefined}>
              {" "}
              · {dateLabel}
            </span>
          )}
        </p>
        <label htmlFor="sort-select" className="sr-only">
          {messages.catalogue.sortLabel}
        </label>
        <select
          id="sort-select"
          data-testid="sort-select"
          value={state.sort}
          onChange={(e) => update({ sort: e.target.value as SortOption })}
          className="field field-bare !w-auto max-w-[clamp(5.5rem,30vw,8.75rem)] !text-[15px] sm:max-w-none"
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
        <div
          role="group"
          aria-label={tx(locale, "Catalogue view", "Widok katalogu")}
          className="flex shrink-0 rounded-full bg-linen p-0.5"
        >
          {(["grid", "list"] as const).map((view) => {
            const Icon = view === "grid" ? LayoutGrid : Rows3;
            return (
              <button
                key={view}
                type="button"
                data-testid={`view-${view}-btn`}
                aria-pressed={state.view === view}
                title={view === "grid" ? copy.photos : copy.timetable}
                onClick={() => update({ view })}
                className={cn(
                  "inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-bold transition-colors lg:h-10 lg:px-4",
                  state.view === view
                    ? "bg-paper text-petrol-deep"
                    : "text-slate hover:text-ink",
                )}
              >
                <Icon className="h-[1.15rem] w-[1.15rem]" aria-hidden="true" />
                <span className="max-lg:sr-only">
                  {view === "grid" ? copy.photos : copy.timetable}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2">
          {chips.map(([label, patch]) => (
            <button
              key={label}
              type="button"
              onClick={() => update(patch)}
              aria-label={`${tx(locale, "Remove filter", "Usuń filtr")}: ${label}`}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-linen px-4 text-sm font-semibold transition-colors hover:bg-linen-deep",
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
            className="ml-2 min-h-11 cursor-pointer text-[15px] font-semibold text-slate underline underline-offset-4 hover:text-ink"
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
            : tx(
                locale,
                "{0, plural, one {# excursion with a price on request is hidden.} other {# excursions with a price on request are hidden.}}",
                undefined,
                hiddenOnRequestCount,
              )}{" "}
          <button
            type="button"
            onClick={() => update({ includeOnRequest: true })}
            className="min-h-11 cursor-pointer font-bold text-accent"
          >
            {tx(locale, "Show them", "Pokaż je")}
          </button>
        </p>
      )}

      {resultCount === 0 ? (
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
              <Button variant="outline" onClick={() => update({ date: "", until: "" })}>
                {tx(locale, "Clear the date", "Wyczyść datę")}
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
              : "mt-5 grid gap-x-6 gap-y-9 sm:mt-8 sm:grid-cols-2 sm:gap-y-14 lg:grid-cols-12"
          }
        >
          {availableTours.map(({ tour, dateAvailability, matchingDates }, i) => {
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
                query={
                  matchingDates
                    ? getTourQuery({ ...state, date: matchingDates[0] })
                    : tourQuery
                }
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
                        message: matchingDates
                          ? `${copy.stayRuns
                              .replace("{n}", String(matchingDates.length))
                              .replace("{total}", String(stayLength))} · ${copy.stayFirst.replace(
                              "{date}",
                              formatDateLocalized(matchingDates[0], locale),
                            )}`
                          : `${dateAvailability.statusLabel} · ${formatDateLocalized(state.date, locale)}`,
                      }
                    : undefined
                }
              />
            );
          })}
          {extra.map((card, index) => <SupplierReferenceCard key={card.cardId} card={card}
            className={list ? "my-3" : frames[availableTours.length + index].item} />)}
        </div>
      )}

      <DemoNote locale={locale} className="mt-10" />
      <p className="mt-1 max-w-2xl text-[13px] leading-snug text-slate">{copy.seasonsNote}</p>

      {state.date && unavailableOnDate.length > 0 && (
        <section
          data-testid="unavailable-on-date-section"
          className="mt-12 border-t border-ink/15 pt-5"
        >
          <button
            type="button"
            aria-expanded={showUnavailable}
            onClick={() => setUnavailableOpen((open) => !open)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-left"
          >
            <h2 className="text-2xl">
              {stayEnd
                ? `${copy.notDuringStay} (${unavailableOnDate.length})`
                : tx(locale, "Not running on {0} ({1})", "Nie odbywają się {0} ({1})", formatDateLocalized(state.date, locale), unavailableOnDate.length)}
            </h2>
            <ChevronDown
              className={cn(
                "h-5 w-5 shrink-0 transition-transform",
                showUnavailable && "rotate-180",
              )}
            />
          </button>
          {showUnavailable && (
            <ul className="mt-3 divide-y divide-ink/10">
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
                        {!stayEnd &&
                          dateAvailability.reason &&
                          `. ${dateAvailability.reason}`}
                      </p>
                    </div>
                    {nextAvailableDate && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          update({ date: nextAvailableDate, until: "" })
                        }
                        className="self-start"
                      >
                        {tx(locale, "Try", "Sprawdź")}{" "}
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
              {tx(locale, "Clear", "Wyczyść")}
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

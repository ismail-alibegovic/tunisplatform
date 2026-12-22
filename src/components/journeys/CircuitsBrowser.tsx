"use client";

import { useEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import {
  CircuitCard,
  type CircuitSummary,
} from "@/components/journeys/CircuitCard";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button, buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { ChoicePills, FilterGroup, SideFilters } from "@/components/ui/SideFilters";
import { useLocale } from "@/context/LocaleContext";
import {
  CIRCUIT_BUDGETS,
  collectionsForSeason,
  CIRCUIT_STARTS,
  CIRCUIT_STAYS,
  CIRCUIT_SEASONS,
  inCollection,
  filterCircuits,
  getCircuitDateFit,
  getCircuitLengths,
  NO_CIRCUIT_FILTERS,
  parseCircuitFilters,
  serializeCircuitFilters,
  type CircuitFilters,
} from "@/lib/circuitFilters";
import { CIRCUIT_THEMES } from "@/lib/circuitView";
import { useTravelSeason } from "@/lib/useTravelSeason";
import { tx } from "@/lib/i18n/catalog";
import { circuitSeasonLabel } from "@/lib/i18n/formatting";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill } from "@/lib/i18n/pages";
import { toIsoDateString } from "@/lib/utils";

/** Circuits shown before "Show more". */
const FIRST_CIRCUITS = 12;

const field = "field mt-1 !h-11 text-[15px]";
/** Choices beyond the length and the season. */
function hasFinerChoice(filters: CircuitFilters): boolean {
  return (
    filters.collection !== null ||
    filters.theme !== null ||
    filters.format !== null ||
    filters.price !== null ||
    filters.date !== "" ||
    filters.start !== null ||
    filters.stay !== null ||
    filters.budget !== null
  );
}

/**
 * Every multi-day route, chosen by the number of days someone has. The season
 * and the finer choices narrow it further; the URL keeps them for sharing.
 */
export function CircuitsBrowser({ circuits }: { circuits: CircuitSummary[] }) {
  const { locale, messages } = useLocale();
  const copy = getJourneysCopy(locale).circuits;
  const [filters, setFilters] = useState<CircuitFilters>(NO_CIRCUIT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);

  // Links from the homepage and shared searches open with their choices.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address bar after hydration
    setFilters(parseCircuitFilters(new URLSearchParams(window.location.search)));
  }, []);

  const update = (patch: Partial<CircuitFilters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    setShowAll(false);
    const query = serializeCircuitFilters(next);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    );
  };

  const lengths = getCircuitLengths(circuits);
  const shown = filterCircuits(circuits, filters);
  const listed = showAll ? shown : shown.slice(0, FIRST_CIRCUITS);
  const finer = hasFinerChoice(filters);
  const anyChoice = finer || filters.season !== null || filters.days !== null;
  const { season: travelSeason } = useTravelSeason();
  const collections = collectionsForSeason(travelSeason).filter((id) =>
    circuits.some((circuit) => inCollection(circuit, id)),
  );
  const select = "block min-w-0 text-[13px] font-medium text-slate";
  const note = (circuit: CircuitSummary) => {
    const fit = getCircuitDateFit(circuit, filters.date);
    return fit === "best" ? copy.bestNow : fit === "runs" ? copy.runsNow : undefined;
  };

  const dateField = (prefix = "") => (
    <label className={select}>
      {copy.date}
      <input
        data-testid={`${prefix}circuit-date`}
        type="date"
        min={toIsoDateString(new Date())}
        value={filters.date}
        onChange={(e) => update({ date: e.target.value })}
        suppressHydrationWarning
        className={field}
      />
    </label>
  );
  const fields = (prefix = "") => (
    <>
      <FilterGroup label={copy.lengthLabel}>
        <ChoicePills
          value={filters.days}
          none={null}
          onChange={(days) => update({ days })}
          choices={lengths.map((length) => ({
            value: length,
            label: `${length} ${copy.days}`,
            testId: `${prefix}circuit-days-${length}`,
          }))}
        />
      </FilterGroup>
      <FilterGroup label={copy.seasonLabel}>
        <ChoicePills
          value={filters.season}
          none={null}
          onChange={(season) => update({ season })}
          choices={CIRCUIT_SEASONS.map((season) => ({
            value: season,
            label: copy.seasons[season],
            testId: `${prefix}circuit-season-${season}`,
          }))}
        />
      </FilterGroup>
      <div className="py-3.5">{dateField(prefix)}</div>
      <FilterGroup label={copy.collectionsLabel}>
        <ChoicePills
          value={filters.collection}
          none={null}
          onChange={(collection) => update({ collection })}
          choices={collections.map((id) => ({
            value: id,
            label: copy.collections[id],
            testId: `${prefix}circuit-collection-${id}`,
          }))}
        />
      </FilterGroup>
      <div className="grid gap-3 py-3.5">
        <label className={select}>
          {copy.start}
          <select
            data-testid={`${prefix}circuit-start`}
            value={filters.start ?? ""}
            onChange={(e) =>
              update({ start: (e.target.value || null) as CircuitFilters["start"] })
            }
            className={field}
          >
            <option value="">{copy.anyStart}</option>
            {CIRCUIT_STARTS.map((start) => (
              <option key={start} value={start}>
                {copy.starts[start]}
              </option>
            ))}
          </select>
        </label>
        <label className={select}>
          {copy.stay}
          <select
            data-testid={`${prefix}circuit-stay`}
            value={filters.stay ?? ""}
            onChange={(e) =>
              update({ stay: (e.target.value || null) as CircuitFilters["stay"] })
            }
            className={field}
          >
            <option value="">{copy.anyStay}</option>
            {CIRCUIT_STAYS.map((stay) => (
              <option key={stay} value={stay}>
                {copy.stays[stay]}
              </option>
            ))}
          </select>
        </label>
        <label className={select}>
          {copy.theme}
          <select
            data-testid={`${prefix}circuit-theme`}
            value={filters.theme ?? ""}
            onChange={(e) =>
              update({ theme: (e.target.value || null) as CircuitFilters["theme"] })
            }
            className={field}
          >
            <option value="">{copy.anyTheme}</option>
            {CIRCUIT_THEMES.map((theme) => (
              <option key={theme} value={theme}>
                {copy.themes[theme]}
              </option>
            ))}
          </select>
        </label>
        <label className={select}>
          {copy.format}
          <select
            data-testid={`${prefix}circuit-format`}
            value={filters.format ?? ""}
            onChange={(e) =>
              update({ format: (e.target.value || null) as CircuitFilters["format"] })
            }
            className={field}
          >
            <option value="">{copy.anyFormat}</option>
            <option value="standard">{copy.standardOnly}</option>
            <option value="vip">{copy.vipOnly}</option>
          </select>
        </label>
        <label className={select}>
          {copy.budget}
          <select
            data-testid={`${prefix}circuit-budget`}
            value={filters.price === "on-request" ? "on-request" : (filters.budget ?? "")}
            onChange={(e) => {
              const value = e.target.value;
              update(
                value === "on-request"
                  ? { budget: null, price: "on-request" }
                  : { budget: (value || null) as CircuitFilters["budget"], price: null },
              );
            }}
            className={field}
          >
            <option value="">{copy.anyBudget}</option>
            {CIRCUIT_BUDGETS.map((budget) => (
              <option key={budget} value={budget}>
                {copy.budgets[budget]}
              </option>
            ))}
            <option value="on-request">{copy.onRequest}</option>
          </select>
        </label>
      </div>
    </>
  );
  const clearAll = () => update(NO_CIRCUIT_FILTERS);
  const count =
    shown.length === 1 ? copy.resultOne : fill(copy.results, { count: shown.length });

  return (
    <div className="lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:items-start lg:gap-8 xl:grid-cols-[17.5rem_minmax(0,1fr)]">
      <SideFilters testId="circuit-side-filters" title={copy.filterLabel} clearLabel={copy.clear}>
        {fields()}
      </SideFilters>
      <div className="min-w-0">
        {/* Phones and tablets: the length of the trip stays one tap away. */}
        <div className="flex items-center gap-2 lg:hidden">
          <label className="flex min-w-0 flex-1 items-center rounded-full bg-paper px-5">
            <span className="shrink-0 text-[14px] text-slate">{copy.lengthLabel}</span>
            <select
              data-testid="circuit-quick-days"
              value={filters.days ?? ""}
              onChange={(e) => update({ days: e.target.value ? Number(e.target.value) : null })}
              className="field field-bare !h-12 pl-3 font-bold"
            >
              <option value="">{copy.all}</option>
              {lengths.map((length) => (
                <option key={length} value={length}>
                  {length} {copy.days}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            data-testid="circuit-filters-open"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(true)}
            className="grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full bg-petrol text-ivory"
          >
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">{copy.filterLabel}</span>
          </button>
        </div>
      <p role="status" className="mt-2 min-h-11 content-center text-[15px] text-slate lg:mt-0 lg:min-h-0 lg:border-b lg:border-ink/15 lg:pb-3">
        {count}
        <span className="text-ink">
          {" · "}
          <span data-testid="circuit-season-label">{circuitSeasonLabel(locale)}</span>
        </span>
        {anyChoice && (
          <button
            type="button"
            data-testid="circuit-clear"
            onClick={clearAll}
            className="ml-3 min-h-11 cursor-pointer font-semibold text-ink underline underline-offset-4"
          >
            {copy.clear}
          </button>
        )}
      </p>

      {shown.length === 0 ? (
        <div
          data-testid="circuits-none"
          className="mt-5 rounded-[1.75rem] bg-aqua p-7 sm:p-10"
        >
          <p className="max-w-xl text-xl font-semibold leading-snug">
            {filters.days !== null && !finer && filters.season === null
              ? fill(copy.none, { days: filters.days })
              : copy.noneMatch}
          </p>
          <LocaleLink
            href={`/tailor-made${filters.days ? `?days=${filters.days}` : ""}#request`}
            className={buttonVariants({ size: "lg", className: "mt-6" })}
          >
            {filters.days !== null && !finer && filters.season === null
              ? fill(copy.noneCta, { days: filters.days })
              : copy.noneMatchCta}
          </LocaleLink>
        </div>
      ) : (
        <ul
          data-testid="circuits-list"
          className="mt-1 grid gap-3 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:mt-4 2xl:grid-cols-4"
        >
          {listed.map((circuit) => (
            <li key={circuit.slug} className="min-w-0">
              <CircuitCard circuit={circuit} locale={locale} note={note(circuit)} />
            </li>
          ))}
        </ul>
      )}
      {listed.length < shown.length && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <Button data-testid="circuits-show-more" variant="outline" size="lg" onClick={() => setShowAll(true)}>
            {tx(locale, "Show {0} more", "Pokaż jeszcze {0}", shown.length - listed.length)}
          </Button>
          <p className="text-[13px] text-slate">
            {tx(locale, "{0} of {1} shown", "Widoczne: {0} z {1}", listed.length, shown.length)}
          </p>
        </div>
      )}
      </div>
      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={copy.filterLabel}
        closeLabel={messages.common.close}
        dataTestId="circuit-filters-sheet"
        footer={
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={clearAll}>
              {copy.clear}
            </Button>
            <Button data-testid="circuit-filters-apply" onClick={() => setSheetOpen(false)} className="flex-1">
              {count}
            </Button>
          </div>
        }
      >
        <div className="divide-y divide-ink/10">{fields("mobile-")}</div>
      </BottomSheet>
    </div>
  );
}

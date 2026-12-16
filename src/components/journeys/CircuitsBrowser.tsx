"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  CircuitCard,
  type CircuitSummary,
} from "@/components/journeys/CircuitCard";
import { buttonVariants } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useLocale } from "@/context/LocaleContext";
import {
  CIRCUIT_BUDGETS,
  CIRCUIT_COLLECTIONS,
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
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { fill } from "@/lib/i18n/pages";
import { cn, toIsoDateString } from "@/lib/utils";

const PILL =
  "min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-5 text-base font-bold tracking-[-0.015em] transition-colors";

/**
 * Every multi-day route, chosen by the number of days someone has. The season
 * and the finer choices narrow it further; the URL keeps them for sharing.
 */
export function CircuitsBrowser({ circuits }: { circuits: CircuitSummary[] }) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale).circuits;
  const [filters, setFilters] = useState<CircuitFilters>(NO_CIRCUIT_FILTERS);

  // Links from the homepage and shared searches open with their choices.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address bar after hydration
    setFilters(parseCircuitFilters(new URLSearchParams(window.location.search)));
  }, []);

  const update = (patch: Partial<CircuitFilters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    const query = serializeCircuitFilters(next);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    );
  };

  const lengths = getCircuitLengths(circuits);
  const shown = filterCircuits(circuits, filters);
  // With every length on show, the longest route opens the list.
  const [lead, ...rest] =
    filters.days === null && shown.length > 0
      ? [shown.at(-1)!, ...shown.slice(0, -1)]
      : shown;
  const finer =
    filters.theme !== null ||
    filters.format !== null ||
    filters.price !== null ||
    filters.date !== "" ||
    filters.start !== null ||
    filters.stay !== null ||
    filters.budget !== null;
  const anyChoice =
    finer || filters.season !== null || filters.days !== null || filters.collection !== null;
  const collections = CIRCUIT_COLLECTIONS.filter((id) =>
    circuits.some((circuit) => inCollection(circuit, id)),
  );
  const select = "block min-w-0 text-[13px] font-medium text-slate";
  const note = (circuit: CircuitSummary) => {
    const fit = getCircuitDateFit(circuit, filters.date);
    return fit === "best" ? copy.bestNow : fit === "runs" ? copy.runsNow : undefined;
  };

  return (
    <div>
      <div
        role="group"
        aria-label={copy.collectionsLabel}
        className="rail-bleed mb-4 flex items-center gap-2 overflow-x-auto"
      >
        <span className="shrink-0 pr-1 text-[15px] font-semibold text-slate">
          {copy.collectionsLabel}
        </span>
        {collections.map((id) => (
          <button
            key={id}
            type="button"
            data-testid={`circuit-collection-${id}`}
            aria-pressed={filters.collection === id}
            onClick={() =>
              update({ collection: filters.collection === id ? null : id })
            }
            className={cn(
              PILL,
              filters.collection === id
                ? "border-terracotta bg-terracotta text-petrol-deep"
                : "border-ink/20 hover:border-petrol",
            )}
          >
            {copy.collections[id]}
          </button>
        ))}
      </div>
      <div
        role="group"
        aria-label={copy.filterLabel}
        className="rail-bleed flex gap-2 overflow-x-auto"
      >
        {[null, ...lengths].map((length) => {
          const active = length === filters.days;
          return (
            <button
              key={length ?? "all"}
              type="button"
              data-testid={`circuit-days-${length ?? "all"}`}
              aria-pressed={active}
              onClick={() => update({ days: length })}
              className={cn(
                "flex h-[4.75rem] min-w-[4.75rem] shrink-0 cursor-pointer flex-col items-center justify-center rounded-[1.25rem] px-4 transition-colors",
                active
                  ? "bg-petrol text-ivory"
                  : "bg-linen hover:bg-linen-deep",
              )}
            >
              {length === null ? (
                <span className="text-lg font-extrabold tracking-[-0.03em]">
                  {copy.all}
                </span>
              ) : (
                <>
                  <span className="text-[1.9rem] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
                    {length}
                  </span>
                  <span className="text-[13px] font-semibold leading-tight">
                    {copy.days}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>

      <div
        role="group"
        aria-label={copy.seasonLabel}
        className="rail-bleed mt-4 flex items-center gap-2 overflow-x-auto"
      >
        <span className="shrink-0 pr-1 text-[15px] font-semibold text-slate">
          {copy.seasonLabel}
        </span>
        {[null, ...CIRCUIT_SEASONS].map((season) => (
          <button
            key={season ?? "any"}
            type="button"
            data-testid={`circuit-season-${season ?? "any"}`}
            aria-pressed={filters.season === season}
            onClick={() => update({ season })}
            className={cn(
              PILL,
              filters.season === season
                ? "border-petrol bg-petrol text-ivory"
                : "border-ink/20 hover:border-petrol",
            )}
          >
            {season === null ? copy.anySeason : copy.seasons[season]}
          </button>
        ))}
      </div>

      <details className="group mt-4" open={finer || undefined}>
        <summary
          data-testid="circuit-more"
          className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold text-accent [&::-webkit-details-marker]:hidden"
        >
          {copy.more}
          <ChevronDown
            className="h-4 w-4 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className={select}>
            {copy.start}
            <select
              data-testid="circuit-start"
              value={filters.start ?? ""}
              onChange={(e) =>
                update({ start: (e.target.value || null) as CircuitFilters["start"] })
              }
              className="field mt-1.5"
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
              data-testid="circuit-stay"
              value={filters.stay ?? ""}
              onChange={(e) =>
                update({ stay: (e.target.value || null) as CircuitFilters["stay"] })
              }
              className="field mt-1.5"
            >
              <option value="">{copy.anyStay}</option>
              {CIRCUIT_STAYS.map((stay) => (
                <option key={stay} value={stay}>
                  {copy.stays[stay]}
                </option>
              ))}
            </select>
          </label>
          <label className="block min-w-0 text-[13px] font-medium text-slate">
            {copy.theme}
            <select
              data-testid="circuit-theme"
              value={filters.theme ?? ""}
              onChange={(e) =>
                update({
                  theme: (e.target.value || null) as CircuitFilters["theme"],
                })
              }
              className="field mt-1.5"
            >
              <option value="">{copy.anyTheme}</option>
              {CIRCUIT_THEMES.map((theme) => (
                <option key={theme} value={theme}>
                  {copy.themes[theme]}
                </option>
              ))}
            </select>
          </label>
          <label className="block min-w-0 text-[13px] font-medium text-slate">
            {copy.format}
            <select
              data-testid="circuit-format"
              value={filters.format ?? ""}
              onChange={(e) =>
                update({
                  format: (e.target.value || null) as CircuitFilters["format"],
                })
              }
              className="field mt-1.5"
            >
              <option value="">{copy.anyFormat}</option>
              <option value="standard">{copy.standardOnly}</option>
              <option value="vip">{copy.vipOnly}</option>
            </select>
          </label>
          <label className={select}>
            {copy.budget}
            <select
              data-testid="circuit-budget"
              value={filters.price === "on-request" ? "on-request" : (filters.budget ?? "")}
              onChange={(e) => {
                const value = e.target.value;
                update(
                  value === "on-request"
                    ? { budget: null, price: "on-request" }
                    : { budget: (value || null) as CircuitFilters["budget"], price: null },
                );
              }}
              className="field mt-1.5"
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
          <label className="block min-w-0 text-[13px] font-medium text-slate">
            {copy.date}
            <input
              data-testid="circuit-date"
              type="date"
              min={toIsoDateString(new Date())}
              value={filters.date}
              onChange={(e) => update({ date: e.target.value })}
              suppressHydrationWarning
              className="field mt-1.5"
            />
          </label>
        </div>
      </details>

      <p role="status" className="mt-4 text-[15px] text-slate">
        {shown.length === 1
          ? copy.resultOne
          : fill(copy.results, { count: shown.length })}
        {anyChoice && (
          <button
            type="button"
            data-testid="circuit-clear"
            onClick={() => update(NO_CIRCUIT_FILTERS)}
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
          className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6"
        >
          <li className="min-w-0 md:col-span-2">
            <CircuitCard circuit={lead} locale={locale} wide note={note(lead)} />
          </li>
          {rest.map((circuit, i) => (
            <li
              key={circuit.slug}
              className={cn(
                "min-w-0",
                // A last card on its own takes the row instead of half of it.
                i === rest.length - 1 && i % 2 === 0 && "md:col-span-2",
              )}
            >
              <CircuitCard
                circuit={circuit}
                locale={locale}
                wide={i === rest.length - 1 && i % 2 === 0}
                note={note(circuit)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

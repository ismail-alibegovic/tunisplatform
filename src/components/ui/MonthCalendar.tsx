"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { LOCALE_REGISTRY, type ActiveLocale } from "@/config/locales";
import { tripEndDate } from "@/lib/circuitSeason";
import {
  calendarMonths,
  monthGrid,
  monthOf,
  monthTitle,
  nearestAvailable,
  weekdayNames,
} from "@/lib/departureCalendar";
import { tx } from "@/lib/i18n/catalog";
import { formatDateLocalized } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";

const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/**
 * One month at a time, with only the given dates selectable. Shared by the
 * excursion booking and the circuits, so a departure is chosen the same way
 * everywhere. A trip of several days shows all of them once a start is chosen.
 */
export function MonthCalendar({
  id,
  locale,
  dates,
  value,
  durationDays,
  onSelect,
}: {
  id: string;
  locale: ActiveLocale;
  /** Selectable start dates, ascending ISO. */
  dates: readonly string[];
  /** The chosen ISO date, or anything else when none is chosen. */
  value: string;
  durationDays: number;
  onSelect: (iso: string) => void;
}) {
  const intlLocale = LOCALE_REGISTRY[locale]?.intlLocale ?? "en-GB";
  const available = useMemo(() => new Set(dates), [dates]);
  const months = useMemo(() => calendarMonths(dates), [dates]);
  const selected = available.has(value) ? value : null;
  const [ownMonth, setOwnMonth] = useState<string | null>(null);
  const month =
    ownMonth && months.includes(ownMonth) ? ownMonth : selected ? monthOf(selected) : months[0];
  const index = months.indexOf(month);
  const [focusIso, setFocusIso] = useState<string | null>(null);
  const grid = useRef<HTMLTableElement>(null);

  useEffect(() => {
    if (!focusIso) return;
    grid.current?.querySelector<HTMLButtonElement>(`[data-iso="${focusIso}"]`)?.focus();
  }, [focusIso, month]);

  if (!month) return null;

  const names = weekdayNames(intlLocale);
  const weeks = monthGrid(month);
  const inMonth = dates.filter((d) => monthOf(d) === month);
  // One button in the grid takes Tab focus: the chosen date, else the first in this month.
  const tabStop = selected && monthOf(selected) === month ? selected : inMonth[0];

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, iso: string) => {
    let target: string | null = null;
    if (event.key in STEP) target = nearestAvailable(iso, STEP[event.key], available);
    else if (event.key === "Home") target = inMonth[0];
    else if (event.key === "End") target = inMonth[inMonth.length - 1];
    else if (event.key === "PageUp" && index > 0) target = dates.find((d) => monthOf(d) === months[index - 1]) ?? null;
    else if (event.key === "PageDown" && index < months.length - 1)
      target = dates.find((d) => monthOf(d) === months[index + 1]) ?? null;
    else return;
    event.preventDefault();
    if (!target) return;
    setOwnMonth(monthOf(target));
    setFocusIso(target);
  };

  const end = selected ? tripEndDate(selected, durationDays) : null;
  const navButton =
    "inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-linen disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className={navButton}
          onClick={() => setOwnMonth(months[index - 1])}
          disabled={index <= 0}
          aria-label={tx(locale, "Previous month with departures", "Poprzedni miesiąc z wyjazdami")}
          data-testid={`${id}-prev`}
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        {/* The month is also a list, so summer is one choice away in winter. */}
        <span className="relative inline-flex items-center rounded-full hover:bg-linen focus-within:bg-linen">
          <select
            id={`${id}-month`}
            data-testid={`${id}-month`}
            aria-label={tx(locale, "Month", "Miesiąc")}
            value={month}
            onChange={(event) => setOwnMonth(event.target.value)}
            className="h-10 cursor-pointer appearance-none rounded-full bg-transparent pl-4 pr-9 text-[16px] font-bold capitalize text-ink"
          >
            {months.map((key) => (
              <option key={key} value={key}>
                {monthTitle(key, intlLocale)}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-accent" aria-hidden />
        </span>
        <button
          type="button"
          className={navButton}
          onClick={() => setOwnMonth(months[index + 1])}
          disabled={index >= months.length - 1}
          aria-label={tx(locale, "Next month with departures", "Następny miesiąc z wyjazdami")}
          data-testid={`${id}-next`}
        >
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <table ref={grid} aria-label={monthTitle(month, intlLocale)} className="mt-2 w-full table-fixed border-collapse text-center">
        <thead>
          <tr>
            {names.map(({ short, long }) => (
              <th key={long} scope="col" abbr={long} className="pb-1.5 text-[12px] font-medium text-slate">
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, w) => (
            <tr key={w}>
              {week.map((iso, d) => {
                if (!iso) return <td key={d} />;
                const enabled = available.has(iso);
                const active = iso === selected;
                // The other days of a trip that lasts longer than one.
                const during = Boolean(selected && end && iso > selected && iso <= end);
                return (
                  <td key={iso} className="px-0 py-0.5">
                    <button
                      type="button"
                      data-iso={iso}
                      data-testid={enabled ? `${id}-day-${iso}` : undefined}
                      disabled={!enabled}
                      tabIndex={iso === tabStop ? 0 : -1}
                      aria-pressed={enabled ? active : undefined}
                      aria-label={formatDateLocalized(iso, locale, {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                      onClick={() => onSelect(iso)}
                      onKeyDown={(event) => onKeyDown(event, iso)}
                      className={cn(
                        "mx-auto flex h-10 w-10 max-w-full items-center justify-center rounded-full text-[15px] tabular-nums transition-colors",
                        active
                          ? "bg-petrol font-bold text-ivory"
                          : during
                            ? "bg-petrol/30 font-semibold text-ink"
                            : enabled
                              ? "bg-petrol/14 font-semibold text-ink"
                              : "cursor-default text-slate/55",
                        enabled && !active && "cursor-pointer hover:bg-petrol hover:text-ivory",
                      )}
                    >
                      {Number(iso.slice(8))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

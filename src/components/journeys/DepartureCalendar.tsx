"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
 * A month calendar of the departure dates a circuit can start on. Only the
 * dates passed in are selectable: they already obey the weekday, notice and
 * November–April rules (the whole trip ends by 30 April). "Suggest another
 * date" stays available as a separate choice.
 */
export function DepartureCalendar({
  id,
  locale,
  dates,
  value,
  durationDays,
  openSelected,
  onSelect,
  onSuggestOther,
}: {
  id: string;
  locale: ActiveLocale;
  /** Selectable start dates, ascending ISO. */
  dates: readonly string[];
  /** The chosen ISO date, or anything else when none is chosen. */
  value: string;
  durationDays: number;
  /** True when the guest asked for another date instead. */
  openSelected: boolean;
  onSelect: (iso: string) => void;
  onSuggestOther: () => void;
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

  if (!month) {
    return (
      <p data-testid={`${id}-none`} className="mt-1.5 text-sm text-slate">
        {tx(
          locale,
          "No departure can be booked online at the moment. Ask us for a date.",
          "Obecnie nie można zarezerwować online żadnego terminu. Zapytaj nas o datę.",
        )}
      </p>
    );
  }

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
    "inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-linen disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div data-testid={id} className="mt-1.5 rounded-2xl border border-ink/15 bg-paper p-3">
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
        <p id={`${id}-month`} aria-live="polite" className="text-[15px] font-semibold capitalize text-ink">
          {monthTitle(month, intlLocale)}
        </p>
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
      <table ref={grid} aria-labelledby={`${id}-month`} className="mt-2 w-full table-fixed border-collapse text-center">
        <thead>
          <tr>
            {names.map(({ short, long }) => (
              <th key={long} scope="col" abbr={long} className="pb-1 text-[11px] font-medium uppercase tracking-wide text-slate">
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
                return (
                  <td key={iso} className="p-0.5">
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
                        "mx-auto flex h-10 w-full max-w-10 items-center justify-center rounded-full text-sm tabular-nums transition-colors",
                        active
                          ? "bg-petrol font-semibold text-ivory"
                          : enabled
                            ? "cursor-pointer font-semibold text-ink ring-1 ring-petrol/35 hover:bg-linen"
                            : "cursor-default text-slate/45 line-through decoration-slate/30",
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
      <p data-testid={`${id}-summary`} aria-live="polite" className="mt-2 min-h-5 text-[13px] leading-snug text-ink">
        {selected && end
          ? tx(
              locale,
              "Starts {0}, ends {1}",
              "Początek {0}, koniec {1}",
              formatDateLocalized(selected, locale),
              formatDateLocalized(end, locale),
            )
          : openSelected
            ? tx(locale, "We will suggest a date with your quote.", "Zaproponujemy termin w wycenie.")
            : tx(locale, "Choose a highlighted start date.", "Wybierz wyróżnioną datę rozpoczęcia.")}
      </p>
      <button
        type="button"
        aria-pressed={openSelected}
        onClick={onSuggestOther}
        data-testid={`${id}-other`}
        className={cn(
          "mt-2 min-h-10 w-full cursor-pointer rounded-xl px-3 text-sm font-medium transition-colors",
          openSelected ? "bg-petrol text-ivory" : "bg-linen text-ink hover:bg-ink/10",
        )}
      >
        {tx(locale, "Suggest another date", "Zaproponuj inny termin")}
      </button>
    </div>
  );
}

"use client";

import { MonthCalendar } from "@/components/ui/MonthCalendar";
import type { ActiveLocale } from "@/config/locales";
import { tripEndDate } from "@/lib/circuitSeason";
import { tx } from "@/lib/i18n/catalog";
import { formatDateLocalized } from "@/lib/i18n/formatting";
import { cn } from "@/lib/utils";

/**
 * A month calendar of the departure dates a circuit can start on. Only the
 * dates passed in are selectable: they already obey the weekday, notice and
 * season rules (the whole trip ends inside the season). "Suggest another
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
  if (dates.length === 0) {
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

  const selected = dates.includes(value) ? value : null;
  const end = selected ? tripEndDate(selected, durationDays) : null;

  return (
    <div data-testid={id} className="mt-1.5 rounded-2xl border border-ink/15 bg-paper p-3">
      <MonthCalendar id={id} locale={locale} dates={dates} value={value} durationDays={durationDays} onSelect={onSelect} />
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
